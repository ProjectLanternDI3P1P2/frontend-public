# Project Lantern — public site

The discoverable half of Project Lantern: landing page, universe, how to play,
the live season, and the service status page.

"EASY TO DISCOVER" is one of the three product promises in the client briefing,
which is why this application exists separately from the game client
(ADR-FE-002) and lives in its own repository (ADR-FE-007).

> **Architecture overview:** open [`docs/architecture.html`](docs/architecture.html)
> in any browser (double-click it). It covers both front-end applications, the
> ADR → code mapping, the data flows and the open decisions. It needs no
> tooling; the diagrams need an internet connection.

## Rendering — the decision this repo exists to carry

ADR-FE-003 requires hybrid rendering, with **every non-default route documented
and justified**. The policy, the two allowed SSR shapes and the register of
routes live in [docs/rendering-modes.md](docs/rendering-modes.md); the modes
themselves are declared in `nuxt.config.ts` → `routeRules`.

In short:

- **Static is the default** — cheap, indexable, readable before JavaScript runs,
  and it survives the API Gateway being down.
- **SSR is the exception and has to be argued**: what changes between two
  requests that a build cannot know? Two shapes are allowed, one with a `swr`
  window, one with caching disabled — and an SSR route without a stated caching
  strategy is not acceptable.
- **CSR is never the default here.** The authenticated game client is the CSR
  application (ADR-FE-004); this one is not.

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

| Command                             | What it does                                   |
| ----------------------------------- | ---------------------------------------------- |
| `npm run dev`                       | Development server on http://localhost:3000    |
| `npm run build` / `npm run preview` | Production build (server + prerendered routes) |
| `npm run generate`                  | Static-only output, for the prerendered subset |
| `npm run lint`                      | ESLint, including the accessibility rules      |
| `npm run typecheck`                 | `vue-tsc` over the whole application           |
| `npm run test:unit`                 | Vitest                                         |
| `npm run test:e2e`                  | Cypress against a running server               |

`GET /healthz` returns app name, version, commit and build time.

### Search engines

- An indexable page calls `usePageSeo(title, description)`; `app/app.vue` adds its canonical link and
  link preview. Add its path to `server/utils/sitemap.ts` too.
- `/sitemap.xml` lists those pages and the public profiles of ranked players (Gateway read, cached
  for one hour).
- `public/robots.txt` and `siteUrl` in `nuxt.config.ts` name the production origin
  (`https://groupe7.diiage.org`): update both if the domain changes.

For the production-build Cypress suite, start `node .output/server/index.mjs`
with `NUXT_API_GATEWAY_SERVER_URL=http://127.0.0.1:3101`, then run
`npm run test:e2e`. Cypress serves the SSR Gateway fixture on port 3101.

## Sign-in and Gateway configuration

The public site shares the game's `lantern-public` Keycloak client and uses the
authorization code flow with PKCE. The browser restores its tab session after
hydration and uses its access token for endpoints that require sign-in. Every
visitor gets the same public HTML.

Use the Keycloak and Gateway services from the game repository's local stack.
The Keycloak client needs the public site's origin in Web origins and its routes
in the sign-in and post-logout redirect URIs.

For `npm run dev`, the copied `.env.example` explicitly points the browser and
SSR to the local Gateway on `http://localhost:8088`. Build production images
without that development `.env` file. Built deployments serve the frontend
and the browser's `/api` calls through Traefik on the same origin. Set
`NUXT_API_GATEWAY_SERVER_URL` on the Nuxt server to an absolute Gateway URL
reachable from the container. Prerendered HTML keeps the public configuration
from the build. Request-time renders and the Keycloak config endpoint use
Nuxt's runtime configuration.

When running the full stack from `frontend-game`, set
`NUXT_API_GATEWAY_SERVER_URL: http://traefik:3001` under
`services.frontend-public.environment` in a local Compose override. Port
3001 is the public Traefik entrypoint on the shared Docker network. The
standalone backend stack publishes the Gateway on host port 8088 for
`npm run dev`.

| Environment variable | Purpose |
| -------------------- | ------- |
| `NUXT_PUBLIC_KEYCLOAK_URL` | Browser-visible Keycloak base URL |
| `NUXT_PUBLIC_KEYCLOAK_REALM` | Keycloak realm, defaults to `lantern` |
| `NUXT_PUBLIC_KEYCLOAK_CLIENT_ID` | Public Keycloak client, defaults to `lantern-public` |
| `NUXT_PUBLIC_API_GATEWAY_URL` | Browser-visible Gateway base URL, defaults to `/` |
| `NUXT_API_GATEWAY_SERVER_URL` | Absolute Gateway URL for SSR, optional when the public URL is absolute |

## Architecture map

This repository is an **architecture skeleton**: the rendering policy, the
folder shape, the ownership map and the quality gates are in place. The features
themselves are empty on purpose — they belong to the squads that own them.

```text
app/
  features/
    _template/   the worked example; copy it to start a feature
    auth/        Keycloak browser session
    universe/    heroes and creatures      | each holds its README:
    rules/       how to play               | owner squad, expected rendering
    season/      live season               | mode, scope
    status/      service health            |
  shared/
    ui/          presentational primitives, auto-imported
    composables/ useGateway
    utils/       gateway transport, telemetry
  pages/         routes; they compose features
  layouts/ plugins/ assets/styles/
server/routes/healthz.ts
cypress/         end-to-end harness
docs/            adr/, rendering modes, tokens, budgets, accessibility
lighthouse-budget.json
```

`app/pages/` holds a single placeholder. Each squad adds its own routes, its
navigation entry, its `routeRules` line and its row in the rendering register.

To start a feature: `cp -r app/features/_template app/features/<name>` and
follow its README.

The structure, the ownership rules and the "add a feature" procedure are the
same as in the game client (ADR-FE-009) — see that repository's README for the
long form. The short version:

- Only `api/` talks to the API Gateway, through hand-written typed functions
  (ADR-FE-011).
- Nothing moves into `shared/` before it has two real consumers.
- No literal colour or spacing in a component: use a design token (ADR-FE-010).
- Every new route declares its rendering mode in `nuxt.config.ts` **and**
  justifies it in `docs/rendering-modes.md` (ADR-FE-003).

## Performance

Budgets and how they are measured: [docs/performance-budgets.md](docs/performance-budgets.md).
Lighthouse runs in CI against the representative routes with
`lighthouse-budget.json`; the field measurements collected by the telemetry
plugin remain the reference for real user experience (ADR-FE-013, ADR-FE-014).

## Accessibility

The public site targets RGAA compliance with **no expected exception**: nothing
here is a gameplay constraint. See [docs/accessibility.md](docs/accessibility.md).

# Container logs

The server and relayed browser event schema is documented in
[docs/container-logging.md](docs/container-logging.md).
