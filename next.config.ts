import type { NextConfig } from "next";

// The learning network's PDFs (certificates, plans, syllabus, guide,
// worksheets, outcomes, partner flyers) read the brand fonts from disk at
// runtime, so the font files have to ship with those routes.
const PDF_FONTS = [
  "./node_modules/@fontsource/poppins/files/poppins-latin-{400,600,700}-normal.woff",
  "./node_modules/@fontsource/big-shoulders/files/big-shoulders-latin-{400,700,800}-normal.woff",
];

// What a page may load, and from where. If someone ever slipped a script or a
// form into a page, the browser still wouldn't fetch code from their site or
// send them anyone's sign-in. Next's own inline scripts need 'unsafe-inline';
// a nonce would be stricter, but it stops pages from being cached.
// 'wasm-unsafe-eval' lets Keep It Cool's game engine run (WebAssembly only, not eval).
const DB = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const DEV = process.env.NODE_ENV === "development";
const CONTENT_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://js.stripe.com https://*.js.stripe.com${DEV ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:" + (DB.startsWith("http:") ? ` ${DB}` : ""),
  "font-src 'self' data:",
  `media-src 'self' blob: ${DB}`,
  `connect-src 'self' blob: data: ${DB} ${DB.replace(/^http/, "ws")} https://api.stripe.com https://fonts.googleapis.com${DEV ? " ws:" : ""}`,
  "frame-src 'self' https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://www.google.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/network/**/*": PDF_FONTS,
    "/api/funders-summary": PDF_FONTS,
    "/api/proposals/**/*": PDF_FONTS,
  },
  async redirects() {
    return [
      // One Center: the Outpost's fix-it jobs are in the valley outside it, and
      // the Game Lab is a tab in the arcade.
      { source: "/lula/outpost", destination: "/lula/center?go=valley", permanent: false },
      { source: "/lula/make", destination: "/lula/arcade?tab=lab", permanent: false },
      // Littles: the classes grew into Activities, and Story Nook is the Library.
      { source: "/lula/little/classes", destination: "/lula/little/activities", permanent: false },
      { source: "/lula/little/classes/:id", destination: "/lula/little/activities/:id", permanent: false },
      { source: "/lula/little/story-nook", destination: "/lula/little/library", permanent: false },
      // Teens have educators, Littles have teachers.
      { source: "/lula/tutors", destination: "/lula/educators", permanent: false },
      { source: "/lula/tutors/:slug", destination: "/lula/educators/:slug", permanent: false },
      // Full Sync has its own page in LULA Littles.
      { source: "/lula/little/fest", destination: "/lula/little/full-sync", permanent: false },
      { source: "/lula/little/fest/keep-it-cool", destination: "/lula/little/full-sync/keep-it-cool", permanent: false },
      // December 2026: the site is laid out by who's visiting. Teen classes are
      // in LULA, and Get started is the one way in. These stay temporary so a
      // browser never keeps an old answer.
      {
        source: "/programs/tech-ready-youth",
        destination: "/lula/courses/tech-ready-youth",
        permanent: false,
      },
      {
        source: "/get-involved/enroll",
        has: [{ type: "query", key: "program", value: "tech-ready-youth-class" }],
        destination: "/lula/courses/tech-ready-youth",
        permanent: false,
      },
      {
        source: "/get-involved/enroll",
        has: [{ type: "query", key: "program", value: "tech-ready-youth" }],
        destination: "/get-started?for=child",
        permanent: false,
      },
      {
        source: "/get-involved/enroll",
        has: [{ type: "query", key: "track", value: "course" }],
        missing: [{ type: "query", key: "program" }],
        destination: "/network#upcoming",
        permanent: false,
      },
      {
        source: "/get-involved/enroll",
        missing: [{ type: "query", key: "program" }],
        destination: "/get-started",
        permanent: false,
      },
      {
        source: "/get-involved/assess",
        destination: "/get-started",
        permanent: false,
      },
      // "Headset practice" was renamed Proving Ground.
      {
        source: "/headset-practice",
        destination: "/proving-ground",
        permanent: true,
      },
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
      // From Script to Screen retired. LULA came back in December 2026 as the
      // middle school side of the site, at /lula.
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
        destination: "/lula",
        permanent: true,
      },
      // December 2026: Career Forward retired. Its workshops ended (Networking
      // Live) or became Learning Network courses coming soon (security, trades).
      {
        source: "/programs/career-forward",
        destination: "/network#coming-soon",
        permanent: true,
      },
      {
        source: "/programs/networking-live",
        destination: "/network#coming-soon",
        permanent: true,
      },
      {
        source: "/programs/security-path",
        destination: "/network#coming-soon",
        permanent: true,
      },
      {
        source: "/programs/it-foundations",
        destination: "/network/courses/father-forward-project",
        permanent: true,
      },
      {
        source: "/programs/father-forward",
        destination: "/network/courses/father-forward-project",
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
      // Sponsor pages merged December 2026 — the sponsor list now lives on the
      // one sponsor page, which the nav, footer and every ask already link to.
      {
        source: "/sponsors",
        destination: "/get-involved/sponsor#our-sponsors",
        permanent: true,
      },
      // The old member portal (/portal) is retired: no one has memberships or
      // progress there. Learners use the Learning Network now. Not permanent, so
      // browsers don't cache it if /portal is ever reused.
      {
        source: "/portal/login",
        destination: "/network/forever-forward/sign-in",
        permanent: false,
      },
      {
        source: "/portal/signup",
        destination: "/network/forever-forward/next-class",
        permanent: false,
      },
      {
        source: "/portal/:path*",
        destination: "/network/forever-forward/home",
        permanent: false,
      },
      {
        source: "/portal",
        destination: "/network/forever-forward/home",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      // Every page: no guessing file types, no showing our pages inside someone
      // else's site, and other sites only learn our domain, never the full address.
      // Keep this first, so the stricter rules below win.
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CONTENT_POLICY },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      // The home page neighborhood's pictures are versioned by folder (v1, v2, ...),
      // so a file never changes in place and browsers can keep it for a year.
      {
        source: "/images/block/v1/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Private sponsor proposals: never indexed, even if a link gets out.
      {
        source: "/proposals/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      // A client's own page: never indexed, and its address is never passed on.
      {
        source: "/my/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/packet/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
    ];
  },
};

export default nextConfig;
