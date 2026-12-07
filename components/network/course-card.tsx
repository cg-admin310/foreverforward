// A course on the network's public pages (the network home and an
// organization's landing page). The button takes the organization's colors
// when the page sets them (--org-primary), else midnight.

import Image from "next/image";
import Link from "next/link";
import { Clock, Users } from "lucide-react";
import type { DirectoryCourse } from "@/lib/actions/network/orgs";
import { aboutHours } from "@/components/network/syllabus/data";
import { courseArt } from "@/components/network/public-chrome";

export function CourseCard({
  c,
  syllabus,
  startHref,
  startLabel = "Start this course",
  showOrg = false,
  headingClass = "font-[family-name:var(--font-ff-display)] text-[24px] font-extrabold leading-tight",
}: {
  c: DirectoryCourse;
  syllabus: string | undefined;
  startHref: string;
  startLabel?: string;
  showOrg?: boolean;
  headingClass?: string;
}) {
  const art = courseArt(c.courseSlug, c.cover);
  const hours = aboutHours(c.estMinutes);
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-[#D5DBEA] bg-white ff-light">
      <div className="relative aspect-[16/9] bg-[#E4E9F4]">
        {art && (
          <Image src={art} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        )}
        {c.audience && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#0F1E45]/90 ff-dark px-3 py-1 text-sm font-semibold text-white">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {c.audience}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className={`${headingClass} tracking-tight`}>{c.title}</h3>
        {c.summary && <p className="mt-3 text-[15px] leading-relaxed text-[#33405F]">{c.summary}</p>}
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--ff-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            {c.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}
            {hours && `, ${hours}`}
          </span>
          {/* Public pages show no prices: "Free" when it is, nothing otherwise. */}
          {!c.priceCents && <span className="font-semibold text-[#0F1E45]">Free</span>}
          {showOrg && <span>From {c.orgName}</span>}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5">
          <Link
            href={startHref}
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--org-primary,#0F1E45)] px-4 text-sm font-semibold text-[var(--org-on-primary,#fff)] hover:opacity-90"
          >
            {startLabel}
            <span className="sr-only">: {c.title}</span>
          </Link>
          {syllabus && (
            <Link
              href={`/network/courses/${syllabus}`}
              className="text-sm font-semibold text-[#0F1E45] underline decoration-[var(--org-accent,#F2A93B)] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
            >
              See what it covers<span className="sr-only">: {c.title}</span>
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
