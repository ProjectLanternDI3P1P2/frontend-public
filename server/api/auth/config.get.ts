import type { KeycloakConfig } from "keycloak-js";

export default defineEventHandler((event): KeycloakConfig => {
  const { keycloakUrl, keycloakRealm, keycloakClientId } =
    useRuntimeConfig(event).public;
  setHeader(event, "Cache-Control", "no-store");
  return { url: keycloakUrl, realm: keycloakRealm, clientId: keycloakClientId };
});
