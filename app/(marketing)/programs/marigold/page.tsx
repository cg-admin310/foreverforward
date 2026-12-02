import type { Metadata } from "next";
import { JsonLd } from "@/lib/seo/jsonld";
import { MarigoldContent } from "./marigold-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/programs/marigold");

const marigoldSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Marigold",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  url: "https://marigold.4everforward.net/",
  description:
    "Marigold is a free tool from Forever Forward that decodes a child's IEP into plain language for parents and connects families to matched therapies and programs.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  provider: {
    "@type": "NGO",
    name: "Forever Forward",
    url: "https://www.4everforward.net",
  },
};

export default function MarigoldPage() {
  return (
    <>
      <JsonLd data={marigoldSchema} />
      <MarigoldContent />
    </>
  );
}
