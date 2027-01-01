"use client";

// The window a visitor's chat sits in: a sheet on a phone, a card in the corner
// on a computer. Travis and Sprig share it.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function ChatWindow({ name, title, open, onHide, headClass, closeClass, children }: {
  name: string;
  /** What the bar across the top says. */
  title: React.ReactNode;
  open: boolean;
  /** `toOpener`: they closed it, so send the keyboard back to the button. */
  onHide: (toOpener: boolean) => void;
  headClass: string;
  closeClass: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={`Ask ${name}`}
      tabIndex={-1}
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === "Escape") onHide(true);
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
        if (window.innerWidth < 640) onHide(false);
      }}
      className={cn("fixed inset-x-0 bottom-0 z-[60] h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-[#CBD2E3] bg-[#F5F7FC] text-[#0F1E45] shadow-[0_16px_60px_rgba(7,15,38,0.4)] outline-none ff-light sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(38rem,calc(100dvh-7rem))] sm:w-[24rem] sm:rounded-2xl", open ? "flex" : "hidden")}
    >
      <div className={cn("flex items-center justify-between gap-3 py-2 pl-4 pr-2", headClass)}>
        {title}
        <button type="button" onClick={() => onHide(true)} aria-label={`Close ${name}`} className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-lg", closeClass)}>
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
      <p className="border-t border-[#CBD2E3] px-4 py-2 text-xs leading-relaxed text-[#4A5677]">
        {name} is AI and can be wrong. Don&apos;t type anything private. We don&apos;t save this chat. <Link href="/contact" className="font-semibold underline underline-offset-2">Talk to a person</Link>
      </p>
    </div>
  );
}
