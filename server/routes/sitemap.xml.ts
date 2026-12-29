import type { PublicRankingResponse } from "../../app/features/leaderboard/types";
import { createGatewayClient } from "../../app/shared/utils/gateway";
import { buildSitemap } from "../utils/sitemap";

// shortcut: the 100 best heroes, read further pages once the ranking holds more.
const rankedProfiles = defineCachedFunction(
  async () => {
    const config = useRuntimeConfig();
    const { entries } = await createGatewayClient({
      baseUrl: config.apiGatewayServerUrl || config.public.apiGatewayUrl,
      apiVersion: config.public.apiVersion,
    }).get<PublicRankingResponse>("leaderboard/public", {
      query: { page: 1, pageSize: 100 },
      signal: AbortSignal.timeout(5000),
    });
    return entries.map((entry) => entry.profileRef ?? null);
  },
  { name: "sitemap-profiles", getKey: () => "all", maxAge: 3600 },
);

export default defineEventHandler(async (event) => {
  setHeader(event, "content-type", "application/xml; charset=utf-8");
  // Without the Gateway, the site's own pages are still worth listing.
  const profiles = await rankedProfiles().catch(() => []);
  return buildSitemap(useRuntimeConfig().public.siteUrl, profiles);
});
