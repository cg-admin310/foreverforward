import type { Metadata } from "next";
import { MotmContent } from "./motm-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/events/movies-on-the-menu");

export default function MoviesOnTheMenuPage() {
  return <MotmContent />;
}
