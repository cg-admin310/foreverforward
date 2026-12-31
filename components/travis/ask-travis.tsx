"use client";

// "Ask Travis" in the corner of the public pages. The chat loads only when
// it's opened, stays open as people move around the main site, and is
// gone when they close or reload the page. Nothing is saved.

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";

const TravisChat = dynamic(() => import("./chat").then((m) => m.TravisChat), { ssr: false });

const ASK = ["What events are coming up?", "What's here for my kid?", "How do I bring a program to my school?", "I need a better job. Where do I start?"];
/** Any page can open the chat: <AskTravisButton />. */
const OPEN = "ff:ask-travis";

export function AskTravis() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  const show = () => {
    setStarted(true);
    setOpen(true);
    requestAnimationFrame(() => panel.current?.focus());
  };
  const hide = () => {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  };

  useEffect(() => {
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  return (
    <div className="print:hidden">
      {!open && (
        <button
          ref={opener}
          type="button"
          onClick={show}
          className="fixed bottom-4 right-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full border border-[#0F1E45]/15 bg-[#F2A93B] px-5 font-semibold text-[#0F1E45] shadow-[0_8px_24px_rgba(7,15,38,0.3)] hover:bg-[#FFC85C] sm:bottom-6 sm:right-6"
        >
          <MessageCircle className="h-5 w-5" aria-hidden />
          Ask Travis
        </button>
      )}
      {started && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Ask Travis"
          tabIndex={-1}
          hidden={!open}
          onKeyDown={(e) => {
            if (e.key === "Escape") hide();
          }}
          onClick={(e) => {
            // Follow links without a reload, so the chat is still here on the next page.
            const href = (e.target as HTMLElement).closest("a")?.getAttribute("href");
            if (!href || e.metaKey || e.ctrlKey || e.shiftKey) return;
            if (href.startsWith("/")) {
              e.preventDefault();
              router.push(href);
            }
            // On a phone the chat covers the page, so step aside.
            if (window.innerWidth < 640) setOpen(false);
          }}
          className={`fixed inset-x-0 bottom-0 z-[60] h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-[#CBD2E3] bg-[#F5F7FC] text-[#0F1E45] shadow-[0_16px_60px_rgba(7,15,38,0.4)] outline-none ff-light sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(38rem,calc(100dvh-7rem))] sm:w-[24rem] sm:rounded-2xl ${open ? "flex" : "hidden"}`}
        >
          <div className="flex items-center justify-between gap-3 bg-[#0F1E45] py-2 pl-4 pr-2 ff-dark">
            <p className="font-bold text-[#F5F7FC]">
              Travis <span className="font-normal text-[#B8C2DC]">AI helper</span>
            </p>
            <button type="button" onClick={hide} aria-label="Close Travis" className="grid h-11 w-11 place-items-center rounded-lg text-[#F5F7FC] hover:bg-[#1B2D5C]">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <TravisChat
              endpoint="/api/travis/public"
              body={{ page: /^\/[\w\-/]{0,199}$/.test(path) ? path : undefined }}
              initial={[]}
              sendHistory
              maxLength={600}
              suggestions={ASK}
              intro={<p>Hi, I&apos;m Travis. Ask me about our programs, classes and events, or how to get something done here.</p>}
              placeholder="Ask a question"
            />
          </div>
          <p className="border-t border-[#CBD2E3] px-4 py-2 text-xs leading-relaxed text-[#4A5677]">
            Travis is AI and can be wrong. Don&apos;t type anything private. We don&apos;t save this chat. <Link href="/contact" className="font-semibold underline underline-offset-2">Talk to a person</Link>
          </p>
        </div>
      )}
    </div>
  );
}

/** Opens the chat from inside a page. */
export function AskTravisButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN))}>
      {children}
    </button>
  );
}
