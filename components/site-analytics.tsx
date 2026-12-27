"use client";

// Vercel Web Analytics (cookie-free page counts), with private parts of
// addresses removed before anything is sent: the token in a guardian's
// consent link, class join codes, password-reset details and query strings.

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function scrub(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname
    .replace(/\/guardian\/[^/]+/, "/guardian/[token]")
    .replace(/\/my\/[^/]+/, "/my/[key]")
    .replace(/\/verify\/[^/]+/, "/verify/[code]")
    .replace(/\/class\/[^/]+/, "/class/[code]");
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={scrub} />;
}
