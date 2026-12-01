import type { Metadata } from "next";
import { Archivo, Big_Shoulders, Poppins, Public_Sans, Rethink_Sans, Unbounded } from "next/font/google";
import "@/components/brand/brand-board.css";

// Candidate faces for the three directions. Loaded only on this private page,
// and not preloaded, so nothing here touches the live site's font budget.
const aDisplay = Big_Shoulders({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--bb-a-display",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// Direction A keeps the pre-rebrand text face, which the root layout no longer loads.
const aBody = Poppins({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-poppins",
  display: "swap",
  preload: false,
});

const bDisplay = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--bb-b-display",
  display: "swap",
  preload: false,
});

const bBody = Public_Sans({
  subsets: ["latin"],
  variable: "--bb-b-body",
  display: "swap",
  preload: false,
});

const cDisplay = Unbounded({
  subsets: ["latin"],
  variable: "--bb-c-display",
  display: "swap",
  preload: false,
});

const cBody = Rethink_Sans({
  subsets: ["latin"],
  variable: "--bb-c-body",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Brand board",
  description: "Three brand directions for Forever Forward. Private draft.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function BrandBoardLayout({ children }: { children: React.ReactNode }) {
  const fonts = [aDisplay, aBody, bDisplay, bBody, cDisplay, cBody].map((f) => f.variable).join(" ");
  return <div className={`bb-root ${fonts}`}>{children}</div>;
}
