import type Keycloak from "keycloak-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initializeKeycloakSession } from "../keycloakSession";

const storageKey = "lantern.keycloak.tokens";
const callback = "https://lantern.example/silent-check-sso.html";

function createClient(): Keycloak {
  return {
    authenticated: false,
    init: vi.fn().mockResolvedValue(false),
    clearToken: vi.fn(),
    updateToken: vi.fn(),
  } as unknown as Keycloak;
}

describe("initializeKeycloakSession", () => {
  beforeEach(() => sessionStorage.clear());

  it("checks for an existing Keycloak session without requiring sign-in", async () => {
    const keycloak = createClient();
    const onUserChange = vi.fn();

    await initializeKeycloakSession(keycloak, callback, onUserChange);

    expect(keycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({
        onLoad: "check-sso",
        silentCheckSsoRedirectUri: callback,
        pkceMethod: "S256",
        checkLoginIframe: true,
        checkLoginIframeInterval: 1,
      }),
    );
    expect(onUserChange).toHaveBeenLastCalledWith(null);
  });

  it("forgets an expired session and continues anonymously", async () => {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        token: "expired",
        refreshToken: "expired-refresh",
      }),
    );
    const keycloak = createClient();
    vi.mocked(keycloak.init).mockRejectedValue(new Error("Session not active"));
    const onUserChange = vi.fn();

    await initializeKeycloakSession(keycloak, callback, onUserChange);

    expect(keycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "expired",
        refreshToken: "expired-refresh",
      }),
    );
    expect(keycloak.clearToken).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem(storageKey)).toBeNull();
    expect(onUserChange).toHaveBeenLastCalledWith(null);
  });

  it("checks a new login notice silently against Keycloak", async () => {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ token: "old-access", refreshToken: "old-refresh" }),
    );
    const keycloak = createClient();

    await initializeKeycloakSession(keycloak, callback, vi.fn(), { silentOnly: true });

    expect(keycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({ onLoad: "check-sso", silentCheckSsoFallback: false }),
    );
    expect(vi.mocked(keycloak.init).mock.calls[0]?.[0]).not.toHaveProperty("token");
  });

  it("checks Keycloak directly when another frontend has signaled a session", async () => {
    const keycloak = createClient();
    await initializeKeycloakSession(keycloak, callback, vi.fn(), { preferTopLevel: true });

    expect(keycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({
        onLoad: "check-sso",
        silentCheckSsoRedirectUri: undefined,
        checkLoginIframe: false,
        redirectUri: window.location.href,
      }),
    );
  });

  it("publishes the authenticated user and clears the session on logout", async () => {
    const keycloak = createClient();
    keycloak.authenticated = true;
    keycloak.tokenParsed = { sub: "player-id", preferred_username: "player" };
    keycloak.token = "access";
    keycloak.refreshToken = "refresh";
    const onUserChange = vi.fn();

    await initializeKeycloakSession(keycloak, callback, onUserChange);

    expect(onUserChange).toHaveBeenLastCalledWith({
      id: "player-id",
      username: "player",
    });
    expect(JSON.parse(sessionStorage.getItem(storageKey) ?? "null")).toEqual({
      token: "access",
      refreshToken: "refresh",
    });

    keycloak.onAuthLogout?.();

    expect(sessionStorage.getItem(storageKey)).toBeNull();
    expect(onUserChange).toHaveBeenLastCalledWith(null);
  });
});
