import type Keycloak from "keycloak-js";
import type { KeycloakInitOptions } from "keycloak-js";
import { sessionCheckUrl } from "./loginNotice";
import type { AuthUser } from "./types";

type KeycloakTokens = Pick<
  KeycloakInitOptions,
  "token" | "refreshToken" | "idToken"
>;
const storageKey = "lantern.keycloak.tokens";

function readTokens(): KeycloakTokens | undefined {
  try {
    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return;

    const { token, refreshToken, idToken } = JSON.parse(
      stored,
    ) as KeycloakTokens;
    if (typeof token === "string" && typeof refreshToken === "string") {
      return {
        token,
        refreshToken,
        idToken: typeof idToken === "string" ? idToken : undefined,
      };
    }
  } catch {
    // Continue anonymously if storage is blocked or cannot be decoded.
  }
  writeTokens({});
}

function writeTokens({ token, refreshToken, idToken }: KeycloakTokens) {
  try {
    if (token && refreshToken) {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ token, refreshToken, idToken }),
      );
    } else {
      sessionStorage.removeItem(storageKey);
    }
  } catch {
    // The active session remains usable in memory.
  }
}

export async function initializeKeycloakSession(
  keycloak: Keycloak,
  silentCheckSsoRedirectUri: string,
  onUserChange: (user: AuthUser | null) => void,
  {
    silentOnly = false,
    redirectUri,
    preferTopLevel = false,
  }: { silentOnly?: boolean; redirectUri?: string; preferTopLevel?: boolean } = {},
): Promise<void> {
  const clearSession = () => {
    writeTokens({});
    onUserChange(null);
  };
  const syncSession = () => {
    const subject = keycloak.tokenParsed?.sub;
    if (!keycloak.authenticated || !subject) {
      clearSession();
      return;
    }

    writeTokens(keycloak);
    onUserChange({
      id: subject,
      username: keycloak.tokenParsed?.preferred_username ?? "",
    });
  };

  keycloak.onAuthRefreshSuccess = syncSession;
  keycloak.onAuthLogout = clearSession;
  keycloak.onTokenExpired = () => {
    void keycloak.updateToken(30).catch(() => keycloak.clearToken());
  };

  const tokens = silentOnly ? undefined : readTokens();
  const checkOnEntry = preferTopLevel && !silentOnly && !tokens;
  try {
    await keycloak.init({
      onLoad: "check-sso",
      silentCheckSsoRedirectUri: checkOnEntry ? undefined : silentCheckSsoRedirectUri,
      silentCheckSsoFallback: !silentOnly,
      redirectUri: checkOnEntry ? sessionCheckUrl() : redirectUri,
      pkceMethod: "S256",
      checkLoginIframe: !checkOnEntry,
      checkLoginIframeInterval: 1,
      logoutMethod: "POST",
      ...tokens,
    });
    syncSession();
  } catch {
    keycloak.clearToken();
    clearSession();
  }
}
