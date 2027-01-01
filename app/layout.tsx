import type { Metadata } from "next";
import { SiteAnalytics } from "@/components/site-analytics";
import { EarlyShow } from "@/components/site/early-show";
import { EarlySubmit } from "@/components/site/early-submit";
import { Archivo, Geist_Mono, Public_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { MISSION } from "@/lib/constants";
import { SITE_URL } from "@/lib/site";

// Lamplight type: Public Sans for text, Archivo (with its width axis) for headings.
const publicSans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], display: "swap" });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Forever Forward | The Future Belongs to Our Community",
    template: "%s | Forever Forward",
  },
  description: MISSION.meta,
  keywords: [
    "Forever Forward",
    "nonprofit",
    "tech training",
    "skilled trades",
    "AI education",
    "community technology",
    "nonprofit IT services",
    "CompTIA Tech+",
    "youth STEM",
    "Black community tech",
    "workforce development",
    "robotics",
    "3D printing",
    "Los Angeles",
    "Compton",
  ],
  authors: [{ name: "Thomas TJ Wilform" }],
  creator: "Forever Forward Foundation",
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: "/images/brand/ff-favicon-gold.svg", type: "image/svg+xml" },
    ],
    apple: "/images/brand/ff-social-profile-square.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Forever Forward",
    title: "Forever Forward | The Future Belongs to Our Community",
    description: MISSION.meta,
    images: [
      {
        url: "/images/brand/ff-social-og.jpg",
        width: 1200,
        height: 630,
        alt: "Forever Forward: the future belongs to our community",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Forever Forward | The Future Belongs to Our Community",
    description: MISSION.meta,
    images: ["/images/brand/ff-social-og.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${publicSans.variable} ${archivo.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <EarlySubmit />
        <EarlyShow />
        {children}
        <Toaster position="top-right" />
        {/* Page visits, cookie-free and without ad trackers (Vercel Web Analytics). */}
        <SiteAnalytics />
      </body>
    </html>
  );
}
