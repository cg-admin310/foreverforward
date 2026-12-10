/**
 * The Learning Network's public header and footer (the network home and other
 * public network pages), in the site's brand: the Forever Forward logo links
 * back to the main site.
 */

import Image from "next/image";
import Link from "next/link";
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

export function NetworkHeader() {
  return (
    <header className="relative z-10 border-b border-white/10 bg-[#0F1E45] ff-dark">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="Forever Forward home">
          <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={171} height={40} className="h-8 w-auto sm:h-9" />
          <span className="hidden border-l border-white/20 pl-3 text-sm font-semibold text-[#B8C2DC] sm:inline">Learning Network</span>
        </Link>
        <nav aria-label="Learning Network" className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold">
          <Link href="/network#courses" className="hidden rounded-lg px-3 py-2 text-[#D6DCEC] hover:text-white md:inline-flex">
            Courses
          </Link>
          <Link href="/proving-ground" className="hidden rounded-lg px-3 py-2 text-[#D6DCEC] hover:text-white lg:inline-flex">
            Proving Ground
          </Link>
          <Link href="/network/join-the-network" className="hidden rounded-lg px-3 py-2 text-[#D6DCEC] hover:text-white md:inline-flex">
            For organizations
          </Link>
          <Link href={orgPath("forever-forward", "sign-in")} className="inline-flex min-h-10 items-center rounded-lg px-3 text-[#D6DCEC] hover:text-white">
            Sign in
          </Link>
          <Link
            href="/network#classes"
            className="inline-flex min-h-10 items-center rounded-lg bg-[#F2A93B] px-4 text-[#0F1E45] hover:bg-[#FFC85C]"
          >
            Find a class
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function NetworkFooter() {
  return (
    <footer className="bg-[#0A1533] ff-dark">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-[#9AA6C4] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>The Forever Forward Learning Network: every Forever Forward course, taught as a class. From Forever Forward, a 501(c)(3) nonprofit in Los Angeles.</p>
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
            <Link href="/how-we-built-this" className="hover:text-white">
              How we built this
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
