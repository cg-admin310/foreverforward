"use client";

// A short note about cookies, shown until someone closes it. There is nothing
// to accept or refuse: the site only sets cookies it needs, and a map or video
// from another company loads only when a visitor taps it (see OutsideFrame). If
// that ever changes, this has to become a real choice, asked before anything loads.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const KEY = "ff:cookie-note";
const CHANGED = "ff:cookie-note-changed";
let closed = false;

function seen() {
  if (closed) return true;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function watch(tell: () => void) {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
}

function close() {
  closed = true;
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage is off, so it stays closed for this visit only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** `only`: the pages it may show on, when a whole section shares one layout. */
export function CookieNotice({ only }: { only?: string[] }) {
  const path = usePathname();
  const hidden = useSyncExternalStore(watch, seen, () => true);
  if (hidden || (only && !only.includes(path))) return null;
  return (
    <section
      aria-label="Cookies"
      className="fixed inset-x-3 bottom-20 z-30 rounded-2xl border border-[#CBD2E3] bg-white p-4 text-[#0F1E45] shadow-[0_12px_40px_rgba(7,15,38,0.28)] ff-light print:hidden sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[24rem]"
    >
      <p className="text-[15px] leading-relaxed">
        We only use cookies this site needs to work. No ad trackers, and we don&apos;t follow you to other sites.
      </p>
      <div className="mt-3 flex items-center gap-5">
        <button type="button" onClick={close} className="min-h-11 rounded-xl bg-[#0F1E45] px-5 font-semibold text-white hover:bg-[#2B4C9B]">
          Got it
        </button>
        <Link href="/privacy#cookies" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
          What we use
        </Link>
      </div>
    </section>
  );
}
