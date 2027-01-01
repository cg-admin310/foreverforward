"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Tab = { href: string; name: string; exact?: boolean };
/** The pages inside one staff area, side by side, so nobody has to go back to a hub to move between them. */
const SETS: { under: string; label: string; tabs: Tab[] }[] = [
  {
    under: "/learning-network/lula",
    label: "LULA",
    tabs: [
      { href: "/learning-network/lula", name: "Review desk", exact: true },
      { href: "/learning-network/lula/tutoring", name: "Tutoring and pay" },
      { href: "/learning-network/lula/rewards", name: "Rewards and book reports" },
    ],
  },
  {
    under: "/learning-network",
    label: "Learning Network",
    tabs: [
      { href: "/learning-network", name: "Partner sites", exact: true },
      { href: "/learning-network/requests", name: "Requests to join" },
      { href: "/learning-network/outcomes", name: "Outcomes" },
      { href: "/learning-network/feedback", name: "Step feedback" },
      { href: "/learning-network/versions", name: "Lesson versions" },
      { href: "/learning-network/scenes", name: "Scene gallery" },
      { href: "/learning-network/errors", name: "Error log" },
    ],
  },
  {
    under: "/program-management",
    label: "Programs",
    tabs: [
      { href: "/program-management", name: "Overview", exact: true },
      { href: "/program-management/participants", name: "Participants" },
      { href: "/program-management/cohorts", name: "Cohorts" },
    ],
  },
];

export function AreaTabs() {
  const path = usePathname();
  const set = SETS.find((s) => path === s.under || path.startsWith(`${s.under}/`));
  if (!set) return null;
  return (
    <nav aria-label={set.label} className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-[#CBD2E3] px-4 lg:-mx-6 lg:px-6 print:hidden">
      {set.tabs.map((t) => {
        const on = t.exact ? path === t.href : path === t.href || path.startsWith(`${t.href}/`);
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors", on ? "border-[#F2A93B] text-[#0F1E45]" : "border-transparent text-[var(--ff-muted)] hover:text-[#0F1E45]")}>
            {t.name}
          </Link>
        );
      })}
    </nav>
  );
}
