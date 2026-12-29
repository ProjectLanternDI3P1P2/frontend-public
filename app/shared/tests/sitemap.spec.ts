import { expect, it } from "vitest";
import { buildSitemap } from "../../../server/utils/sitemap";

it("lists the pages, then each valid public profile once", () => {
  const xml = buildSitemap("https://lantern.test", [
    "ari-12345678",
    "Ari-12345678",
    null,
    "me",
    "<bad>&",
  ]);
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

  expect(urls).toContain("https://lantern.test/");
  expect(urls).toContain("https://lantern.test/game/");
  expect(urls.filter((url) => url?.includes("/profiles/"))).toEqual([
    "https://lantern.test/profiles/ari-12345678",
  ]);
  expect(xml).not.toContain("bad");
});
