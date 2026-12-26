import type { AuthUser } from "../types";

function currentPageUrl(): string {
  const url = new URL(window.location.href);
  url.hash = "";
  return url.href;
}

export function useAuth() {
  const { app } = useRuntimeConfig();
  const auth = import.meta.client ? useNuxtApp().$auth : null;
  const ready = computed(() => auth?.ready.value ?? false);
  const user = computed<AuthUser | null>(() =>
    ready.value ? (auth?.user.value ?? null) : null,
  );
  const canSignIn = computed(() => ready.value && !!auth?.keycloak.value);
  const isAuthenticated = computed(() => user.value !== null);

  async function login() {
    await auth?.keycloak.value?.login({ redirectUri: currentPageUrl() });
  }

  async function register() {
    await auth?.keycloak.value?.register({ redirectUri: currentPageUrl() });
  }

  async function logout() {
    const keycloak = auth?.keycloak.value;
    if (!keycloak) return;

    await keycloak.logout({
      redirectUri: new URL(app.baseURL, window.location.origin).href,
    });
    keycloak.clearToken();
  }

  function clearSession() {
    auth?.keycloak.value?.clearToken();
  }

  return { ready, canSignIn, isAuthenticated, user, login, register, logout, clearSession };
}
