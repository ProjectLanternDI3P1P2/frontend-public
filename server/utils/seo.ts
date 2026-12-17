/**
 * Crawler-facing files of the public site: `/robots.txt` and `/sitemap.xml`.
 *
 * Crawlers read `robots.txt` from the root of the origin only, so this site (which
 * owns `/`) also speaks for the game client served below `/game/` and for the
 * Keycloak realm below `/auth/`.
 */

/** Indexable pages. Parameterised pages (players, profiles) are not listed. */
export const SITEMAP_PATHS = [
  "/",
  "/leaderboard",
  "/leaderboard/statistics",
] as const;

/** Never indexed: the game (sign-in required), the identity server, the API, the component demos. */
export const DISALLOWED_PATHS = ["/game/", "/auth/", "/api/", "/demo"] as const;

/** Drops the trailing slash so that a path can be appended to the origin. */
export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

export function buildRobotsTxt(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${normalizeOrigin(origin)}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildSitemapXml(origin: string): string {
  const base = normalizeOrigin(origin);
  const urls = SITEMAP_PATHS.map(
    (path) => `  <url><loc>${base}${path}</loc></url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
