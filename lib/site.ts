// The public site's address. Everything that builds an absolute link (sitemap,
// robots, metadata, emails, structured data) reads it from here, so the domain
// lives in one place. NEXT_PUBLIC_SITE_URL wins when it's set.

export const SITE_HOST = "www.4everforward.net";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`).replace(/\/$/, "");

/** An absolute link on the public site. */
export function siteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
