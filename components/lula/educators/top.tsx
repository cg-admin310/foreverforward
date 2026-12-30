import Link from "next/link";
import { cn } from "@/lib/utils";

/** The two halves of LULA Educators: the people, and what they post. */
export function EducatorTabs({ now, studio }: { now: "find" | "feed"; studio: boolean }) {
  const tab = (on: boolean) => cn("flex min-h-14 items-center rounded-xl px-6 text-xl font-extrabold", on ? "bg-[var(--gold)] text-[#0b1230]" : "bg-[var(--panel)] hover:bg-[var(--line)]");
  return (
    <nav aria-label="LULA Educators" className="flex flex-wrap gap-2">
      <Link href="/lula/educators" aria-current={now === "find" ? "page" : undefined} className={tab(now === "find")}>
        Find an educator
      </Link>
      <Link href="/lula/educators/feed" aria-current={now === "feed" ? "page" : undefined} className={tab(now === "feed")}>
        The feed
      </Link>
      {studio && (
        <Link href="/lula/studio" className={cn(tab(false), "sm:ml-auto")}>
          Your studio
        </Link>
      )}
    </nav>
  );
}
