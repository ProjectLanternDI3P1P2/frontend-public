import { describe, expect, it } from "vitest";
import {
  DISALLOWED_PATHS,
  SITEMAP_PATHS,
  buildRobotsTxt,
  buildSitemapXml,
  normalizeOrigin,
} from "../../../server/utils/seo";

describe("robots.txt", () => {
  it("allows the site, hides the game and the identity server, and points to the sitemap", () => {
    const robots = buildRobotsTxt("https://lantern.test");

    expect(robots).toContain("User-agent: *\nAllow: /\n");
    expect(robots).toContain("Disallow: /game/\n");
    expect(robots).toContain("Disallow: /auth/\n");
    expect(
      robots.trim().endsWith("Sitemap: https://lantern.test/sitemap.xml"),
    ).toBe(true);
  });

  it("tolerates a trailing slash on the origin", () => {
    expect(buildRobotsTxt("https://lantern.test/ ")).toContain(
      "Sitemap: https://lantern.test/sitemap.xml",
    );
    expect(normalizeOrigin("https://lantern.test///")).toBe(
      "https://lantern.test",
    );
  });
});

describe("sitemap.xml", () => {
  it("lists every indexable page with an absolute URL", () => {
    const sitemap = buildSitemapXml("https://lantern.test/");

    expect(sitemap).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(sitemap).toContain("<loc>https://lantern.test/</loc>");
    expect(sitemap).toContain("<loc>https://lantern.test/leaderboard</loc>");
    expect(sitemap).toContain(
      "<loc>https://lantern.test/leaderboard/statistics</loc>",
    );
    expect(sitemap.match(/<loc>/g)).toHaveLength(SITEMAP_PATHS.length);
  });

  it("never lists a page that robots.txt disallows", () => {
    for (const path of SITEMAP_PATHS) {
      expect(DISALLOWED_PATHS.some((blocked) => path.startsWith(blocked))).toBe(
        false,
      );
    }
  });
});
