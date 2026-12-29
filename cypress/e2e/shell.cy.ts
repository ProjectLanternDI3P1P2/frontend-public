/**
 * ADR-FE-012 — The end-to-end harness, proven on the application shell.
 *
 * The standard public-web journeys belong to the squads that ship the routes.
 * This spec keeps the harness and the axe integration wired, and it asserts the
 * one thing that is true of every public route: it must be readable before
 * JavaScript runs (ADR-FE-003).
 */

describe("public shell", () => {
  it("boots and renders the shell landmarks", () => {
    cy.visit("/");
    cy.get("main#main").should("exist");
    cy.contains("a", "Skip to main content").should("exist");
  });

  it("serves the landing route as HTML before JavaScript runs", () => {
    // ADR-FE-003: if this fails, a route rule has drifted towards CSR.
    cy.request("/").its("body").should("contain", "Project Lantern");
  });

  for (const path of ["/how-to-play", "/heroes", "/faq"]) {
    it(`serves ${path} as accessible HTML with its own canonical link`, () => {
      cy.request(path).then(({ body }) => {
        const html = new DOMParser().parseFromString(body, "text/html");
        expect(html.querySelectorAll("h1")).to.have.length(1);
        expect(
          html.querySelector("link[rel=canonical]")?.getAttribute("href"),
        ).to.equal(`https://groupe7.diiage.org${path}`);
      });
      cy.visit(path);
      cy.injectAxe();
      cy.checkA11y();
    });
  }

  it("answers an unknown address with a readable 404 page", () => {
    cy.request({ url: "/nowhere", failOnStatusCode: false }).then(
      ({ status, body }) => {
        expect(status).to.equal(404);
        expect(body).to.contain("This corridor leads nowhere");
      },
    );
  });

  it("lists the pages and the ranked profiles in the sitemap", () => {
    cy.request("/sitemap.xml")
      .its("body")
      .should("contain", "<loc>https://groupe7.diiage.org/heroes</loc>")
      .and("contain", "/profiles/");
  });

  it("leads to the game", () => {
    cy.visit("/");
    cy.contains("main a", "Play now")
      .should("have.attr", "href")
      .and("match", /\/game\/$/);
  });

  it("has no detectable accessibility violation", () => {
    cy.visit("/");
    cy.get("main#main").should("be.visible");
    cy.injectAxe();
    cy.checkA11y();
  });

  it("opens and closes the native quest dialog", () => {
    cy.visit("/demo/feedback");
    cy.contains("button", "Sign in").should("be.enabled");
    cy.contains("button", "Accept quest").click();
    cy.get("dialog[open]")
      .should("be.visible")
      .and("have.attr", "aria-label", "The Ancient Crypt");
    cy.get("dialog").contains("button", "Later").click();
    cy.get("dialog").should("not.have.attr", "open");
  });
});
