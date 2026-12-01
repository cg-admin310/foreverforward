import type { NextConfig } from "next";

// The learning network's PDFs (certificates, plans, syllabus, guide,
// worksheets, outcomes, partner flyers) read the brand fonts from disk at
// runtime, so the font files have to ship with those routes.
const PDF_FONTS = [
  "./node_modules/@fontsource/poppins/files/poppins-latin-{400,600,700}-normal.woff",
  "./node_modules/@fontsource/big-shoulders/files/big-shoulders-latin-{400,700,800}-normal.woff",
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/network/**/*": PDF_FONTS,
    "/api/funders-summary": PDF_FONTS,
  },
  async redirects() {
    return [
      // IT services were removed from the public site — send old URLs to the mission.
      {
        source: "/services",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/services/free-assessment",
        destination: "/get-involved/partner",
        permanent: true,
      },
      {
        source: "/services/:slug",
        destination: "/about",
        permanent: true,
      },
      // Programs consolidated July 2026 — Making Moments became the events hub;
      // From Script to Screen and LULA retired from the public lineup.
      {
        source: "/programs/making-moments",
        destination: "/events",
        permanent: true,
      },
      {
        source: "/programs/from-script-to-screen",
        destination: "/programs",
        permanent: true,
      },
      {
        source: "/programs/lula",
        destination: "/programs",
        permanent: true,
      },
      // Blog retired July 2026 — Making Moments carries the community story now.
      {
        source: "/blog",
        destination: "/events",
        permanent: true,
      },
      {
        source: "/blog/:path*",
        destination: "/events",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
