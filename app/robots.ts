import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/leads",
          "/clients",
          "/program-management",
          "/documents",
          "/emails",
          "/travis",
          "/billing",
          "/workforce",
          "/events-admin",
          "/resources",
          "/donations",
          "/reports",
          "/blog-manager",
          "/settings",
          "/login",
          "/my",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
