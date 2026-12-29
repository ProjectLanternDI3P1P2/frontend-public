describe("lost connection (ADR-FE-017)", () => {
  it("tells the visitor that the connection is lost, then back", () => {
    cy.visit("/");
    cy.contains("button", "Sign in").should("be.enabled");
    cy.window().then((win) => {
      let online = false;
      Object.defineProperty(win.navigator, "onLine", { get: () => online });
      win.dispatchEvent(new Event("offline"));
      cy.contains("Connection lost")
        .should("be.visible")
        .then(() => {
          online = true;
          win.dispatchEvent(new Event("online"));
        });
    });
    cy.contains("Connection lost").should("not.exist");
  });
});
