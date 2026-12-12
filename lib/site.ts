// The public site's address. Everything that builds an absolute link (sitemap,
// robots, metadata, emails, structured data) reads it from here, so the domain
// lives in one place. NEXT_PUBLIC_SITE_URL wins when it's set.

export const SITE_HOST = "www.4everforward.net";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`).replace(/\/$/, "");

/** An absolute link on the public site. */
export function siteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Where links inside emails point. Always the live site, so an email sent from
 * a laptop (where NEXT_PUBLIC_SITE_URL is localhost) or a preview build never
 * sends people to an address they can't open. Set EMAIL_SITE_URL only to test
 * email links against another site you control.
 */
export const EMAIL_SITE_URL = (process.env.EMAIL_SITE_URL || `https://${SITE_HOST}`).replace(/\/$/, "");

/** An absolute link for an email. */
export function emailUrl(path = "/"): string {
  return `${EMAIL_SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
