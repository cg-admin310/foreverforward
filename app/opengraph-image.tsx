import { ImageResponse } from "next/og";
import { LamplightCard } from "@/components/brand/brand-image";

export const alt = "Forever Forward: the future belongs to our community";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Link preview card. As a file-based image it takes priority over the SVG named in the root layout's metadata. */
export default function OpengraphImage() {
  return new ImageResponse(<LamplightCard />, { ...size });
}
