import type { Metadata } from "next";
import { Archivo, Geist_Mono, Public_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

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
  description:
    "Forever Forward is a 501(c)(3) nonprofit in Greater Los Angeles. We introduce our community to the technologies shaping tomorrow (AI, robots, 3D printing, and space tech), train mothers, fathers, and anyone ready for real careers in tech and the skilled trades, help nonprofits and community organizations get technology that works, and spark kids and youth to create, not just consume.",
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
    "South LA",
  ],
  authors: [{ name: "Thomas TJ Wilform" }],
  creator: "Forever Forward Foundation",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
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
    description:
      "Introductions to AI, robots, 3D printing, and space tech. Training in tech and the trades. Tech help for nonprofits. For our whole community across Greater Los Angeles.",
    images: [
      {
        url: "/images/brand/ff-social-og-image.svg",
        width: 1200,
        height: 630,
        alt: "Forever Forward: the future belongs to our community",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Forever Forward | The Future Belongs to Our Community",
    description:
      "Introductions to AI, robots, 3D printing, and space tech. Training in tech and the trades. Tech help for nonprofits. Across Greater LA.",
    images: ["/images/brand/ff-social-og-image.svg"],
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
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
