import type { Metadata } from "next";
import { JsonLd } from "@/lib/seo/jsonld";
import { CommonGroundContent } from "./commonground-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/programs/commonground");

const commonGroundSchema = {
  "@context": "https://schema.org",
  "@type": "MobileApplication",
  name: "CommonGround",
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web, iOS, Android",
  url: "https://www.find-commonground.com/",
  description:
    "CommonGround is a co-parenting app that lowers conflict between separated parents: it cools tense messages, coordinates schedules, splits shared costs, and keeps children out of the middle.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    description: "Free to start, with optional paid plans.",
  },
};

export default function CommonGroundPage() {
  return (
    <>
      <JsonLd data={commonGroundSchema} />
      <CommonGroundContent />
    </>
  );
}
