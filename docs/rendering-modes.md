# Rendering modes — public site

ADR-FE-003 requires that **every non-default route documents its rendering mode,
the reason for it, and the evidence that validates it.** This file is that
register. Declare concrete static routes with `prerender: true` so they are
generated during the build without crawling links.

The modes themselves are declared in `nuxt.config.ts` under `routeRules`; this
file explains them. If the two disagree, the code is the bug.

## The policy

**Static generation is the default.** It is cheap to serve, indexable, readable
before JavaScript runs, and it keeps working when the API Gateway does not.

**SSR is the exception**, and it has to be argued. The question is never "would
SSR be nicer here?" but "what changes between two requests that a build cannot
know?".

**CSR is never the default on this application.** It does not answer the SSR
requirement of the course, and it delays useful content until JavaScript has
loaded. The authenticated game client is the CSR application (ADR-FE-004); this
one is not.

## The two allowed SSR shapes

| Shape                   | Declaration                                       | When                                                                                                                                               |
| ----------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fresh-enough, indexable | `{ ssr: true, prerender: false, swr: <seconds> }` | The data changes while deployed, but a short shared cache window is acceptable. The window is what stops a traffic spike becoming a Gateway spike. |
| Never cached            | `{ ssr: true, prerender: false, cache: false }`   | A cached answer would be **wrong**, not merely stale — live availability, incident status.                                                         |

An SSR route without a stated caching strategy is not acceptable: ADR-FE-003
makes the caching strategy part of the decision, not an afterthought.

## Register of non-default routes

| Route          | Mode                                 | Why not static                                   | Why not CSR                                   | Caching                                                                                                          | How it is validated                                                               |
| -------------- | ------------------------------------ | ------------------------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/leaderboard` | SSR with client-side personalization | Ranking entries change as runs are consolidated. | Visitors get the ranking in the initial HTML. | Request-time rendering keeps each URL page current. Only anonymous table fields enter the HTML and Nuxt payload. | Verify raw HTML for pages 1 and 2, then sign in and open statistics in a browser. |

`/profiles/:ref` renders the public roster and history on the server. These
pages use `no-store` to avoid stale history and withdrawn profiles. The HTML
and Nuxt payload contain only public fields. Verify a direct anonymous request,
a filtered URL, a missing player (404) and a service outage (503).

`/leaderboard/players/:playerId` redirects old links with their history filters.
The `me` alias renders an uncached shell. Only a signed-in browser resolves it.

`/rankings` redirects to `/leaderboard`.

`/how-to-play`, `/heroes` and `/faq` are prerendered guides. `/sitemap.xml` is a
server route: it reads the ranked players from the Gateway, caches them for one
hour and lists only the static pages when the Gateway is down. Any unknown
address renders `[...slug].vue` on the server with a 404 status.

`/account`, `/account/statistics` and `/account/achievements` are prerendered as
page shells. The browser requests private data only after Keycloak establishes
a session. Hero statistics and hero achievements require a selected hero.
Account achievements load independently of the roster. The profile page
renders the deletion form for the authenticated Player endpoint. Generated
HTML contains no account data.

`/auth` is a prerendered sign-in shell. The browser guard waits for the
Keycloak session check and sends anonymous visits to Account routes through
`/auth` with the original path, query and fragment. The sign-in flow then
returns to that local destination.

The prerendered `/leaderboard/statistics` page forwards old links to Account in
the browser so it can also recognize the `#achievement-title` fragment.

`/demo` and its child routes intentionally follow the static default: their
component examples contain no request-specific data and remain usable when the
API Gateway is unavailable.

## Adding a route

1. Decide the mode. Static unless you can name the request-time concern in one
   sentence.
2. Declare it in `nuxt.config.ts` → `routeRules` (only if it is not the
   default).
3. If it is not static, add a row above. All six columns, including how you
   would notice if it silently drifted.
4. Add the assertion that proves it. For a static route, a `cy.request()` that
   finds the content in the raw HTML body is enough, and it fails loudly the day
   someone flips the route towards CSR.

Route ownership includes the rendering mode: the squad that owns the feature
owns this row (ADR-FE-003, ADR-FE-009).
