/**
 * The Learning Network's public header and footer (the network home and other
 * public network pages), in the site's brand: the Forever Forward logo links
 * back to the main site.
 */

import Image from "next/image";
import Link from "next/link";
import { CookieNotice } from "@/components/site/cookie-notice";
import { AskTravis } from "@/components/travis/ask-travis";
import { LEARNING_LENSES, LEARNING_STYLES, orgPath } from "@/lib/network/constants";

/** The photo for a course card: our documentary photos for the signature courses, else the course's own cover. */
const COURSE_ART: Record<string, string> = {
  "tech-ready-youth": "/images/programs/try-robotics.jpg",
  "father-forward-project": "/images/community/home-hero.jpg",
  "leading-a-forever-forward-course": "/images/programs/ff-orientation.jpg",
};
export function courseArt(slug: string, cover: string | null): string | null {
  return COURSE_ART[slug] ?? cover;
}

/** The lesson engine's styles and lenses, for the public pages. */
export const LEARN_WAYS = LEARNING_STYLES.map((s) => ({ title: s.label, text: s.blurb }));
export const LENS_NAMES = LEARNING_LENSES.filter((l) => l.id !== "general").map((l) => l.label);

const NAV = [
  { href: "/network#upcoming", label: "Coming up" },
  { href: "/network/courses", label: "Courses" },
  { href: "/proving-ground", label: "Proving Ground" },
  { href: "/network/join-the-network", label: "For organizations" },
  { href: "/lula", label: "LULA for teens" },
];

export function NetworkHeader({ cta = { href: "/network#join", label: "Join the network" } }: { cta?: { href: string; label: string } }) {
  return (
    <header className="relative z-20 border-b border-white/10 bg-[#0F1E45] ff-dark">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="Forever Forward home">
          <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={171} height={40} className="h-8 w-auto sm:h-9" />
          <span className="hidden border-l border-white/20 pl-3 text-sm font-semibold text-[#B8C2DC] xl:inline">Learning Network</span>
        </Link>
        <nav aria-label="Learning Network" className="flex items-center gap-1 whitespace-nowrap text-sm font-semibold">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hidden rounded-lg px-3 py-2 text-[#D6DCEC] hover:text-white lg:inline-flex">
              {n.label}
            </Link>
          ))}
          <Link href={orgPath("forever-forward", "sign-in")} className="hidden min-h-10 items-center rounded-lg px-3 text-[#D6DCEC] hover:text-white sm:inline-flex">
            Sign in
          </Link>
          <Link
            href={cta.href}
            className="inline-flex min-h-10 items-center rounded-lg bg-[#F2A93B] px-4 text-[#0F1E45] hover:bg-[#FFC85C]"
          >
            {cta.label}
          </Link>
          {/* Small screens: the same links in a menu, so the navigation never goes away. */}
          <details className="group relative lg:hidden">
            <summary className="ml-1 inline-flex min-h-10 min-w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-white/20 text-white [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Menu</span>
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg aria-hidden viewBox="0 0 24 24" className="hidden h-5 w-5 group-open:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </summary>
            <div className="absolute right-0 top-12 w-60 rounded-2xl border border-white/10 bg-[#0A1533] p-2 shadow-2xl">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex min-h-11 items-center rounded-lg px-3 text-[15px] text-[#D6DCEC] hover:bg-white/5 hover:text-white">
                  {n.label}
                </Link>
              ))}
              <Link href={orgPath("forever-forward", "sign-in")} className="flex min-h-11 items-center rounded-lg px-3 text-[15px] text-[#D6DCEC] hover:bg-white/5 hover:text-white sm:hidden">
                Sign in
              </Link>
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}

export function NetworkFooter() {
  return (
    <footer className="bg-[#0A1533] ff-dark">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pb-24 pt-8 text-sm text-[#9AA6C4] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>The Learning Network is where every Forever Forward course lives. Forever Forward is a 501(c)(3) nonprofit in Los Angeles.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <Link href="/" className="hover:text-white">
              4everforward.net
            </Link>
          </li>
          <li>
            <Link href="/programs" className="hover:text-white">
              Programs and events
            </Link>
          </li>
          <li>
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
          </li>
          <li>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
          </li>
          <li>
            <Link href="/accessibility" className="hover:text-white">
              Accessibility
            </Link>
          </li>
          <li>
            <Link href="/how-we-built-this" className="hover:text-white">
              How we built this
            </Link>
          </li>
        </ul>
      </div>
      <AskTravis />
      <CookieNotice />
    </footer>
  );
}
