import type { Metadata } from "next";
import { CONTACT_INFO, MISSION } from "@/lib/constants";
import { SITE_URL } from "@/lib/site";

const siteConfig = {
  name: "Forever Forward",
  description: MISSION.meta,
  url: SITE_URL,
  ogImage: "/images/brand/ff-social-og.jpg",
  author: "Forever Forward Foundation",
  phone: CONTACT_INFO.phone,
  email: CONTACT_INFO.email,
  address: CONTACT_INFO.address,
  founder: "Thomas 'TJ' Wilform",
};

interface GenerateMetadataOptions {
  title: string;
  /** Use the title as-is everywhere, without the site name after it. */
  absolute?: boolean;
  description?: string;
  image?: string;
  path?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  tags?: string[];
}

export function generateSiteMetadata({
  title,
  absolute = false,
  description = siteConfig.description,
  image = siteConfig.ogImage,
  path = "",
  noIndex = false,
  type = "website",
  publishedTime,
  modifiedTime,
  author,
  tags,
}: GenerateMetadataOptions): Metadata {
  const url = `${siteConfig.url}${path}`;
  const fullTitle = absolute ? title : title === "Home" ? siteConfig.name : `${title} | ${siteConfig.name}`;

  return {
    // The root layout's title template adds "| Forever Forward", so the page
    // title stays plain here. Share cards don't use the template, so they keep
    // the full title.
    title: absolute ? { absolute: title } : title === "Home" ? { absolute: siteConfig.name } : title,
    description,
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: siteConfig.name,
      images: [
        {
          url: image.startsWith("http") ? image : `${siteConfig.url}${image}`,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
      locale: "en_US",
      type: type === "article" ? "article" : "website",
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
      ...(author && { authors: [author] }),
      ...(tags && { tags }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.startsWith("http") ? image : `${siteConfig.url}${image}`],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
    },
  };
}

export function generateArticleMetadata({
  title,
  description,
  image,
  path,
  publishedTime,
  modifiedTime,
  author = siteConfig.founder,
  tags = [],
}: {
  title: string;
  description: string;
  image?: string;
  path: string;
  publishedTime: string;
  modifiedTime?: string;
  author?: string;
  tags?: string[];
}): Metadata {
  return generateSiteMetadata({
    title,
    description,
    image,
    path,
    type: "article",
    publishedTime,
    modifiedTime,
    author,
    tags,
  });
}

export { siteConfig };
