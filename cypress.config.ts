/**
 * ADR-FE-012 — Cypress covers the user journeys in a real browser and asserts
 * visible outcomes, not internals. The suite is deliberately small: the
 * critical journeys only, never one spec per visual variation.
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || "http://localhost:3000",
    supportFile: "cypress/support/e2e.ts",
    specPattern: "cypress/e2e/**/*.cy.ts",
    video: false,
    viewportWidth: 1280,
    viewportHeight: 800,
    retries: { runMode: 2, openMode: 0 },
    async setupNodeEvents(_on, config) {
      // SSR calls the Gateway from the Nuxt process, outside cy.intercept().
      const ranking = readFileSync(
        resolve(config.projectRoot, "cypress/fixtures/public-ranking.json"),
      );
      const gateway = createServer((request, response) => {
        const path = request.url?.split("?")[0];
        if (request.method !== "GET" || path !== "/api/leaderboard/v1/public") {
          response.writeHead(404).end();
          return;
        }
        response
          .writeHead(200, { "Content-Type": "application/json" })
          .end(ranking);
      });
      await new Promise<void>((ready, reject) => {
        gateway.once("error", reject);
        gateway.listen(3101, "127.0.0.1", ready);
      });
      gateway.unref();
    },
  },
});
