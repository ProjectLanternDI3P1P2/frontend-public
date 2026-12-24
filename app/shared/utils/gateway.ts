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

export function createGatewayClient(
  options: GatewayClientOptions,
): GatewayClient {
  const doFetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const newCorrelationId = options.correlationIdFactory ?? defaultCorrelationId;

  async function request<TResponse>(
    req: GatewayRequest,
    afterRefreshRetry = false,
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
          signal: req.signal,
          ...(req.cache ? { cache: req.cache } : {}),
          body: req.body === undefined ? undefined : JSON.stringify(req.body),
        },
      );
    } catch (cause) {
      // Network-level failure: the outcome of a write is genuinely unknown.
      throw new GatewayError(
        0,
        {
          code: "NETWORK_UNAVAILABLE",
          message: "The API Gateway is unreachable.",
          details: String(cause),
        },
        correlationId,
      );
    }

    if (response.status === 204) return undefined as TResponse;

    if (response.status === 401 && token && req.token === undefined) {
      const refreshed = await options.onUnauthorized?.(afterRefreshRetry);
      if (refreshed && !afterRefreshRetry) return request<TResponse>(req, true);
    }

    const payload = await response.json().catch(() => null);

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
