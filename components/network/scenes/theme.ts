// Brand and palette for interactive scenes. A scene is drawn in Forever
// Forward's colors unless a sponsor owns the chapter it's in, in which case
// the sponsor's name, colors, logo, typeface and kind of business take over.

import { normalizeHex } from "@/lib/network/constants";
import type { BusinessType, SponsorView, StageTheme } from "@/lib/network/types";

export interface SceneBrand {
  name: string;
  primary: string;
  accent: string;
  logoUrl: string | null;
  font: string;
  businessType: BusinessType;
  isSponsor: boolean;
  isSample: boolean;
}

/** The typefaces a sponsor can choose for their name on a scene. */
export const SPONSOR_FONTS: Record<string, { label: string; css: string }> = {
  sans: { label: "Clean sans", css: "var(--font-public-sans), system-ui, sans-serif" },
  condensed: { label: "Bold condensed", css: "var(--font-ff-display), var(--font-public-sans), sans-serif" },
  serif: { label: "Classic serif", css: "var(--font-ff-serif), Georgia, serif" },
  rounded: { label: "Friendly rounded", css: "var(--font-ff-rounded), var(--font-public-sans), sans-serif" },
};

export const FOREVER_FORWARD_BRAND: SceneBrand = {
  name: "Forever Forward",
  primary: "#F2A93B",
  accent: "#FFC85C",
  logoUrl: "/images/brand/ff-favicon-gold.svg",
  font: SPONSOR_FONTS.condensed.css,
  businessType: "office",
  isSponsor: false,
  isSample: false,
};

export function brandFor(sponsor: SponsorView | null | undefined): SceneBrand {
  if (!sponsor) return FOREVER_FORWARD_BRAND;
  return {
    name: sponsor.name,
    primary: normalizeHex(sponsor.primary_color, "#F2A93B"),
    accent: normalizeHex(sponsor.accent_color, "#FFC85C"),
    logoUrl: sponsor.logo_on_dark_url || sponsor.logo_url,
    font: (SPONSOR_FONTS[sponsor.font] ?? SPONSOR_FONTS.sans).css,
    businessType: sponsor.business_type,
    isSponsor: true,
    isSample: sponsor.is_sample,
  };
}

export interface ScenePalette {
  bg: string;
  panel: string;
  raised: string;
  /** Surface color for 3D objects: light enough to read against the stage. */
  body: string;
  line: string;
  text: string;
  muted: string;
  signal: string;
  danger: string;
  ok: string;
}

export const PALETTES: Record<StageTheme, ScenePalette> = {
  // "ember" is the stored name of the Father Forward stage. Since the
  // Lamplight rebrand it is a midnight stage lit by lamplight.
  ember: {
    bg: "#0F1E45",
    panel: "#16275A",
    raised: "#213670",
    body: "#56679A",
    line: "#33447A",
    text: "#F5F7FC",
    muted: "#A9B4D0",
    signal: "#FFC85C",
    danger: "#FF6B57",
    ok: "#7BD88F",
  },
  orbit: {
    bg: "#070D1C",
    panel: "#0E1730",
    raised: "#18244A",
    body: "#3F5185",
    line: "#2B3D6E",
    text: "#EEF2FA",
    muted: "#94A3C4",
    signal: "#41E0FF",
    danger: "#FF5C7A",
    ok: "#6CF2B0",
  },
};

export type SceneEvent =
  | { type: "task"; id: string }
  | { type: "challenge-complete"; seconds: number };

/** What every scene controller receives. */
export interface SceneProps {
  config: Record<string, unknown>;
  brand: SceneBrand;
  palette: ScenePalette;
  onEvent?: (event: SceneEvent) => void;
}
