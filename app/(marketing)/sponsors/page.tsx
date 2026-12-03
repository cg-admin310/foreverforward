import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Eyebrow } from "@/components/marketing/blocks";
import { SponsorVideo } from "@/components/network/sponsor-video";
import { normalizeHex } from "@/lib/network/constants";
import { videoEmbedUrl } from "@/lib/network/video";
import { getPublicSponsors, type PublicSponsor, type PublicSponsorCredit } from "@/lib/network/public-sponsors";
import { pageMetadata } from "@/lib/seo/pages";

// Forever Forward's real sponsors (never samples), read from the Learning
// Network. Rebuilt hourly; saving or assigning a sponsor refreshes it sooner
// (lib/actions/network/sponsors.ts).
export const revalidate = 3600;

export const metadata: Metadata = pageMetadata("/sponsors");

const LINK = "font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]";
const PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 py-3.5 font-semibold text-[#0F1E45]";

// What a sponsor gets, as built into the Learning Network. Keep in step with
// "How we recognize sponsors" on /get-involved/sponsor.
const WHAT_SPONSORS_GET = [
  {
    title: "A chapter of the labs in their brand",
    body: "The 3D labs in the chapter they present carry their logo, colors and typeface, and the business learners explore is theirs.",
  },
  {
    title: "A page in the course",
    body: "Learners meet them inside the course: their message, a link to them, and a short video with captions.",
  },
  {
    title: "A place on this page",
    body: "Their logo, message and video here, with the chapter and course they present.",
  },
];

function creditLine(c: PublicSponsorCredit): string {
  if (c.chapters.length === 0) return `Sponsors ${c.courseTitle}`;
  return `Presents “${c.chapters.join("” and “")}” in ${c.courseTitle}`;
}

export default async function SponsorsPage() {
  const sponsors = await getPublicSponsors();

  return (
    <>
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>Learning Network</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Our sponsors
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
            Our courses are free for the fathers and young people who take them. Sponsors help keep them that way.
            Learners meet each sponsor inside the course, in the chapter that sponsor presents.
          </p>
        </div>
      </section>

      {sponsors.length > 0 ? (
        <>
          <section className="bg-[#F5F7FC] ff-light py-16 sm:py-20" aria-labelledby="sponsors-heading">
            <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
              <h2 id="sponsors-heading" className="max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
                Who sponsors our courses
              </h2>
              <ul className="mt-10 space-y-12">
                {sponsors.map((s) => (
                  <li key={s.id}>
                    <SponsorEntry sponsor={s} />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="bg-white ff-light py-16 sm:py-20" aria-labelledby="join-heading">
            <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
              <h2 id="join-heading" className="max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
                Sponsor a chapter
              </h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
                Your brand in a chapter&apos;s labs, a page in the course with your message and video, and a place on
                this page.
              </p>
              <div className="mt-8">
                <Link href="/get-involved/sponsor" className={PRIMARY}>
                  Become a sponsor
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="empty-heading">
          <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
            <h2 id="empty-heading" className="max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              Our sponsors will be listed here.
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
              When a business, a congregation or a neighbor sponsors a Forever Forward course, here is what they get.
            </p>
            <ul className="mt-10 grid gap-8 border-t border-[#0F1E45]/12 pt-8 md:grid-cols-3">
              {WHAT_SPONSORS_GET.map((w) => (
                <li key={w.title}>
                  <h3 className="text-lg font-semibold text-[#0F1E45]">{w.title}</h3>
                  <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{w.body}</p>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <Link href="/get-involved/sponsor" className={PRIMARY}>
                Become a sponsor
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <p className="text-sm text-[var(--ff-muted)]">
                Want to see a course first?{" "}
                <Link href="/network" className={LINK}>
                  Explore the Learning Network
                </Link>
              </p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function SponsorEntry({ sponsor: s }: { sponsor: PublicSponsor }) {
  const headingId = `sponsor-${s.id}`;
  // Their usual logo on white; a logo made for dark backgrounds on their main color.
  const logo = s.logoUrl || s.logoOnDarkUrl;
  const tile = s.logoUrl ? "#FFFFFF" : normalizeHex(s.primaryColor, "#0F1E45");
  const hasVideo = !!videoEmbedUrl(s.videoUrl);

  return (
    <article
      aria-labelledby={headingId}
      className={`grid gap-8 border-t border-[#0F1E45]/12 pt-8 ${hasVideo ? "lg:grid-cols-2" : ""}`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-5">
          {logo && (
            <div
              className="flex h-20 w-40 shrink-0 items-center justify-center rounded-xl border border-[#0F1E45]/12 p-3"
              style={{ background: tile }}
            >
              {/* Sponsor logos are uploaded by admins and can come from anywhere. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt={`${s.name} logo`} className="max-h-full max-w-full object-contain" />
            </div>
          )}
          <h3 id={headingId} className="text-2xl font-semibold tracking-tight text-[#0F1E45]">
            {s.name}
          </h3>
        </div>
        {s.credits.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm font-medium text-[#0F1E45]">
            {s.credits.map((c) => (
              <li key={creditLine(c)}>{creditLine(c)}</li>
            ))}
          </ul>
        )}
        {s.message && <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#1B2D5C]">{s.message}</p>}
        {s.linkUrl && (
          <p className="mt-5">
            <a href={s.linkUrl} target="_blank" rel="noopener noreferrer sponsored" className={`inline-flex items-center gap-1.5 ${LINK}`}>
              Visit {s.name}
              <ExternalLink className="h-4 w-4" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </p>
        )}
      </div>
      {hasVideo && <SponsorVideo name={s.name} url={s.videoUrl} />}
    </article>
  );
}
