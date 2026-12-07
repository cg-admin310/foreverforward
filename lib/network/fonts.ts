// Typefaces for Forever Forward signature courses and sponsor branding.
// Loaded only on the pages that use them (the course player and course page).

import { Archivo, DM_Serif_Display, Fredoka } from "next/font/google";

/**
 * The display face of signature courses and the Learning Network: Archivo at
 * its widest, the same headline face as the main site (globals.css sets the
 * width with font-stretch).
 */
export const ffDisplay = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-ff-display",
  display: "swap",
});

export const ffSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-ff-serif",
  display: "swap",
});

export const ffRounded = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-ff-rounded",
  display: "swap",
});

/** Class names that make every signature/sponsor font variable available. */
export const signatureFontVars = [ffDisplay.variable, ffSerif.variable, ffRounded.variable].join(" ");
