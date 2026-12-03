/**
 * ADR-FE-011 — The public site makes only a small number of API calls, so it
 * owns a minimal hand-written client rather than a generated or shared one.
 * Features opt in to authentication for their private reads.
 */
import {
  createGatewayClient,
  type GatewayClient,
} from "~/shared/utils/gateway";

export function useGateway({ authenticated = false } = {}): GatewayClient {
  const config = useRuntimeConfig();
  const auth = import.meta.client && authenticated ? useNuxtApp().$auth : null;

  return createGatewayClient({
    baseUrl: import.meta.server
      ? config.apiGatewayServerUrl || config.public.apiGatewayUrl
      : config.public.apiGatewayUrl,
    apiVersion: config.public.apiVersion,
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
