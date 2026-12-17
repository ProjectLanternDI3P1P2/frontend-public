import type { H3Event } from "h3";

/**
 * The public origin of the site, without trailing slash. `NUXT_PUBLIC_SITE_URL` wins;
 * without it the origin of the request is used, honouring the forwarded headers of
 * the gateway so that an internal hostname never ends up in a sitemap.
 */
export function siteOrigin(event: H3Event): string {
  const configured = useRuntimeConfig(event).public.siteUrl;
  return configured
    ? configured
    : getRequestURL(event, { xForwardedHost: true, xForwardedProto: true })
        .origin;
}
