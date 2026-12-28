/**
 * ADR-FE-011 — Hand-written, typed HTTP client for the API Gateway.
 *
 * No TypeScript client is generated from OpenAPI. This module is the single
 * low-level transport helper; every feature builds its own typed functions on
 * top of it inside its own `api/` folder (ADR-FE-009).
 *
 * It is deliberately framework-agnostic so it can be unit tested with Vitest
 * without a browser journey (ADR-FE-012).
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Error envelope documented by the Gateway. */
export interface GatewayErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export class GatewayError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly correlationId?: string;

  constructor(status: number, body: GatewayErrorBody, correlationId?: string) {
    super(body.message);
    this.name = "GatewayError";
    this.status = status;
    this.code = body.code;
    this.details = body.details;
    this.correlationId = correlationId;
  }

  /**
   * ADR-FE-008: after an uncertain or failed business action the client must
   * show an explicit state and re-read the authoritative result. A request that
   * may have been applied server-side is never silently assumed to have failed.
   */
  get isOutcomeUncertain(): boolean {
    return this.status === 0 || this.status === 408 || this.status >= 500;
  }
}

export interface GatewayRequest {
  path: string;
  method?: HttpMethod;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  cache?: RequestCache;
  /** Overrides the client-level token for a single call. */
  token?: string | null;
}

/** ADR-FE-017: automatic retry of transient failures. */
export interface GatewayRetryOptions {
  /** Total attempts, the first one included. Default 3. */
  maxAttempts?: number;
  /** Delay before the second attempt; doubled for the next one. Default 250 ms. */
  baseDelayMs?: number;
  /** Upper bound of one attempt before it counts as a timeout. Default 10 s; 0 disables. */
  timeoutMs?: number;
  /** Injected for tests. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Injected for tests; returns a number in [0, 1). */
  random?: () => number;
  /** Called before each new attempt, e.g. to count retries in telemetry. */
  onRetry?: (info: GatewayRetryInfo) => void;
}

export interface GatewayRetryInfo {
  path: string;
  method: HttpMethod;
  /** Number of the attempt that just failed, starting at 1. */
  attempt: number;
  status: number;
  code: string;
  delayMs: number;
}

export interface GatewayClientOptions {
  baseUrl: string;
  apiVersion: string;
  /** Returns the current access token, or null when the user is anonymous. */
  getToken?: () => string | null;
  /** Injected for tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
  /** Injected for tests; defaults to crypto.randomUUID. */
  correlationIdFactory?: () => string;
  /** Refreshes or clears the client session when its token is rejected. */
  onUnauthorized?: (afterRefreshRetry: boolean) => boolean | Promise<boolean>;
  /** ADR-FE-017. `false` turns the automatic retry and the attempt timeout off. */
  retry?: GatewayRetryOptions | false;
}

export interface GatewayClient {
  request: <TResponse>(req: GatewayRequest) => Promise<TResponse>;
  get: <TResponse>(
    path: string,
    req?: Omit<GatewayRequest, "path" | "method" | "body">,
  ) => Promise<TResponse>;
  post: <TResponse>(
    path: string,
    body?: unknown,
    req?: Omit<GatewayRequest, "path" | "method" | "body">,
  ) => Promise<TResponse>;
}

function defaultCorrelationId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const randomWords = crypto.getRandomValues(new Uint32Array(4));
  return `cid-${Array.from(randomWords, (word) => word.toString(16).padStart(8, "0")).join("")}`;
}

/** Builds `/api/v1/<path>` or `/api/<service>/v1/<path>` without undefined query parameters. */
export function buildGatewayUrl(
  baseUrl: string,
  apiVersion: string,
  path: string,
  query?: GatewayRequest["query"],
): string {
  let baseEnd = baseUrl.length;
  while (baseUrl[baseEnd - 1] === "/") baseEnd--;
  const normalisedBase = baseUrl.slice(0, baseEnd);
  const normalisedPath = path.replace(/^\/+/, "");
  const isRelativeBase =
    normalisedBase === "" || normalisedBase.startsWith("/");
  const [service, ...servicePath] = normalisedPath.split("/");
  const apiPath =
    service === "player" || service === "leaderboard"
      ? `/api/${service}/${apiVersion}/${servicePath.join("/")}`
      : `/api/${apiVersion}/${normalisedPath}`;
  const url = new URL(
    `${normalisedBase}${apiPath}`,
    "https://local-gateway.invalid",
  );

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return isRelativeBase ? `${url.pathname}${url.search}` : url.toString();
}

const MAX_RETRY_DELAY_MS = 2_000;

/** ADR-FE-017: a failure worth another attempt: unreachable, too slow or a server error. */
export function isTransientFailure(error: GatewayError): boolean {
  return error.status === 0 || error.status === 408 || error.status >= 500;
}

function sleepUnlessAborted(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
    signal?.addEventListener("abort", done, { once: true });
  });
}

/** One signal that fires when the caller cancels or when the attempt is too slow. */
function withAttemptTimeout(
  caller: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal | undefined; timedOut: () => boolean } {
  if (timeoutMs <= 0 || typeof AbortSignal.timeout !== "function") {
    return { signal: caller, timedOut: () => false };
  }
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal =
    caller && typeof AbortSignal.any === "function"
      ? AbortSignal.any([caller, timeout])
      : (caller ?? timeout);
  return { signal, timedOut: () => timeout.aborted && !caller?.aborted };
}

function resolveRetrySettings(settings: GatewayRetryOptions | undefined) {
  return {
    maxAttempts: settings?.maxAttempts ?? 3,
    baseDelayMs: settings?.baseDelayMs ?? 250,
    timeoutMs: settings ? (settings.timeoutMs ?? 10_000) : 0,
    sleep: settings?.sleep ?? sleepUnlessAborted,
    random: settings?.random ?? Math.random,
  };
}

export function createGatewayClient(
  options: GatewayClientOptions,
): GatewayClient {
  const doFetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const newCorrelationId = options.correlationIdFactory ?? defaultCorrelationId;

  const retry = options.retry === false ? undefined : (options.retry ?? {});
  const { maxAttempts, baseDelayMs, timeoutMs, sleep, random } =
    resolveRetrySettings(retry);

  /** The failure of an attempt that got no response at all. */
  function unreachable(
    cause: unknown,
    timedOut: boolean,
    correlationId: string,
  ): GatewayError {
    if (timedOut) {
      return new GatewayError(
        408,
        {
          code: "REQUEST_TIMEOUT",
          message: "The API Gateway took too long to answer.",
        },
        correlationId,
      );
    }
    // Network-level failure: the outcome of a write is genuinely unknown.
    return new GatewayError(
      0,
      {
        code: "NETWORK_UNAVAILABLE",
        message: "The API Gateway is unreachable.",
        details: String(cause),
      },
      correlationId,
    );
  }

  /** Sends one attempt. Retries of transient failures wrap it in `request`. */
  async function send<TResponse>(
    req: GatewayRequest,
    afterRefreshRetry: boolean,
  ): Promise<TResponse> {
    const method = req.method ?? "GET";
    const correlationId = newCorrelationId();
    const { token = options.getToken?.() } = req;

    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Correlation-Id": correlationId,
    };
    if (req.body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    const attemptTimeout = withAttemptTimeout(req.signal, timeoutMs);
    let response: Response;
    try {
      response = await doFetch(
        buildGatewayUrl(
          options.baseUrl,
          options.apiVersion,
          req.path,
          req.query,
        ),
        {
          method,
          headers,
          signal: attemptTimeout.signal,
          ...(req.cache ? { cache: req.cache } : {}),
          body: req.body === undefined ? undefined : JSON.stringify(req.body),
        },
      );
    } catch (cause) {
      throw unreachable(cause, attemptTimeout.timedOut(), correlationId);
    }

    if (response.status === 204) return undefined as TResponse;

    if (response.status === 401 && token && req.token === undefined) {
      const refreshed = await options.onUnauthorized?.(afterRefreshRetry);
      if (refreshed && !afterRefreshRetry) return request<TResponse>(req, true);
    }

    const payload = await response.json().catch((cause: unknown) => {
      // A body cut by a timeout or a lost connection is a failed attempt, never an empty success.
      if (response.ok && (cause as Error)?.name !== "SyntaxError") {
        throw unreachable(cause, attemptTimeout.timedOut(), correlationId);
      }
      return null;
    });

    if (!response.ok) {
      const body: GatewayErrorBody = isErrorBody(payload)
        ? payload
        : {
            code: "UNEXPECTED_ERROR",
            message: `Request ${method} ${req.path} failed (${response.status}).`,
          };
      throw new GatewayError(
        response.status,
        body,
        response.headers.get("X-Correlation-Id") ?? correlationId,
      );
    }

    return payload as TResponse;
  }

  /**
   * ADR-FE-017: A GET is sent again after a transient failure
   * (network, timeout, 5xx), at most `maxAttempts` times with a growing, jittered delay.
   * A command is sent once: its outcome stays uncertain and the caller re-reads
   * the authoritative state (ADR-FE-008). A caller cancellation is never retried.
   */
  async function request<TResponse>(
    req: GatewayRequest,
    afterRefreshRetry = false,
  ): Promise<TResponse> {
    const method = req.method ?? "GET";
    const retriable = retry !== undefined && method === "GET";

    for (let attempt = 1; ; attempt++) {
      try {
        return await send<TResponse>(req, afterRefreshRetry);
      } catch (cause) {
        if (
          !retriable ||
          !(cause instanceof GatewayError) ||
          !isTransientFailure(cause) ||
          attempt >= maxAttempts ||
          req.signal?.aborted
        ) {
          throw cause;
        }
        const delayMs = Math.round(
          Math.min(MAX_RETRY_DELAY_MS, baseDelayMs * 2 ** (attempt - 1)) *
            (0.5 + random() * 0.5),
        );
        retry?.onRetry?.({
          path: req.path,
          method,
          attempt,
          status: cause.status,
          code: cause.code,
          delayMs,
        });
        await sleep(delayMs, req.signal);
        if (req.signal?.aborted) throw cause;
      }
    }
  }

  return {
    request,
    get: (path, req) => request({ ...req, path, method: "GET" }),
    post: (path, body, req) => request({ ...req, path, method: "POST", body }),
  };
}

function isErrorBody(value: unknown): value is GatewayErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as GatewayErrorBody).code === "string" &&
    typeof (value as GatewayErrorBody).message === "string"
  );
}
