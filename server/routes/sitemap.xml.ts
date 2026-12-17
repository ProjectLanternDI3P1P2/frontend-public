import { buildSitemapXml } from "../utils/seo";
import { siteOrigin } from "../utils/site-origin";

export default defineEventHandler((event) => {
  setHeader(event, "content-type", "application/xml; charset=utf-8");
  setHeader(event, "cache-control", "public, max-age=3600");
  return buildSitemapXml(siteOrigin(event));
});
