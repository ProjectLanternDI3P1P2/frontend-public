import type Keycloak from "keycloak-js";
import type { KeycloakConfig } from "keycloak-js";
import { initializeKeycloakSession } from "~/features/auth/keycloakSession";
import {
  checkSessionInTopWindow,
  publishLoginNotice,
  readLoginCallback,
  readLoginNotice,
  watchLoginNotice,
} from "~/features/auth/loginNotice";
import type { AuthUser } from "~/features/auth/types";
import { publicAuthRedirect } from "~/features/auth/publicAuthRoutes";

export default defineNuxtPlugin((nuxtApp) => {
  const { app } = useRuntimeConfig();
  const router = useRouter();
  const initialNotice = readLoginNotice();
  const keycloak = shallowRef<Keycloak | null>(null);
  const user = shallowRef<AuthUser | null>(null);
  const ready = ref(false);

  function applyAuthRedirect() {
    if (!ready.value) return;

    const redirect = publicAuthRedirect(router.currentRoute.value, user.value !== null);
    if (redirect) void router.replace(redirect);
  }

  // Recheck the active page after startup and whenever the session changes.
  watch([ready, user, router.currentRoute], applyAuthRedirect);

  // Session state is established after hydration. The server and the shared
  // rendering cache only see the anonymous site.
  onNuxtReady(async () => {
    try {
      if (!window.isSecureContext) return;

      const loginCallback = readLoginCallback();
      const [{ default: KeycloakClient }, config] = await Promise.all([
        import("keycloak-js"),
        $fetch<KeycloakConfig>("/api/auth/config", {
          baseURL: app.baseURL,
          timeout: 5000,
        }),
      ]);
      const callback = new URL(
        "silent-check-sso.html",
        new URL(app.baseURL, window.location.origin),
      );
      // A top-level SSO check carries the destination in /auth's query.
      const signIn = publicAuthRedirect(router.currentRoute.value, false);
      const redirectUri = signIn
        ? new URL(router.resolve(signIn).href, window.location.origin).href
        : undefined;

      function setUser(account: AuthUser | null) {
        if (
          user.value?.id !== account?.id ||
          user.value?.username !== account?.username
        ) {
          user.value = account;
        }
      }

      async function connect(silentOnly: boolean) {
        const client = new KeycloakClient(config);
        let account: AuthUser | null = null;
        await initializeKeycloakSession(
          client,
          callback.href,
          (currentUser) => {
            account = currentUser;
            if (keycloak.value === client) setUser(currentUser);
          },
          {
            silentOnly,
            redirectUri,
            preferTopLevel: Boolean(initialNotice) && !loginCallback,
          },
        );

        if (!silentOnly || client.authenticated) {
          keycloak.value = client;
          setUser(account);
        }
      }

      await connect(false);
      if (loginCallback === "code" && user.value) publishLoginNotice();
      nuxtApp.vueApp.onUnmount(
        watchLoginNotice(
          initialNotice,
          () => connect(true),
          () => user.value !== null,
          async () => {
            if (keycloak.value) await checkSessionInTopWindow(keycloak.value);
          },
        ),
      );
    } catch {
      // The public pages still work when the identity provider is unavailable.
    } finally {
      ready.value = true;
    }
  });

  return { provide: { auth: { keycloak, user, ready } } };
});
