/**
 * ADR-FE-011 — The public site makes only a small number of API calls, so it
 * owns a minimal hand-written client rather than a generated or shared one.
 * Features opt in to authentication for their private reads.
 */
import {
  createGatewayClient,
  type GatewayClient,
} from "~/shared/utils/gateway";

function retryCause(status: number): string {
  if (status === 0) return "network";
  return status === 408 ? "timeout" : "server";
}

export function useGateway({ authenticated = false } = {}): GatewayClient {
  const config = useRuntimeConfig();
  const router = useRouter();
  const nuxtApp = useNuxtApp();
  const auth = import.meta.client && authenticated ? nuxtApp.$auth : null;

  return createGatewayClient({
    baseUrl: import.meta.server
      ? config.apiGatewayServerUrl || config.public.apiGatewayUrl
      : config.public.apiGatewayUrl,
    apiVersion: config.public.apiVersion,
    // ADR-FE-017: a visitor waits for a server render with nothing on screen, so it gives up sooner.
    retry: import.meta.server
      ? { maxAttempts: 2, timeoutMs: 5_000 }
      : {
          // Retries hide a degradation, so they are counted: only the cause leaves the browser.
          onRetry: ({ status, delayMs }) =>
            nuxtApp.$telemetry?.report({
              type: "custom-timing",
              name: "gateway.retry",
              value: delayMs,
              rating: retryCause(status),
              route: router.currentRoute.value.matched.at(-1)?.path ?? "/",
            }),
        },
    getToken: () => auth?.keycloak.value?.token ?? null,
    onUnauthorized: async (afterRefreshRetry) => {
      const keycloak = auth?.keycloak.value;
      if (!keycloak?.authenticated) return false;

      if (!afterRefreshRetry) {
        try {
          await keycloak.updateToken(-1);
          return !!keycloak.token;
        } catch {
          // A failed refresh ends the private session.
        }
      }

      keycloak.clearToken();
      return false;
    },
  });
}
