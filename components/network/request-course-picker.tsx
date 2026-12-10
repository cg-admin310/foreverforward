"use client";

// Course checkboxes for a partner's request: the courses open now, then the
// catalog in the works, grouped by how each is taught. Used on the public
// "Ask to join" form and on a partner's Manage → Courses page.

import { REQUEST_COURSES, type RequestCourseStatus } from "@/lib/network/org-requests";

const GROUPS: { status: RequestCourseStatus; title: string; hint: string }[] = [
  { status: "open", title: "Open now", hint: "" },
  { status: "led", title: "In the works: taught as a class", hint: "Your instructor, or ours, leads these." },
  { status: "self", title: "In the works: self-paced", hint: "You hand these to members. Your staff get helper notes." },
];

export function RequestCoursePicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (slug: string, on: boolean) => onChange(on ? [...value, slug] : value.filter((x) => x !== slug));
  const pickedLater = value.filter((s) => REQUEST_COURSES.find((c) => c.slug === s)?.status !== "open").length;

  const list = (status: RequestCourseStatus) => (
    <div className="mt-2 grid gap-2">
      {REQUEST_COURSES.filter((c) => c.status === status).map((c) => (
        <label key={c.slug} className="flex cursor-pointer items-start gap-3 text-[15px]">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0"
            checked={value.includes(c.slug)}
            onChange={(e) => toggle(c.slug, e.target.checked)}
          />
          <span>
            <span className="font-semibold">{c.title}</span> <span className="text-[var(--ff-muted)]">{c.who}</span>
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      {list("open")}
      <details className="rounded-lg border border-[#D5DBEA] p-3" open={pickedLater > 0 || undefined}>
        <summary className="cursor-pointer text-[15px] font-semibold">
          Courses in the works{pickedLater > 0 ? ` (${pickedLater} picked)` : ""}
        </summary>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          Not open yet. Tell us which ones your people need, and partners who ask get them first.
        </p>
        {GROUPS.filter((g) => g.status !== "open").map((g) => (
          <div key={g.status} className="mt-4">
            <p className="text-sm font-semibold">{g.title}</p>
            <p className="text-xs text-[var(--ff-muted)]">{g.hint}</p>
            {list(g.status)}
          </div>
        ))}
      </details>
    </div>
  );
}
