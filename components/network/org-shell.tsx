"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings2, SlidersHorizontal } from "lucide-react";
import { signOutAndForget } from "@/lib/network/sign-out";
import { orgPath } from "@/lib/network/constants";
import { cn } from "@/lib/utils";
import { siteUrl } from "@/lib/site";
import { Avatar, OrgMark, networkTokens } from "@/components/network/ui";

export function OrgShell({
  org,
  memberName,
  canTeach,
  children,
}: {
  org: { slug: string; name: string; logo_url: string | null };
  memberName: string;
  canTeach: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    // Closes on a click or tap outside, or when keyboard focus leaves the menu.
    const close = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  const signOut = async () => {
    await signOutAndForget();
    window.location.assign(orgPath(org.slug));
  };

  const links: { href: string; label: string; also?: string }[] = [
    { href: orgPath(org.slug, "home"), label: "Home" },
    { href: orgPath(org.slug, "discussions"), label: "Discussions" },
    { href: orgPath(org.slug, "calendar"), label: "Calendar" },
    { href: orgPath(org.slug, "courses"), label: "Courses", also: orgPath(org.slug, "learn") },
    ...(org.slug === "forever-forward" ? [{ href: orgPath(org.slug, "travis"), label: "My plan" }] : []),
  ];
  const isActive = (l: { href: string; also?: string }) =>
    pathname === l.href || pathname.startsWith(l.href + "/") || (!!l.also && pathname.startsWith(l.also));
  const managing = pathname.startsWith(orgPath(org.slug, "manage"));

  const navLink = (l: (typeof links)[number]) => (
    <Link
      key={l.href}
      href={l.href}
      aria-current={isActive(l) ? "page" : undefined}
      className={cn(
        "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
        isActive(l)
          ? "bg-[var(--org-on-primary)]/15 text-[var(--org-on-primary)]"
          : "text-[var(--org-on-primary)] hover:bg-[var(--org-on-primary)]/10"
      )}
    >
      {l.label}
    </Link>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--ff-surface)] ff-light" style={networkTokens}>
      {/* Keeps scroll-to-content and anchor jumps clear of the sticky header. */}
      <style>{"html{scroll-padding-top:7.5rem}"}</style>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header
        className="sticky top-0 z-40 bg-[var(--org-primary)] text-[var(--org-on-primary)]"
        style={{ "--ff-ring": "var(--org-on-primary)" } as React.CSSProperties}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href={orgPath(org.slug, "home")} className="flex min-w-0 items-center gap-2.5">
            <OrgMark org={org} size={34} />
            <span className="truncate text-[15px] font-semibold">{org.name}</span>
          </Link>

          <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
            {links.map(navLink)}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {canTeach && (
              <Link
                href={orgPath(org.slug, "manage/classes")}
                aria-current={managing ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                  managing
                    ? "border-transparent bg-[var(--org-accent)] text-[var(--org-on-accent)]"
                    : "border-[var(--org-on-primary)]/25 text-[var(--org-on-primary)] hover:bg-[var(--org-on-primary)]/10"
                )}
              >
                <Settings2 className="h-4 w-4" aria-hidden />
                Manage
              </Link>
            )}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-[var(--org-on-primary)]/10 focus-visible:outline-2 focus-visible:outline-[var(--org-on-primary)]"
              >
                <span className="rounded-full ring-2 ring-[var(--org-on-primary)]/30">
                  <Avatar name={memberName} size={32} />
                </span>
                <ChevronDown className="h-4 w-4 opacity-70" aria-hidden />
                <span className="sr-only">Account menu</span>
              </button>
              {menuOpen && (
                <div
                  id="account-menu"
                  style={{ "--ff-ring": "var(--ff-ink)" } as React.CSSProperties}
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-[var(--ff-line)] bg-white ff-light py-1.5 text-[var(--ff-ink)] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)]"
                >
                  <p className="truncate px-4 pb-2 pt-1.5 text-sm font-semibold">{memberName}</p>
                  <Link
                    href={orgPath(org.slug, "profile")}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-[#F0F3FA]"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-[var(--ff-subtle)]" aria-hidden />
                    My settings
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm hover:bg-[#F0F3FA]"
                  >
                    <LogOut className="h-4 w-4 text-[var(--ff-subtle)]" aria-hidden />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <nav
          aria-label="Main"
          className="flex items-center gap-1 overflow-x-auto px-3 pb-2 md:hidden [scrollbar-width:none]"
        >
          {links.map(navLink)}
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 outline-none sm:px-6">
        {children}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-10 pt-4 text-sm text-[var(--ff-subtle)] sm:px-6">
        <span>{org.name} is part of the Forever Forward Learning Network.</span>
        <span className="flex gap-5">
          <a href={siteUrl("/privacy")} className="underline-offset-2 hover:underline">
            Privacy
          </a>
          <a href={siteUrl("/terms")} className="underline-offset-2 hover:underline">
            Terms
          </a>
          <a href={siteUrl("/accessibility")} className="underline-offset-2 hover:underline">
            Accessibility
          </a>
        </span>
      </footer>
    </div>
  );
}
