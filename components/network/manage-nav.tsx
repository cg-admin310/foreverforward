"use client";

// Manage navigation: four groups instead of a long row of tabs. The group
// you're in shows its pages as a second, smaller row.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { orgPath } from "@/lib/network/constants";
import { cn } from "@/lib/utils";

interface NavLink {
  href: string;
  label: string;
  exact?: boolean;
}
interface NavGroup {
  label: string;
  href: string;
  links: NavLink[];
}

export function ManageNav({ slug, isAdmin, xr = false }: { slug: string; isAdmin: boolean; xr?: boolean }) {
  const pathname = usePathname();
  const base = orgPath(slug, "manage");
  const groups: NavGroup[] = [
    { label: "Classes", href: `${base}/classes`, links: [] },
    {
      label: "Courses",
      href: `${base}/courses`,
      links: [
        { href: `${base}/courses`, label: "Courses" },
        { href: `${base}/lessons`, label: "Lesson library" },
      ],
    },
  ];
  const people: NavLink[] = [
    ...(isAdmin ? [{ href: `${base}/members`, label: "Members" }] : []),
    ...(xr ? [{ href: `${base}/headsets`, label: "Headsets" }] : []),
  ];
  if (people.length) groups.push({ label: people.length === 1 ? people[0].label : "People", href: people[0].href, links: people.length > 1 ? people : [] });
  if (isAdmin) {
    groups.push({
      label: "Organization",
      href: base,
      links: [
        { href: base, label: "Overview", exact: true },
        { href: `${base}/outcomes`, label: "Outcomes" },
        { href: `${base}/reports`, label: "Flagged posts" },
        { href: `${base}/sponsors`, label: "Sponsors" },
        { href: `${base}/settings`, label: "Site & branding" },
        { href: `${base}/start`, label: "Start here" },
      ],
    });
  } else {
    groups.push({ label: "Overview", href: base, links: [] });
  }

  const isOn = (l: NavLink) => (l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));
  const groupOn = (g: NavGroup) =>
    g.links.length ? g.links.some(isOn) : g.href === base ? pathname === base : isOn({ href: g.href, label: g.label });
  const current = groups.find(groupOn);

  return (
    <div className="mb-8">
      <nav aria-label="Manage" className="flex gap-1 overflow-x-auto border-b border-[#D5DBEA] [scrollbar-width:thin]">
        {groups.map((g) => {
          const active = g === current;
          return (
            <Link
              key={g.label}
              href={g.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
                active ? "border-[#0F1E45] text-[#0F1E45]" : "border-transparent text-[var(--ff-subtle)] hover:text-[#0F1E45]"
              )}
            >
              {g.label}
            </Link>
          );
        })}
      </nav>
      {current && current.links.length > 1 && (
        <nav aria-label={current.label} className="mt-3 flex flex-wrap gap-1.5">
          {current.links.map((l) => {
            const active = isOn(l);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors",
                  active ? "bg-[#0F1E45] text-white" : "bg-[#EBEFF8] text-[#33405F] hover:bg-[#DDE3F0]"
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
