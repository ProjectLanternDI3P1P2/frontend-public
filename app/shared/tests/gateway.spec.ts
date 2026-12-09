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
