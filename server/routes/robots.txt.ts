import { buildRobotsTxt } from "../utils/seo";
import { siteOrigin } from "../utils/site-origin";

export default defineEventHandler((event) => {
  setHeader(event, "content-type", "text/plain; charset=utf-8");
  setHeader(event, "cache-control", "public, max-age=3600");
  return buildRobotsTxt(siteOrigin(event));
});
