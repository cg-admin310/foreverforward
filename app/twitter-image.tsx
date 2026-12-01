import { ImageResponse } from "next/og";
import { LamplightCard } from "@/components/brand/brand-image";

export const alt = "Forever Forward: the future belongs to our community";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function TwitterImage() {
  return new ImageResponse(<LamplightCard />, { ...size });
}
