import { ImageResponse } from "next/og";
import { LamplightIcon } from "@/components/brand/brand-image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: full-bleed midnight (iOS rounds the corners itself). */
export default function AppleIcon() {
  return new ImageResponse(<LamplightIcon size={180} bleed />, { ...size });
}
