import { cn } from "@/lib/utils";
import { SCHOOLS, type School } from "@/lib/lula/school";

/** For visitors with no account: which school to show. Plain links, because the route remembers the choice. */
export function SchoolTabs({ now, to }: { now: School; to: "courses" | "educators" }) {
  // Teens switch between the teen schools. Littles have their own side.
  const list = SCHOOLS.filter((s) => s.id !== "elementary");
  return (
    <nav aria-label="School" className="mt-6 flex flex-wrap gap-2">
      {list.map((s) => (
        <a key={s.id} href={`/lula/go/${s.id}?to=${to}`} aria-current={s.id === now ? "true" : undefined} className={cn("flex min-h-11 items-center rounded-xl border-2 px-4 font-bold", s.id === now ? "border-[var(--gold)] bg-[var(--gold)] text-[var(--ink)]" : "border-[var(--line)] hover:bg-[var(--panel)]")}>
          {s.name}
        </a>
      ))}
    </nav>
  );
}
