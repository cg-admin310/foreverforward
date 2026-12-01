// Anyone (an employer, a school, a program) can check a certificate here.
// Shows first name and last initial only: some holders are minors.

import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CircleAlert } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { shortName } from "@/lib/network/constants";
import { isCourseId, publicSyllabusSlugsForCourses, stageLook } from "@/components/network/syllabus/data";

export const metadata: Metadata = { title: "Check a certificate", robots: { index: false } };

interface CertRow {
  code: string;
  member_name: string;
  course_title: string;
  org_name: string;
  issued_at: string;
  course_id: string | null;
  contact_hours: number | string | null;
  alignment_note: string | null;
}

function hoursText(value: number | string | null): string | null {
  const n = value == null ? NaN : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  const h = Math.round(n * 10) / 10;
  return `${h} ${h === 1 ? "hour" : "hours"} of instruction`;
}

export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let clean = "";
  try {
    clean = decodeURIComponent(code).trim().toUpperCase().slice(0, 40);
  } catch {
    clean = "";
  }
  const db = createAdminClient();
  let cert: CertRow | null = null;
  if (/^[A-Z0-9-]+$/.test(clean)) {
    const full = await db
      .from("net_certificates")
      .select("code, member_name, course_title, org_name, issued_at, course_id, contact_hours, alignment_note")
      .eq("code", clean)
      .maybeSingle();
    if (!full.error) {
      cert = (full.data as CertRow | null) ?? null;
    } else {
      // A database without migration 022 has no course_id, contact_hours or alignment_note yet.
      const { data } = await db
        .from("net_certificates")
        .select("code, member_name, course_title, org_name, issued_at")
        .eq("code", clean)
        .maybeSingle();
      cert = data ? { ...(data as CertRow), course_id: null, contact_hours: null, alignment_note: null } : null;
    }
  }

  // The course's stage color, and its public syllabus when it has one.
  let theme: string | null = null;
  let syllabusSlug: string | null = null;
  if (cert?.course_id && isCourseId(cert.course_id)) {
    const [{ data: course }, slugs] = await Promise.all([
      db.from("net_courses").select("stage_theme").eq("id", cert.course_id).maybeSingle(),
      publicSyllabusSlugsForCourses([cert.course_id]),
    ]);
    theme = (course?.stage_theme as string | null | undefined) ?? null;
    syllabusSlug = slugs.get(cert.course_id) ?? null;
  }
  const look = stageLook(theme);
  const hours = cert ? hoursText(cert.contact_hours) : null;
  const note = cert?.alignment_note?.trim() || null;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-16">
      <p className="mb-6 text-sm font-semibold text-[var(--ff-muted)]">Forever Forward Learning Network</p>
      {cert ? (
        <section className="overflow-hidden rounded-2xl border border-[#D5DBEA] bg-white ff-light">
          <div className="h-3" style={{ background: look.stage }} aria-hidden />
          <div className="h-1" style={{ background: look.signal }} aria-hidden />
          <div className="p-7 sm:p-9">
            <p className="flex items-center gap-2 font-semibold text-[#27562A]">
              <BadgeCheck className="h-5 w-5" aria-hidden />
              This certificate is real
            </p>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{shortName(cert.member_name)}</h1>
            <p className="mt-3 text-lg leading-relaxed text-[#26345F]">
              finished <span className="font-semibold text-[#0F1E45]">{cert.course_title}</span>, offered by{" "}
              {cert.org_name}.
            </p>
            {(hours || note) && (
              <div className="mt-4 space-y-1 text-[15px] leading-relaxed text-[#26345F]">
                {hours && <p className="font-semibold text-[#0F1E45]">{hours}</p>}
                {note && <p>{note}</p>}
              </div>
            )}
            <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-[#E9EDF6] pt-5 text-sm">
              <div>
                <dt className="text-[var(--ff-subtle)]">Issued</dt>
                <dd className="mt-0.5 font-medium">
                  {new Date(cert.issued_at).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ff-subtle)]">Code</dt>
                <dd className="mt-0.5 font-mono font-medium">{cert.code}</dd>
              </div>
            </dl>
            {syllabusSlug && (
              <Link
                href={`/network/courses/${syllabusSlug}`}
                className="mt-6 inline-block text-sm font-semibold text-[#0F1E45] underline underline-offset-4"
              >
                See what this course teaches
              </Link>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-9">
          <p className="flex items-center gap-2 font-semibold text-[#96291A]">
            <CircleAlert className="h-5 w-5" aria-hidden />
            We couldn&apos;t find that certificate
          </p>
          <p className="mt-3 leading-relaxed text-[#26345F]">
            Check the code against the one printed at the bottom of the certificate. Codes look like FF-1A2B-3C4D-5E6F.
          </p>
        </section>
      )}
      <Link href="/network" className="mt-6 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]">
        About the Forever Forward Learning Network
      </Link>
    </main>
  );
}
