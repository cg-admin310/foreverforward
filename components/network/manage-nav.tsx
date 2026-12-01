"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { orgPath } from "@/lib/network/constants";
import { cn } from "@/lib/utils";

export function ManageNav({ slug, isAdmin }: { slug: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const base = orgPath(slug, "manage");
  const links = [
    { href: base, label: "Overview", exact: true },
    ...(isAdmin ? [{ href: `${base}/members`, label: "Members" }] : []),
    { href: `${base}/courses`, label: "Courses" },
    { href: `${base}/lessons`, label: "Lesson library" },
    ...(isAdmin
      ? [
          { href: `${base}/outcomes`, label: "Outcomes" },
          { href: `${base}/reports`, label: "Reports" },
          { href: `${base}/sponsors`, label: "Sponsors" },
          { href: `${base}/settings`, label: "Site & branding" },
        ]
      : []),
  ];
  return (
    <nav aria-label="Manage" className="mb-8 flex gap-1 overflow-x-auto border-b border-[#D5DBEA] [scrollbar-width:none]">
      {links.map((l) => {
        const active = "exact" in l && l.exact ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
              active ? "border-[#0F1E45] text-[#0F1E45]" : "border-transparent text-[var(--ff-subtle)] hover:text-[#0F1E45]"
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
