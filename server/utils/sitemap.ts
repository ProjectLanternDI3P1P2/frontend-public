import { profilePath, validProfileRef } from "../../app/features/leaderboard/profileRules";

const PAGES = ["/", "/how-to-play", "/heroes", "/faq", "/leaderboard", "/game/"];

/** Every indexable page, then the public profile of each ranked player once. */
export function buildSitemap(
  siteUrl: string,
  profileRefs: (string | null | undefined)[],
): string {
  const profiles = profileRefs
    .filter((ref): ref is string => !!ref && validProfileRef(ref))
    .map(profilePath);
  const urls = [...PAGES, ...new Set(profiles)]
    .map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
