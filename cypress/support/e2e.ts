/**
 * ADR-FE-012 — Shared setup for every end-to-end spec.
 * ADR-FE-015 — `cy.injectAxe()` / `cy.checkA11y()` are the automated
 * accessibility check that is part of acceptance for the main journeys.
 */
import "cypress-axe";

// ADR-FE-012: a journey never depends on an unpredictable shared environment.
// Specs stub the Gateway with `cy.intercept` and fixture data instead.
beforeEach(() => {
  // CI runs the public frontend without a Keycloak server.
  const oidcPath = "/auth/realms/lantern/protocol/openid-connect";
  cy.intercept("GET", `${oidcPath}/3p-cookies/step1.html`, {
    headers: { "content-type": "text/html" },
    body: "<script>parent.postMessage('supported', location.origin)</script>",
  });
  cy.intercept(
    { method: "GET", pathname: `${oidcPath}/auth`, query: { prompt: "none" } },
    (request) => {
      const callback = new URL("/silent-check-sso.html", request.url);
      callback.hash = new URLSearchParams({
        error: "login_required",
        state: String(request.query.state),
      }).toString();
      request.redirect(callback.href, 302);
    },
  );
  cy.intercept({ url: "**/api/v1/**", middleware: true }, (req) => {
    req.headers["x-e2e"] = "true";
  });
});
