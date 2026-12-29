import { fileURLToPath } from "node:url";

// ADR-FE-010: SCSS breakpoint helpers are injected so every component can use
// `bp.from(...)` without a fragile relative import path.
//
// The directory is given to sass as a LOAD PATH; it is never pasted into the
// injected SCSS source. A Windows absolute path inside an `@use "..."` string
// is a parsing hazard on both sides, and building it needed a backslash regex
// that broke the parser reading this very file.
const stylesDir = fileURLToPath(
  new URL("./app/assets/styles", import.meta.url),
);

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },

  // ADR-FE-003: hybrid rendering. The server runtime stays enabled so that the
  // routes listed in `routeRules` below can be rendered per request; everything
  // else is statically generated at build time. CSR is never the default.
  ssr: true,

  // ADR-FE-003: every non-default route declares its rendering mode here and is
  // justified in docs/rendering-modes.md.
  routeRules: {
    // Default: durable reference content is statically generated. It is cheap
    // to serve, indexable, readable before JavaScript runs, and it survives the
    // API Gateway being unavailable.
    "/": { prerender: true },
    "/how-to-play": { prerender: true },
    "/heroes": { prerender: true },
    "/faq": { prerender: true },
    "/account": { prerender: true },
    "/account/statistics": { prerender: true },
    "/account/achievements": { prerender: true },
    "/auth": { prerender: true },
    // The UI kit is for the team: keep it out of search engines.
    "/demo/**": { headers: { "x-robots-tag": "noindex" } },
    "/demo": { prerender: true },
    "/demo/actions": { prerender: true },
    "/demo/display": { prerender: true },
    "/demo/feedback": { prerender: true },
    "/demo/forms": { prerender: true },
    "/leaderboard": { ssr: true, prerender: false, cache: false },
    "/profiles/**": {
      ssr: true,
      prerender: false,
      cache: false,
      headers: { "cache-control": "no-store" },
    },
    "/leaderboard/players/**": {
      ssr: true,
      prerender: false,
      cache: false,
      headers: { "cache-control": "no-store" },
    },
    "/leaderboard/statistics": { prerender: true },
    "/rankings": { redirect: { to: "/leaderboard", statusCode: 301 } },

    // A route that genuinely needs a request-time render is declared here, one
    // entry per route, and justified in docs/rendering-modes.md. Two shapes are
    // allowed:
    //
    //   '/example':       { ssr: true, prerender: false, swr: 60 },
    //                     fresh-enough and indexable, with the shared cache
    //                     window bounding load on the service behind it;
    //
    //   '/example-live':  { ssr: true, prerender: false, cache: false },
    //                     correctness beats cost — a cached answer would be
    //                     wrong (incident status, live availability).
    //
    // An SSR route without a stated caching strategy is not acceptable
    // (ADR-FE-003). CSR is never the default on the public site.
  },

  nitro: {
    debug: false,
    timing: false,
    errorHandler: "./server/error-handler",
    // Generate the static routes declared above. Interactive routes and server
    // endpoints must stay out of the prerendered output.
    prerender: { crawlLinks: false, failOnError: false },
  },

  // ADR-FE-015: automated accessibility linting.
  modules: ["@nuxt/eslint"],

  // ADR-FE-009: only `shared/ui` is globally auto-imported.
  components: [{ path: "~/shared/ui", pathPrefix: false }],
  imports: { dirs: ["shared/composables", "shared/utils"] },

  css: ["~/assets/styles/main.scss"],

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "breakpoints" as bp;\n',
          loadPaths: [stylesDir],
        },
      },
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: "en" },
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#18141d" },
      ],
      link: [
        { rel: "icon", type: "image/png", href: "/favicon.png" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
  },

  // ADR-FE-011: the small number of public API calls goes through the Gateway.
  runtimeConfig: {
    apiGatewayServerUrl: "",
    public: {
      // Prerendered pages embed this URL, so the browser uses its own origin.
      // Nuxt applies NUXT_PUBLIC_* overrides to dev and request-time renders.
      apiGatewayUrl: "/",
      apiVersion: "v1",
      keycloakUrl: "/auth",
      keycloakRealm: "lantern",
      keycloakClientId: "lantern-public",
      // The game client: below the same origin in production.
      gameUrl: "/game/",
      // Origin of canonical links, link previews and the sitemap. Prerendered pages embed it.
      siteUrl: "https://groupe7.diiage.org",
      appName: "public-site",
      appVersion: "dev",
      commitSha: "local",
      builtAt: "local",
    },
  },

  typescript: { typeCheck: false, strict: true },
});
