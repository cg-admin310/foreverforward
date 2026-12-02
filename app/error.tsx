"use client";

// Shown when a page fails to render. Plain about what happened and what to do.

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FC] ff-light text-[#0F1E45]">
      <header className="mx-auto w-full max-w-6xl px-5 py-5 sm:px-6">
        <Link href="/" aria-label="Forever Forward home" className="inline-flex">
          <Image src="/images/brand/ff-logo-horizontal-light-bg.svg" alt="Forever Forward" width={171} height={40} className="h-9 w-auto" />
        </Link>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-24 sm:px-6">
        <p className="text-[15px] font-semibold text-[#8A5300]">Something went wrong</p>
        <h1 className="mt-3 max-w-2xl text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
          This page didn&apos;t load.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#33405F]">
          Something broke on our end, not yours. Try again. If it keeps happening, tell us which page you were on and we&apos;ll
          fix it.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-12 items-center rounded-xl bg-[#0F1E45] ff-dark px-6 text-lg font-bold text-white hover:bg-[#1B2D5C]"
          >
            Try again
          </button>
          <Link
            href="/contact"
            className="inline-flex min-h-12 items-center rounded-xl border border-[#0F1E45]/30 px-6 text-lg font-semibold hover:bg-[#0F1E45]/5"
          >
            Tell us about it
          </Link>
          <Link href="/" className="inline-flex min-h-12 items-center px-3 text-lg font-semibold underline underline-offset-4">
            Home page
          </Link>
        </div>
        {error.digest && <p className="mt-8 text-sm text-[#4A5677]">Reference: {error.digest}</p>}
        {process.env.NODE_ENV === "development" && (
          <pre className="mt-6 max-w-3xl overflow-x-auto rounded-lg bg-[#0F1E45] ff-dark p-4 text-sm text-[#FFC85C]">{error.message}</pre>
        )}
      </main>
    </div>
  );
}
