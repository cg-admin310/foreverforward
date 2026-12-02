// The 404 page, for any address the site doesn't have and every notFound().
// The painted neighborhood at night sits under it: you're still on the block.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

const NEXT_STOPS = [
  { href: "/programs", title: "Programs", text: "Free tech training, future tech and youth programs" },
  { href: "/network", title: "Free online courses", text: "The Learning Network, at your own pace" },
  { href: "/events", title: "Events", text: "Making Moments: free nights out for families" },
  { href: "/contact", title: "Contact us", text: "Tell us what you were looking for" },
];

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0F1E45] ff-dark text-white">
      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 py-5 sm:px-6">
        <Link href="/" aria-label="Forever Forward home" className="inline-flex">
          <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={171} height={40} className="h-9 w-auto" />
        </Link>
      </header>

      <main id="main" className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-10 pt-8 sm:px-6 sm:pt-14">
        <p className="text-[15px] font-semibold text-[#FFC85C]">Page not found</p>
        <h1 className="mt-3 max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl">
          This street doesn&apos;t go through.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#D6DCEC]">
          We couldn&apos;t find that page. It may have moved, or the link may have a typo. Here&apos;s where people usually head
          next.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]"
        >
          Back to the home page
        </Link>

        <ul className="mt-12 grid max-w-4xl gap-3 sm:grid-cols-2">
          {NEXT_STOPS.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="group flex h-full items-start justify-between gap-4 rounded-xl border border-white/15 bg-[#0F1E45]/70 p-4 backdrop-blur-sm hover:border-[#F2A93B]/70"
              >
                <span>
                  <span className="block font-semibold text-white">{s.title}</span>
                  <span className="mt-0.5 block text-sm text-[#B8C2DC]">{s.text}</span>
                </span>
                <ArrowUpRight className="mt-0.5 h-5 w-5 shrink-0 text-[#F2A93B] opacity-70 group-hover:opacity-100" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </main>

      {/* The block at night, fading up into the page. */}
      <div aria-hidden className="relative -mt-24 h-[38vh] min-h-56 w-full sm:-mt-40 sm:h-[46vh]">
        <picture>
          <source srcSet="/images/block/v1/plate-night-1600.avif" type="image/avif" />
          <img
            src="/images/block/v1/plate-night-1600.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-bottom"
            decoding="async"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F1E45] via-[#0F1E45]/30 to-transparent" />
      </div>
    </div>
  );
}
