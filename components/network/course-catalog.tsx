"use client";

// The wider catalog on the network's public pages: every course being built
// after Father Forward and Tech Ready Youth, filterable by how it's taught and
// by subject. Nothing here has class dates yet, so each card says "In the
// works" and none offers a sign-up.
//
// `audience`: learners see the courses for young adults and adults, and what
// they walk out with; partners also see the courses for kids and teens, and
// what their organization does to offer each one.

import { useMemo, useState } from "react";
import { AddCourseLink } from "@/components/network/add-course-link";
import { ArrowRight, BookOpen, ChevronDown, Clock, Plus, Users } from "lucide-react";
import {
  CATALOG_COURSES,
  CATALOG_SUBJECTS,
  adultCatalog,
  type CatalogCourse,
  type CatalogFormat,
  type CatalogSubject,
} from "@/lib/data/learning-network";

type FormatFilter = "all" | CatalogFormat;

const FORMAT_TABS: { id: FormatFilter; label: string }[] = [
  { id: "all", label: "All courses" },
  { id: "led", label: "Taught as a class" },
  { id: "self", label: "Do it on your own" },
];

const FORMAT_BADGE: Record<CatalogFormat, { label: string; className: string }> = {
  led: { label: "Instructor-led", className: "bg-[#0F1E45] text-white ff-dark" },
  self: { label: "Self-paced", className: "bg-[#FEF4E2] text-[#8A5A0F] ff-light" },
};

/** Partners don't see courses Forever Forward leads on its own for now. */
function pool(audience: "learner" | "partner") {
  return audience === "partner" ? CATALOG_COURSES.filter((c) => !c.ffOnly) : adultCatalog();
}

function count(audience: "learner" | "partner", format: FormatFilter, subject: CatalogSubject | "all") {
  return pool(audience).filter(
    (c) => (format === "all" || c.format === format) && (subject === "all" || c.subject === subject),
  ).length;
}

export function CourseCatalog({
  audience = "learner",
  variant = "cards",
}: {
  audience?: "learner" | "partner";
  /** "list": one compact row per course that opens for details (the partner page). */
  variant?: "cards" | "list";
}) {
  const [format, setFormat] = useState<FormatFilter>("all");
  const [subject, setSubject] = useState<CatalogSubject | "all">("all");

  const shown = useMemo(
    () =>
      pool(audience).filter(
        (c) => (format === "all" || c.format === format) && (subject === "all" || c.subject === subject),
      ),
    [audience, format, subject],
  );

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold transition-colors ${
      active
        ? "border-[#0F1E45] bg-[#0F1E45] text-white ff-dark"
        : "border-[#C2CADD] bg-white text-[#1B2D5C] ff-light hover:border-[#0F1E45]/50"
    }`;

  return (
    <div>
      <div role="group" aria-label="How it's taught" className="flex flex-wrap gap-2">
        {FORMAT_TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={format === t.id} onClick={() => setFormat(t.id)} className={chip(format === t.id)}>
            {t.label}
            <span className={`text-sm font-bold ${format === t.id ? "text-[#FFC85C]" : "text-[#5B6785]"}`}>{count(audience, t.id, subject)}</span>
          </button>
        ))}
      </div>
      <div role="group" aria-label="Subject" className="mt-3 flex flex-wrap gap-2">
        {[{ id: "all" as const, label: "Every subject" }, ...CATALOG_SUBJECTS].map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={subject === s.id}
            onClick={() => setSubject(s.id)}
            className={`min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors ${
              subject === s.id ? "bg-[#F2A93B] text-[#0F1E45]" : "text-[#33405F] hover:bg-[#E4E9F4]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} courses shown
      </p>

      {variant === "list" ? (
        <ul className="mt-8 divide-y divide-[#E4E9F4] overflow-hidden rounded-2xl border border-[#D5DBEA] bg-white ff-light">
          {shown.map((c) => (
            <CatalogRow key={c.name} c={c} />
          ))}
        </ul>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <CatalogCard key={c.name} c={c} audience={audience} />
          ))}
        </ul>
      )}
      {shown.length === 0 && (
        <p className="mt-8 text-[15px] text-[#33405F]">No course fits both of those yet. Try another subject.</p>
      )}
    </div>
  );
}

function CatalogCard({ c, audience }: { c: CatalogCourse; audience: "learner" | "partner" }) {
  const subject = CATALOG_SUBJECTS.find((s) => s.id === c.subject)?.label;
  const led = c.format === "led";
  return (
    <li className="flex flex-col rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5 shadow-[0_1px_0_rgba(15,30,69,0.04)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${FORMAT_BADGE[c.format].className}`}>
          {FORMAT_BADGE[c.format].label}
        </span>
        <span className="ml-auto text-xs font-semibold text-[#5B6785]">{subject}</span>
      </div>
      <h4 className="mt-4 font-[family-name:var(--font-ff-display)] text-[22px] font-extrabold leading-tight text-[#0F1E45]">{c.name}</h4>
      <p className="mt-3 text-[13px] font-bold uppercase tracking-wider text-[#2B4C9B]">You walk out with</p>
      <p className="mt-1 flex-1 text-[15px] leading-relaxed text-[#1B2D5C]">{c.promise}</p>
      <dl className="mt-4 space-y-1.5 border-t border-[#E4E9F4] pt-4 text-sm text-[#33405F]">
        <div className="flex gap-2">
          <dt>
            <Users className="mt-0.5 h-4 w-4 text-[#5B6785]" aria-label="For" />
          </dt>
          <dd>{c.who}</dd>
        </div>
        <div className="flex gap-2">
          <dt>
            <Clock className="mt-0.5 h-4 w-4 text-[#5B6785]" aria-label="Length" />
          </dt>
          <dd>{c.length}</dd>
        </div>
        {audience === "partner" && (
          <div className="flex gap-2">
            <dt>
              <BookOpen className="mt-0.5 h-4 w-4 text-[#5B6785]" aria-label="For your organization" />
            </dt>
            <dd>
              {led ? "We train your instructor to lead it." : "Hand it to your members. Your staff get helper notes."} {c.why}
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8A5A0F]">In the works</p>
        {audience === "partner" && (
          <AddCourseLink
            slug={c.slug}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#0F1E45] underline underline-offset-4"
          >
            Ask for this course
            <ArrowRight className="h-4 w-4" aria-hidden />
            <span className="sr-only">: {c.name}</span>
          </AddCourseLink>
        )}
      </div>
    </li>
  );
}


/** One course as a compact row for partners. Opens for what learners walk out with and how it's run. */
function CatalogRow({ c }: { c: CatalogCourse }) {
  const subject = CATALOG_SUBJECTS.find((s) => s.id === c.subject)?.label;
  const led = c.format === "led";
  return (
    <li>
      <details className="group">
        <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-[#F5F7FC] sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block font-[family-name:var(--font-ff-display)] text-lg font-extrabold leading-tight text-[#0F1E45]">{c.name}</span>
            <span className="text-xs font-semibold text-[#5B6785]">{subject}</span>
          </span>
          <span className="col-span-2 row-start-2 truncate text-sm text-[#33405F] sm:col-span-1 sm:row-start-auto">{c.who}</span>
          <span className="hidden truncate text-sm text-[#33405F] sm:block">{c.length}</span>
          <span className="col-start-2 row-start-1 flex items-center justify-end gap-3 sm:col-start-auto sm:row-start-auto">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${FORMAT_BADGE[c.format].className}`}>
              {led ? "Class" : "Self-paced"}
            </span>
            <ChevronDown className="h-4 w-4 text-[#5B6785] transition-transform group-open:rotate-180" aria-hidden />
          </span>
        </summary>
        <div className="grid gap-4 bg-[#F5F7FC] px-5 pb-5 pt-1 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-wider text-[#2B4C9B]">Learners walk out with</p>
            <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[#1B2D5C]">{c.promise}</p>
            <p className="mt-3 text-sm text-[#33405F]">
              <span className="font-semibold text-[#0F1E45]">{c.length}.</span>{" "}
              {led ? "We train your instructor to lead it." : "Hand it to your members. Your staff get helper notes."} {c.why}
            </p>
          </div>
          <AddCourseLink
            slug={c.slug}
            className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg bg-[#0F1E45] ff-dark px-4 text-sm font-semibold text-white hover:bg-[#1B2D5C]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add to my request
            <span className="sr-only">: {c.name}</span>
          </AddCourseLink>
        </div>
      </details>
    </li>
  );
}
