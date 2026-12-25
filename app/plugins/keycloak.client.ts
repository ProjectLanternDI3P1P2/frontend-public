import type Keycloak from "keycloak-js";
import type { KeycloakConfig } from "keycloak-js";
import { initializeKeycloakSession } from "~/features/auth/keycloakSession";
import type { AuthUser } from "~/features/auth/types";

export default defineNuxtPlugin(() => {
  const { app } = useRuntimeConfig();
  const keycloak = shallowRef<Keycloak | null>(null);
  const user = shallowRef<AuthUser | null>(null);
  const ready = ref(false);

  // Session state is established after hydration. The server and the shared
  // rendering cache only see the anonymous site.
  onNuxtReady(async () => {
    try {
      if (!window.isSecureContext) return;

      const [{ default: KeycloakClient }, config] = await Promise.all([
        import("keycloak-js"),
        $fetch<KeycloakConfig>("/api/auth/config", {
          baseURL: app.baseURL,
          timeout: 5000,
        }),
      ]);
      const client = new KeycloakClient(config);
      const callback = new URL(
        "silent-check-sso.html",
        new URL(app.baseURL, window.location.origin),
      );
      await initializeKeycloakSession(client, callback.href, (account) => {
        if (
          user.value?.id !== account?.id ||
          user.value?.username !== account?.username
        ) {
          user.value = account;
        }
      });
      keycloak.value = client;
    } catch {
      // The public pages still work when the identity provider is unavailable.
    } finally {
      ready.value = true;
    }
  });

  return { provide: { auth: { keycloak, user, ready } } };
});
