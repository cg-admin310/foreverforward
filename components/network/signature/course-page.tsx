"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpenText, Box, CalendarDays, Clock, Route, Target, Users } from "lucide-react";
import { enroll, joinClassByCode, type OfferingDetail } from "@/lib/actions/network/learning";
import type { LearnerRecord } from "@/lib/actions/network/progress";
import { MyProgress } from "@/components/network/progress/my-progress";
import { isTeenClass } from "@/lib/data/learning-network";
import { isLulaOrg } from "@/lib/lula/school";
import { orgPath } from "@/lib/network/constants";
import { hoursText, type OpenClass } from "@/lib/network/learning-rules";
import { attempt } from "@/lib/network/report-error";
import { PALETTES } from "@/components/network/scenes/theme";
import { formatDay } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const HeroGlobe = dynamic(() => import("./hero-globe"), { ssr: false });

/** The page a member sees before starting a Forever Forward signature course. */
export function SignatureCoursePage({
  course,
  slug,
  orgId,
  orgName,
  madeBy,
  progress = null,
}: {
  course: OfferingDetail;
  slug: string;
  orgId: string;
  orgName: string;
  madeBy: string | null;
  /** What the member has done so far, once they have started. */
  progress?: LearnerRecord | null;
}) {
  const stage = course.stageTheme ?? "ember";
  const p = PALETTES[stage];
  const e = course.enrollment;
  const started = e && e.access === "active";
  const cssVars = {
    "--stage-bg": p.bg,
    "--stage-panel": p.panel,
    "--stage-raised": p.raised,
    "--stage-line": p.line,
    "--stage-text": p.text,
    "--stage-muted": p.muted,
    "--stage-signal": p.signal,
  } as React.CSSProperties;

  const leaveWith = [
    course.planTitle && {
      icon: BookOpenText,
      title: course.planTitle,
      body: "Your answers along the way add up to a plan that's yours. Only you can read it.",
    },
    {
      icon: Box,
      title: "Hands-on labs",
      body:
        stage === "orbit"
          ? "Take a laptop apart, connect a ship from space, train an AI, program a robot. Each lab asks you to guess first, then shows you, and gives you a card to show someone when you're done."
          : "Fix a business's outage, run a data center through a power cut, unfreeze a work call without paying for a faster plan. Each lab asks you to guess first, then shows you.",
    },
    stage === "orbit" && {
      icon: Target,
      title: "A machine you build",
      body: "Every chapter adds a part. Clear a chapter's timed challenge and its part lights up. Finish the course and it launches.",
    },
    !madeBy && {
      icon: Users,
      title: "On your own or with an instructor",
      body: "Go at your own pace, or take it with a Forever Forward instructor and a class: the same course, with more time together and a visit to a real data center.",
    },
    course.nextStepLabel && {
      icon: Route,
      title: "A next step",
      body: `When you finish, there's a real next step waiting: ${course.nextStepLabel.toLowerCase()}.`,
    },
  ].filter(Boolean) as { icon: React.ElementType; title: string; body: string }[];

  return (
    <div style={cssVars} className="relative left-1/2 -mb-8 -mt-8 w-screen -translate-x-1/2 bg-[var(--stage-bg)] pb-20 text-[var(--stage-text)]">
      <section className="relative overflow-hidden border-b border-[var(--stage-line)]">
        {stage === "ember" && course.coverImageUrl && (
          <div className="relative h-64 sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[58%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={course.coverImageUrl} alt="" className="h-full w-full object-cover object-[45%_30%]" />
            <div
              className="absolute inset-0 bg-[linear-gradient(0deg,var(--stage-bg)_2%,transparent_55%)] lg:bg-[linear-gradient(90deg,var(--stage-bg)_4%,color-mix(in_srgb,var(--stage-bg)_40%,transparent)_30%,transparent_60%)]"
              aria-hidden
            />
          </div>
        )}
        {stage === "orbit" && (
          <div className="absolute inset-y-0 right-[-10%] hidden w-[62%] lg:block" aria-hidden>
            <HeroGlobe signal={p.signal} gold="#F2A93B" palette={p} />
          </div>
        )}
        <Link
          href={orgPath(slug, "courses")}
          className="absolute left-4 top-6 z-10 inline-flex items-center gap-1.5 rounded-md bg-[var(--stage-bg)]/70 px-2 py-1 text-sm text-[var(--stage-muted)] hover:text-[var(--stage-text)] sm:left-6 lg:left-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Courses
        </Link>
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:pb-24">
          <div className={stage === "ember" && course.coverImageUrl ? "max-w-2xl lg:mt-24 lg:max-w-[46%]" : "mt-16 max-w-2xl lg:mt-24"}>
            <p className="text-sm text-[var(--stage-muted)]">
              {madeBy ? `A ${madeBy} course, offered by ${orgName}` : `A ${orgName} course`}
            </p>
            <h1 className="mt-3 font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-[1] tracking-tight sm:text-7xl">
              {course.title}
            </h1>
            {course.tagline && (
              <p className="mt-5 text-2xl font-semibold leading-snug text-[var(--stage-signal)] sm:text-3xl">{course.tagline}</p>
            )}
            {course.summary && <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--stage-text)]/85">{course.summary}</p>}
            <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-[var(--stage-muted)]">
              {course.audience && (
                <span className="inline-flex items-center gap-2">
                  <Users className="h-4 w-4" aria-hidden />
                  For {course.audience.toLowerCase()}
                </span>
              )}
              <span>
                {course.chapters.length} chapters, {course.lessonCount} lessons
              </span>
              <span>{course.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}</span>
              {course.selfPacedMinutes ? (
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4" aria-hidden />
                  {hoursText(course.selfPacedMinutes)} of learning
                </span>
              ) : null}
              {course.objectiveCount > 0 && (
                <span className="inline-flex items-center gap-2">
                  <Target className="h-4 w-4" aria-hidden />
                  <span>{course.objectiveCount} things you&apos;ll be able to do</span>
                </span>
              )}
              <span className="font-semibold text-[var(--stage-text)]">Free</span>
            </p>
            {course.scheduleNote && <p className="mt-3 max-w-xl text-[15px] text-[var(--stage-text)]/85">{course.scheduleNote}</p>}
            {course.syllabusSlug && (
              <p className="mt-3 text-[15px]">
                <Link
                  href={`/network/courses/${course.syllabusSlug}`}
                  className="font-semibold text-[var(--stage-signal)] underline-offset-4 hover:underline"
                >
                  Read the full syllabus
                </Link>
              </p>
            )}
            <div className="mt-9 max-w-sm">
              {started ? (
                <Link
                  href={orgPath(slug, `learn/${e!.id}`)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--stage-signal)] px-5 py-3.5 text-base font-semibold text-[var(--stage-bg)]"
                >
                  {e!.status === "completed" ? "Review the course" : e!.percent > 0 ? `Continue (${e!.percent}%)` : "Start the course"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <ClassOptions
                  tone="stage"
                  orgId={orgId}
                  slug={slug}
                  offeringId={course.offeringId}
                  classes={course.classes}
                  paid={false}
                  classOnly={isLulaOrg(slug) && isTeenClass(course.syllabusSlug ?? "")}
                />
              )}
              {started && !course.myClass && course.classes.length > 0 && (
                <div className="mt-5">
                  <ClassCodeField tone="stage" orgId={orgId} slug={slug} enrolled />
                </div>
              )}
              {course.myClass && (
                <p className="mt-4 text-[15px] text-[var(--stage-muted)]">
                  You&apos;re in <span className="font-semibold text-[var(--stage-text)]">{course.myClass.name}</span>.
                  {course.myClass.scheduleNote ? ` ${course.myClass.scheduleNote}` : ""}
                </p>
              )}
              {course.headsetJobs !== null && (
                <p className="mt-2 text-[15px] text-[var(--stage-muted)]">
                  Proving Ground:{" "}
                  <span className="font-semibold text-[var(--stage-text)]">
                    {course.headsetJobs} {course.headsetJobs === 1 ? "job" : "jobs"} confirmed by your instructor
                  </span>
                  {course.headsetJobs > 0 ? ". They count toward the labs they match." : "."}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {progress && e && (
        <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
          <MyProgress data={progress} tone="stage" learnHref={orgPath(slug, `learn/${e.id}`)} />
        </div>
      )}

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <h2 className="font-[family-name:var(--font-ff-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">The path</h2>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-line)] sm:grid-cols-2 lg:grid-cols-3">
          {course.chapters.map((c, i) => (
            <li key={c.title} className="bg-[var(--stage-panel)] p-6">
              <p
                className="font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-none text-transparent"
                style={{ WebkitTextStroke: "1px var(--stage-signal)" }}
                aria-hidden
              >
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 text-xl font-bold leading-snug">{c.title}</h3>
              {c.summary && <p className="mt-2 text-[15px] leading-relaxed text-[var(--stage-muted)]">{c.summary}</p>}
              {c.lessons.length > 0 && (
                <ul className="mt-4 space-y-1 text-sm text-[var(--stage-text)]/90">
                  {c.lessons.map((l) => (
                    <li key={l} className="flex gap-2">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[var(--stage-signal)]" aria-hidden />
                      {l}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <h2 className="font-[family-name:var(--font-ff-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">What you walk away with</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {leaveWith.map((item) => (
            <div key={item.title}>
              <item.icon className="h-6 w-6 text-[var(--stage-signal)]" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--stage-muted)]">{item.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-14 max-w-2xl border-t border-[var(--stage-line)] pt-6 text-[15px] text-[var(--stage-muted)]">
          Every lesson can be rewritten around how you learn: as a story, with diagrams, step by step, or through something you
          already know well, like sports, nursing or your trade.
        </p>
      </section>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Joining: a class, your own pace, or a class code. Used by this page and by
 * the standard course page (tone "light").
 * ------------------------------------------------------------------------ */

type Tone = "light" | "stage";

const TONE = {
  light: {
    primary: "bg-[var(--org-accent,#F2A93B)] text-[var(--org-on-accent,#0F1E45)]",
    quiet: "border border-[#C2CADD] bg-white ff-light text-[#0F1E45] hover:border-[#0F1E45]/50",
    card: "rounded-lg border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-4",
    muted: "text-[var(--ff-muted)]",
    field: "border-[#C2CADD] bg-white ff-light text-[#0F1E45] placeholder:text-[var(--ff-subtle)] focus:border-[#0F1E45]",
    bad: "border-[#EBC2BA] bg-[#FDF0ED] text-[#96291A]",
  },
  stage: {
    primary: "bg-[var(--stage-signal)] text-[var(--stage-bg)]",
    quiet: "border border-[var(--stage-line)] text-[var(--stage-text)] hover:bg-white/5",
    card: "rounded-xl border border-[var(--stage-line)] bg-[var(--stage-panel)] p-4",
    muted: "text-[var(--stage-muted)]",
    field:
      "border-[var(--stage-line)] bg-[var(--stage-panel)] text-[var(--stage-text)] placeholder:text-[var(--stage-muted)] focus:border-[var(--stage-signal)]",
    bad: "border-[#FF8A7A]/50 bg-[#FF8A7A]/10 text-[var(--stage-text)]",
  },
} as const;

const BUTTON = "inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60";

function classDates(c: OpenClass): string | null {
  if (!c.startsOn) return null;
  return c.endsOn ? `${formatDay(c.startsOn)} to ${formatDay(c.endsOn)}` : `Starts ${formatDay(c.startsOn)}`;
}

/** After signing up: into the course when it's open, else this page again (it says what's next). */
function useAfterJoin(slug: string) {
  const router = useRouter();
  return (res: { enrollmentId: string; access: "active" | "awaiting_payment" }) => {
    if (res.access === "active") router.push(orgPath(slug, `learn/${res.enrollmentId}`));
    else router.refresh();
  };
}

/**
 * For a member not signed up yet: the offering's open classes, each with
 * "Join this class", then "Start at your own pace", then a class code field.
 * With no classes, just the one button.
 */
export function ClassOptions({
  tone,
  orgId,
  slug,
  offeringId,
  classes,
  paid,
  classOnly = false,
}: {
  tone: Tone;
  orgId: string;
  slug: string;
  offeringId: string;
  classes: OpenClass[];
  paid: boolean;
  /** Taught only as a class: no starting at your own pace. */
  classOnly?: boolean;
}) {
  const t = TONE[tone];
  const after = useAfterJoin(slug);
  /** What's being sent: a class id, "self" for own pace. */
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const join = async (key: string, opts?: { cohortId?: string }) => {
    setBusy(key);
    setError(null);
    const res = await attempt(() => enroll(orgId, offeringId, opts));
    if (!res.success || !res.data) {
      setError(res.error ?? "We couldn't sign you up. Check your connection and try again.");
      setBusy(null);
      return;
    }
    after(res.data);
  };

  const selfLabel = classes.length ? "Start at your own pace" : paid ? "Sign me up" : "Start the course";

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className={cn("rounded-lg border px-3.5 py-2.5 text-sm", t.bad)}>
          {error}
        </p>
      )}
      {classes.length > 0 && (
        <div className="space-y-3">
          <p className="font-semibold">Join a class</p>
          <ul className="space-y-3">
            {classes.map((c) => {
              const dates = classDates(c);
              return (
                <li key={c.id} className={t.card}>
                  <p className="font-semibold">{c.name}</p>
                  {(dates || c.instructorFirstName) && (
                    <p className={cn("mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm", t.muted)}>
                      {dates && (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                          {dates}
                        </span>
                      )}
                      {c.instructorFirstName && <span>With {c.instructorFirstName}</span>}
                    </p>
                  )}
                  {c.scheduleNote && <p className={cn("mt-1 text-sm", t.muted)}>{c.scheduleNote}</p>}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => join(c.id, { cohortId: c.id })}
                    className={cn(BUTTON, "mt-3 py-2.5 text-[15px]", t.primary)}
                  >
                    {busy === c.id ? "Joining…" : "Join this class"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {classOnly && classes.length === 0 && <p className={cn("font-semibold", t.muted)}>Your teacher adds you when the next class opens.</p>}
      {!classOnly && <button
        type="button"
        disabled={busy !== null}
        onClick={() => join("self")}
        className={cn(BUTTON, classes.length ? t.quiet : t.primary)}
      >
        {busy === "self" ? "Signing you up…" : selfLabel}
        {busy !== "self" && !classes.length && <ArrowRight className="h-4 w-4" aria-hidden />}
      </button>}
      {classes.length > 0 && <ClassCodeField tone={tone} orgId={orgId} slug={slug} offeringId={offeringId} />}
    </div>
  );
}

/**
 * "Have a class code?" A member not signed up yet joins the class (for
 * `offeringId`); one already taking the course at their own pace
 * (`enrolled`) is moved into it, progress and all.
 */
export function ClassCodeField({
  tone,
  orgId,
  slug,
  offeringId,
  enrolled = false,
}: {
  tone: Tone;
  orgId: string;
  slug: string;
  offeringId?: string;
  enrolled?: boolean;
}) {
  const t = TONE[tone];
  const after = useAfterJoin(slug);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = code.trim();
    if (!value) return;
    setBusy(true);
    setError(null);
    const res = await attempt(() =>
      enrolled || !offeringId ? joinClassByCode(orgId, value) : enroll(orgId, offeringId, { joinCode: value })
    );
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "That didn't go through. Check your connection and try again.");
      return;
    }
    after(res.data);
  };

  return (
    <form method="post" onSubmit={submit} className="text-sm">
      <label htmlFor={`class-code-${tone}`} className={cn("block", t.muted)}>
        {enrolled ? "In a class? Enter its code to join it. Your progress comes with you." : "Have a class code?"}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id={`class-code-${tone}`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          placeholder="Class code"
          className={cn("min-w-0 flex-1 rounded-lg border px-3 py-2 text-[15px] focus:outline-none", t.field)}
        />
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className={cn("shrink-0 rounded-lg px-4 py-2 font-semibold disabled:opacity-50", t.quiet)}
        >
          {busy ? "Joining…" : "Join"}
        </button>
      </div>
      {error && (
        <p role="alert" className={cn("mt-2 rounded-lg border px-3 py-2", t.bad)}>
          {error}
        </p>
      )}
    </form>
  );
}
