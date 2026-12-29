"use client";

// The public list of open classes across the Learning Network, with a subject
// filter. Used on /network and on the Enroll page. When nothing is open for a
// subject, it offers the waitlist instead of an empty box.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import type { OpenClass } from "@/lib/network/open-classes";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";
import { COMING_COURSES, NETWORK_COURSES, isTeenClass } from "@/lib/data/learning-network";
import { cn } from "@/lib/utils";

const ALL = "all";

/** "Starts Jan 10" / "Running now, through Mar 2" / "Dates coming soon". */
function classWhen(c: Pick<OpenClass, "startsOn" | "endsOn" | "running">): string {
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (c.running) return c.endsOn ? `Running now, through ${fmt(c.endsOn)}` : "Running now";
  if (c.startsOn) return `Starts ${fmt(c.startsOn)}`;
  return "Dates coming soon";
}

export function OpenClassesList({
  classes,
  waitlistHref = "/network#join",
  tone = "light",
}: {
  classes: OpenClass[];
  waitlistHref?: string;
  tone?: "light" | "dark";
}) {
  const [subject, setSubject] = useState<string>(ALL);
  const dark = tone === "dark";

  const subjects = useMemo(
    () => [
      { id: ALL, label: "All subjects" },
      ...NETWORK_COURSES.filter((c) => !isTeenClass(c.slug)).map((c) => ({ id: c.slug, label: c.name.replace(/^The /, "") })),
      ...COMING_COURSES.map((c) => ({ id: c.name, label: c.name, coming: true })),
    ],
    []
  );
  const shown = subject === ALL ? classes : classes.filter((c) => c.courseSlug === subject);
  const comingPick = COMING_COURSES.find((c) => c.name === subject);

  return (
    <div>
      <div role="group" aria-label="Filter classes by subject" className="flex flex-wrap gap-2">
        {subjects.map((s) => {
          const on = subject === s.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSubject(s.id)}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
                on
                  ? "border-[#F2A93B] bg-[#F2A93B] text-[#0F1E45]"
                  : dark
                    ? "border-white/20 text-white/80 hover:border-[#F2A93B]/60 hover:text-white"
                    : "border-[#C2CADD] bg-white ff-light text-[#33405F] hover:border-[#0F1E45]"
              )}
            >
              {s.label}
              {"coming" in s && s.coming && (
                <span className={cn("text-[10px] font-bold uppercase tracking-wider", on ? "text-[#0F1E45]/70" : "opacity-60")}>
                  Soon
                </span>
              )}
            </button>
          );
        })}
      </div>

      {shown.length > 0 ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {shown.map((c) => (
            <li
              key={c.id}
              className={cn(
                "flex flex-col rounded-2xl border p-5 sm:p-6",
                dark ? "border-white/10 bg-white/[0.04]" : "border-[#D5DBEA] bg-white ff-light"
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
                    c.running ? "bg-[#E8EEFB] ff-light text-[#1F3A7A]" : "bg-[#FEF4E2] ff-light text-[#8A5A0F]"
                  )}
                >
                  {c.running ? "Running now" : "Open to join"}
                </span>
                {c.audience && (
                  <span className={cn("text-sm", dark ? "text-white/60" : "text-[var(--ff-muted)]")}>{c.audience}</span>
                )}
              </div>
              <h3 className={cn("mt-3 text-xl font-bold leading-snug", dark ? "text-white" : "text-[#0F1E45]")}>
                {c.courseTitle}
              </h3>
              <p className={cn("mt-1 text-[15px]", dark ? "text-white/70" : "text-[#33405F]")}>{c.name}</p>
              <dl className={cn("mt-4 space-y-1.5 text-sm", dark ? "text-white/70" : "text-[#33405F]")}>
                <div className="flex gap-2">
                  <dt className="sr-only">Taught by</dt>
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <dd>
                    {c.isHost ? "Taught by Forever Forward" : `Taught at ${c.orgName}, a Learning Network partner`}
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="sr-only">When</dt>
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <dd>
                    {classWhen(c)}
                    {c.scheduleNote ? ` · ${c.scheduleNote}` : ""}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5">
                <Link
                  href={c.joinHref}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#0F1E45] ff-dark px-4 text-sm font-semibold text-white hover:bg-[#1B2D5C]"
                >
                  {SELF_SIGNUP_OPEN ? "Join this class" : "Ask to join"}
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                  <span className="sr-only">: {c.courseTitle}, {c.name}</span>
                </Link>
                <Link
                  href={`/network/courses/${c.courseSlug}`}
                  className={cn(
                    "text-sm font-semibold underline decoration-[#F2A93B] decoration-2 underline-offset-4",
                    dark ? "text-white" : "text-[#0F1E45]"
                  )}
                >
                  What&apos;s in the course
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div
          className={cn(
            "mt-6 rounded-2xl border border-dashed p-6 sm:p-8",
            dark ? "border-white/20 text-white/80" : "border-[#C2CADD] bg-white/60 ff-light text-[#33405F]"
          )}
        >
          <p className={cn("text-lg font-bold", dark ? "text-white" : "text-[#0F1E45]")}>
            {comingPick
              ? `${comingPick.name} is in the works.`
              : subject === ALL
                ? "No classes are open to join right now."
                : "No open classes for this one right now."}
          </p>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed">
            {comingPick
              ? `${comingPick.detail} Tell us you're interested and you'll be first to hear when the first class opens.`
              : "New classes open when a cohort is funded and an instructor is set. Join the list and we'll tell you when one opens near you."}
          </p>
          <Link
            href={waitlistHref}
            className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#F2A93B] px-4 text-sm font-bold text-[#0F1E45] hover:bg-[#FFC85C]"
          >
            Tell me when a class opens
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}
