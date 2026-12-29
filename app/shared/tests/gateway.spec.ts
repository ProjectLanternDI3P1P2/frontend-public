/**
 * ADR-FE-011 — The hand-written Gateway client is the one piece of shared
 * transport code in this repository, so it earns real unit coverage.
 * ADR-FE-012 — It is framework-agnostic on purpose, which is what makes these
 * tests fast and browser-free.
 */
import { describe, expect, it, vi } from "vitest";
import {
  buildGatewayUrl,
  createGatewayClient,
  GatewayError,
  type GatewayRetryOptions,
} from "../utils/gateway";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("buildGatewayUrl", () => {
  it("builds a relative URL for the player service", () => {
    expect(buildGatewayUrl("/", "v1", "player/me/heroes")).toBe(
      "/api/player/v1/me/heroes",
    );
  });

  it("builds a server URL for the leaderboard service", () => {
    expect(
      buildGatewayUrl("http://gateway:3001", "v1", "leaderboard/public"),
    ).toBe("http://gateway:3001/api/leaderboard/v1/public");
  });

  it("builds a versioned route", () => {
    expect(buildGatewayUrl("http://gw.test", "v1", "public/universe")).toBe(
      "http://gw.test/api/v1/public/universe",
    );
  });

  it("tolerates stray slashes on both sides", () => {
    expect(buildGatewayUrl("http://gw.test///", "v1", "///public/status")).toBe(
      "http://gw.test/api/v1/public/status",
    );
  });

  it("appends query parameters", () => {
    expect(
      buildGatewayUrl("http://gw.test", "v1", "public/universe", { page: 2 }),
    ).toBe("http://gw.test/api/v1/public/universe?page=2");
  });

  it("never leaks an undefined parameter into the query string", () => {
    const url = buildGatewayUrl("http://gw.test", "v1", "x", {
      a: undefined,
      b: "kept",
    });
    expect(url).toBe("http://gw.test/api/v1/x?b=kept");
  });
});

describe("createGatewayClient", () => {
  it("sends a correlation id and no Authorization header when anonymous", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      correlationIdFactory: () => "cid-1",
    });

    await client.get("public/status");

    const [, init] = fetchImpl.mock.calls[0]!;
    expect(init.headers["X-Correlation-Id"]).toBe("cid-1");
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("does not send the default token when a request explicitly passes null", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const getToken = vi.fn().mockReturnValue("default-token");
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getToken,
    });

    await client.get("public/status", { token: null });

    expect(getToken).not.toHaveBeenCalled();
    expect(fetchImpl.mock.calls[0]?.[1].headers.Authorization).toBeUndefined();
  });

  it("returns undefined for a 204 instead of trying to parse a body", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(client.post("x")).resolves.toBeUndefined();
  });

  it("retries a rejected session token once with the refreshed token", async () => {
    const getToken = vi
      .fn()
      .mockReturnValueOnce("expired-token")
      .mockReturnValueOnce("refreshed-token");
    const onUnauthorized = vi.fn().mockResolvedValue(true);
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}, 401));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getToken,
      onUnauthorized,
    });

    await expect(client.get("player/me/heroes")).rejects.toMatchObject({
      status: 401,
    });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0]?.[1].headers.Authorization).toBe(
      "Bearer expired-token",
    );
    expect(fetchImpl.mock.calls[1]?.[1].headers.Authorization).toBe(
      "Bearer refreshed-token",
    );
    expect(onUnauthorized.mock.calls).toEqual([[false], [true]]);
  });

  it("keeps an anonymous response from refreshing a private session", async () => {
    const onUnauthorized = vi.fn();
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}, 401));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getToken: () => "access-token",
      onUnauthorized,
    });

    await expect(
      client.get("public/status", { token: null }),
    ).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("raises the documented error envelope", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ code: "NOT_FOUND", message: "No such season." }, 404),
      );
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(client.get("public/seasons/current")).rejects.toMatchObject({
      name: "GatewayError",
      status: 404,
      code: "NOT_FOUND",
      message: "No such season.",
    });
  });

  it("falls back to a usable error when the body is not the documented shape", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("<html>502</html>", { status: 502 }));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(client.get("x")).rejects.toMatchObject({
      code: "UNEXPECTED_ERROR",
      status: 502,
    });
  });

  it("turns a network failure into an uncertain outcome, not a plain failure", async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError("failed to fetch"));
    const client = createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    // ADR-FE-008: the client must not assume a write did not happen.
    await expect(client.post("x")).rejects.toSatisfy(
      (error) => error instanceof GatewayError && error.isOutcomeUncertain,
    );
  });
});

describe("GatewayError.isOutcomeUncertain", () => {
  it.each([
    [0, true],
    [408, true],
    [500, true],
    [503, true],
    [400, false],
    [404, false],
    [409, false],
  ])("status %i -> %s", (status, expected) => {
    const error = new GatewayError(status, { code: "X", message: "x" });
    expect(error.isOutcomeUncertain).toBe(expected);
  });
});

describe("transient failures — ADR-FE-017", () => {
  const noWait = { sleep: () => Promise.resolve() };
  const clientWith = (
    fetchImpl: ReturnType<typeof vi.fn>,
    retry: GatewayRetryOptions = noWait,
  ) =>
    createGatewayClient({
      baseUrl: "http://gw.test",
      apiVersion: "v1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      retry,
    });

  it("hides a short failure of a read and reports the retry", async () => {
    const onRetry = vi.fn();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    await expect(
      clientWith(fetchImpl, { ...noWait, onRetry }).get("x"),
    ).resolves.toEqual({ ok: true });
    expect(onRetry).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ attempt: 1, status: 503 }),
    );
  });

  it("gives up on a silent Gateway instead of waiting forever", async () => {
    const fetchImpl = vi.fn().mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("timeout", "TimeoutError")),
          );
        }),
    );

    await expect(
      clientWith(fetchImpl, { ...noWait, timeoutMs: 5 }).get("x"),
    ).rejects.toMatchObject({ status: 408, code: "REQUEST_TIMEOUT" });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("never reports a body cut by a timeout as an empty success", async () => {
    const fetchImpl = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("timeout", "TimeoutError")),
            );
          }),
      }),
    );

    await expect(
      clientWith(fetchImpl, { ...noWait, timeoutMs: 5 }).get("x"),
    ).rejects.toMatchObject({ status: 408, code: "REQUEST_TIMEOUT" });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("passes the caller's cancellation on and does not retry it", async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn().mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );

    const read = clientWith(fetchImpl).get("x", { signal: controller.signal });
    controller.abort();
    await expect(read).rejects.toBeInstanceOf(GatewayError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("sends a command only once", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}, 503));

    await expect(
      clientWith(fetchImpl).request({ method: "DELETE", path: "x" }),
    ).rejects.toMatchObject({ status: 503 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
