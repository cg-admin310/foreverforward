// An organization's public landing page on the Learning Network
// (/network/<org>), given its data; app/network/[org]/page.tsx loads it.
//
// Every organization's page wears its own colors (set by the layout as
// --org-primary and friends). Forever Forward, the host, always wears the
// Lamplight brand (withHostBrand) and gets its display face and photo.

import Image from "next/image";
import { SELF_SIGNUP_OPEN, startPath } from "@/lib/signup";
import Link from "next/link";
import { Check } from "lucide-react";
import type { DirectoryCourse } from "@/lib/actions/network/orgs";
import type { NetOrg } from "@/lib/network/types";
import { NETWORK_BASE, orgPath } from "@/lib/network/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { OrgMark } from "@/components/network/ui";
import { CourseCard } from "@/components/network/course-card";
import { CookieNotice } from "@/components/site/cookie-notice";
import { LEARN_WAYS } from "@/components/network/public-chrome";

const HOST_PHOTO = {
  src: "/images/community/home-hero.jpg",
  alt: "A father helping his daughter on a laptop at the kitchen table in the evening",
};

/** Columns for the landing points on wide screens, so there's no lone tile on the last row. */
const POINT_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 4: "lg:grid-cols-4" };

/** The page itself, given its data (the route loads it). */
export function OrgLanding({
  org,
  courses,
  syllabi,
  signedIn,
}: {
  org: NetOrg;
  courses: DirectoryCourse[];
  syllabi: Map<string, string>;
  signedIn: boolean;
}) {
  const open = org.status === "active";

  const host = org.is_host;
  const heading = host ? "font-[family-name:var(--font-ff-display)] font-extrabold leading-[1]" : "font-bold leading-[1.08]";
  const headline = org.landing_headline || (host ? "Learn tech the way you already think." : `Welcome to ${org.name}`);
  const body =
    org.landing_body ||
    org.tagline ||
    "Courses, events and a place to talk, for our members.";
  const photo = org.hero_image_url ? { src: org.hero_image_url, alt: "" } : host ? HOST_PHOTO : null;
  const points = org.landing_points ?? [];

  const joinHref = startPath(org.slug);
  const signInHref = orgPath(org.slug, "sign-in");

  return (
    <div className={`${ffDisplay.variable} min-h-screen bg-[#F5F7FC] ff-light`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-[#0F1E45]"
      >
        Skip to content
      </a>

      <div className="relative overflow-hidden bg-[var(--org-primary)] text-[var(--org-on-primary)]">
        {host && (
          <div
            aria-hidden
            className="pointer-events-none absolute -left-40 bottom-[-18rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.18),transparent_65%)]"
          />
        )}

        <header className="relative border-b border-[var(--org-on-primary)]/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6">
            {host ? (
              <Link href="/" className="flex items-center gap-3" aria-label="Forever Forward home">
                <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={171} height={40} className="h-8 w-auto sm:h-9" />
                <span className="hidden border-l border-white/20 pl-3 text-sm font-semibold text-[#B8C2DC] sm:inline">
                  Member site
                </span>
              </Link>
            ) : (
              <div className="flex min-w-0 items-center gap-3">
                <OrgMark org={org} size={40} />
                <span className="truncate text-base font-semibold">{org.name}</span>
              </div>
            )}
            <nav aria-label={`${org.name} members`} className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold">
              {signedIn ? (
                <Link
                  href={orgPath(org.slug, "home")}
                  className="inline-flex min-h-10 items-center rounded-lg bg-[var(--org-accent)] px-4 text-[var(--org-on-accent)] hover:opacity-90"
                >
                  Open member home
                </Link>
              ) : (
                <>
                  <Link href={signInHref} className="inline-flex min-h-10 items-center rounded-lg px-3 hover:underline underline-offset-4">
                    Sign in
                  </Link>
                  {open && (
                    <Link
                      href={joinHref}
                      className="inline-flex min-h-10 items-center rounded-lg bg-[var(--org-accent)] px-4 text-[var(--org-on-accent)] hover:opacity-90"
                    >
                      {SELF_SIGNUP_OPEN ? "Join free" : "Get on the list"}
                    </Link>
                  )}
                </>
              )}
            </nav>
          </div>
        </header>

        <section
          id="main"
          className={`relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-10 sm:px-6 lg:items-center lg:pb-24 lg:pt-14 ${
            photo || points.length ? "lg:grid-cols-[1.05fr_0.95fr]" : ""
          }`}
        >
          <div>
            <h1 className={`${heading} max-w-xl text-[40px] tracking-tight sm:text-[56px]`}>{headline}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed opacity-85">{body}</p>
            {open ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {signedIn ? (
                  <Link
                    href={orgPath(org.slug, "courses")}
                    className="inline-flex min-h-12 items-center rounded-xl bg-[var(--org-accent)] px-6 text-lg font-bold text-[var(--org-on-accent)] hover:opacity-90"
                  >
                    Go to my courses
                  </Link>
                ) : (
                  <>
                    <Link
                      href={joinHref}
                      className="inline-flex min-h-12 items-center rounded-xl bg-[var(--org-accent)] px-6 text-lg font-bold text-[var(--org-on-accent)] hover:opacity-90"
                    >
                      {SELF_SIGNUP_OPEN ? (host ? "Start free" : `Join ${org.name}`) : "Get on the list for the next class"}
                    </Link>
                    <Link
                      href={signInHref}
                      className="inline-flex min-h-12 items-center rounded-xl border border-[var(--org-on-primary)]/30 px-6 text-lg font-semibold hover:bg-[var(--org-on-primary)]/10"
                    >
                      I already have an account
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <p className="mt-8 rounded-lg bg-[var(--org-on-primary)]/10 px-4 py-3 text-sm">
                This member site is paused right now. Please check back soon.
              </p>
            )}
            {host && open && !signedIn && (
              <p className="mt-5 max-w-lg text-sm leading-relaxed opacity-75">
                Free for everyone. Ages 13 and up; if you&apos;re under 18, a parent or guardian says yes by email before you
                start.
              </p>
            )}
          </div>

          {photo ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-[var(--org-on-primary)]/10">
              {/* Partner photos are uploaded by the organization, so they're plain images. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={photo.alt} className="absolute inset-0 h-full w-full object-cover" />
            </div>
          ) : (
            points.length > 0 && (
              <ul className="space-y-4 rounded-2xl bg-[var(--org-on-primary)]/[0.07] p-6 sm:p-8">
                {points.map((point) => (
                  <li key={point} className="flex gap-3 text-[17px] leading-snug">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--org-accent)] text-[var(--org-on-accent)]">
                      <Check className="h-4 w-4" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            )
          )}
        </section>
      </div>

      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        {photo && points.length > 0 && (
          <ul className={`-mt-8 grid gap-4 sm:grid-cols-2 ${POINT_COLS[points.length] ?? "lg:grid-cols-3"}`}>
            {points.map((point) => (
              <li
                key={point}
                className="relative flex gap-3 rounded-xl border border-[#D5DBEA] bg-white ff-light p-5 text-[16px] leading-snug text-[#1B2D5C] shadow-sm"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--org-accent)] text-[var(--org-on-accent)]">
                  <Check className="h-4 w-4" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        )}

        {courses.length > 0 && (
          <section className="py-16" aria-labelledby="courses-title">
            <h2 id="courses-title" className={`${heading} text-4xl tracking-tight sm:text-5xl`}>
              Courses for members
            </h2>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[#33405F]">
              Free with your membership. Hands-on labs, a quick check at the start and the end, and a plan you keep.
            </p>
            <ul className={`mt-8 grid gap-6 sm:grid-cols-2 ${courses.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {courses.map((c) => (
                <CourseCard
                  key={c.offeringId}
                  c={c}
                  syllabus={syllabi.get(c.offeringId)}
                  startHref={signedIn ? orgPath(org.slug, "courses") : startPath(org.slug, c.offeringId)}
                  startLabel={signedIn ? "Open in my courses" : SELF_SIGNUP_OPEN ? "Join to start" : "Get on the list"}
                  headingClass={host ? undefined : "text-xl font-bold leading-snug"}
                />
              ))}
            </ul>
          </section>
        )}

        <section className="border-t border-[#D5DBEA] py-16" aria-labelledby="ways-title">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 id="ways-title" className={`${heading} text-4xl tracking-tight sm:text-5xl`}>
                Learn it your way.
              </h2>
              <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#33405F]">
                Any lesson can be rewritten in a different shape, and told through a world you already know, like sports,
                nursing, trucking or barbering. It teaches the same thing every time.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {LEARN_WAYS.map((w) => (
                <li key={w.title} className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
                  <h3 className="font-semibold text-[#0F1E45]">{w.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#33405F]">{w.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {org.about && (
          <section className="border-t border-[#D5DBEA] py-16" aria-labelledby="about-title">
            <h2 id="about-title" className={`${heading} text-4xl tracking-tight sm:text-5xl`}>
              About {org.name}
            </h2>
            <p className="mt-5 max-w-3xl whitespace-pre-line text-[17px] leading-relaxed text-[#1B2D5C]">{org.about}</p>
            {org.website_url && (
              <a
                href={org.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block font-semibold text-[var(--org-ink)] underline-offset-4 hover:underline"
              >
                Visit our website<span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </section>
        )}
      </div>

      <footer className="bg-[var(--org-primary)] text-[var(--org-on-primary)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            {host ? "The member site of Forever Forward, a 501(c)(3) nonprofit in Los Angeles, on the " : `${org.name} is part of the `}
            <Link href={NETWORK_BASE} className="font-semibold underline underline-offset-4">
              Forever Forward Learning Network
            </Link>
            .
          </span>
          <span className="flex flex-wrap gap-x-5 gap-y-2">
            {org.contact_email && (
              <a href={`mailto:${org.contact_email}`} className="hover:underline">
                {org.contact_email}
              </a>
            )}
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/accessibility" className="hover:underline">
              Accessibility
            </Link>
          </span>
        </div>
      </footer>
      <CookieNotice />
    </div>
  );
}
