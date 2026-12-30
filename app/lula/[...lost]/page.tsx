import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Nothing out here", robots: { index: false } };

/** Any LULA address that isn't a page. Without this, a bad link drops kids onto the main site. */
export default function LostPage() {
  notFound();
}
