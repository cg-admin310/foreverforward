import { ImageResponse } from "next/og";
import { LamplightIcon } from "@/components/brand/brand-image";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Favicon: the Lamplight tile (midnight, white F, marigold lamp). */
export default function Icon() {
  return new ImageResponse(<LamplightIcon size={32} />, { ...size });
}
