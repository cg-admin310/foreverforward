"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  ["/lula/studio", "Today"],
  ["/lula/studio/students", "Students"],
  ["/lula/studio/lessons", "Lessons"],
  ["/lula/studio/hours", "Hours"],
  ["/lula/studio/post", "Post"],
  ["/lula/studio/me", "My page"],
] as const;

export function StudioTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Studio" className="mb-10 flex flex-wrap gap-2 print:hidden">
      {TABS.map(([href, name]) => {
        const on = href === "/lula/studio" ? path === href : path.startsWith(href) || (name === "Lessons" && path.startsWith("/lula/studio/course"));
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-xl px-4 font-bold", on ? "bg-white text-[var(--ink)]" : "bg-[var(--panel)] hover:brightness-110")}>
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
