"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus } from "lucide-react";
import { listClasses } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { orgPath } from "@/lib/network/constants";
import type { ClassListData } from "@/lib/network/cohorts";
import { Button, Notice, Pill } from "@/components/network/ui";
import { ClassForm } from "@/components/network/cohorts/class-form";
import { CLASS_STATUS_LABEL, classDates } from "@/components/network/cohorts/format";

/** The classes of one offering, under a course on Manage > Courses. */
export function ClassesPanel({ orgId, slug, offeringId }: { orgId: string; slug: string; offeringId: string }) {
  const router = useRouter();
  const [data, setData] = useState<ClassListData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let current = true;
    attempt(() => listClasses(orgId, offeringId)).then((res) => {
      if (!current) return;
      if (res.success && res.data) setData(res.data);
      else setError(res.error ?? "Could not load the classes. Check your connection and try again.");
    });
    return () => {
      current = false;
    };
  }, [orgId, offeringId]);

  const classPath = (id: string) => orgPath(slug, `manage/courses/${data?.courseId ?? ""}/classes/${id}`);

  return (
    <div className="border-t border-[var(--ff-line)] bg-[#F0F3FA] ff-light p-4 sm:p-5">
      {error && <Notice>{error}</Notice>}
      {!data && !error && <p className="text-sm text-[var(--ff-muted)]">Loading…</p>}
      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--ff-muted)]">
              Each class has its own instructor, dates, sessions and join code. Learners who aren&apos;t in a class take
              the course at their own pace.
            </p>
            {!creating && (
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" aria-hidden />
                New class
              </Button>
            )}
          </div>

          {creating && (
            <div className="rounded-xl border border-[var(--ff-line)] bg-white ff-light p-4 sm:p-5">
              <h4 className="mb-3 font-semibold">New class</h4>
              <ClassForm
                orgId={orgId}
                offeringId={offeringId}
                teachers={data.teachers}
                canAssignInstructor={data.canAssignInstructor}
                me={data.me}
                gameMode={data.gameMode}
                onSaved={(id) => router.push(classPath(id))}
                onCancel={() => setCreating(false)}
              />
            </div>
          )}

          {data.classes.length === 0 ? (
            !creating && <p className="text-sm text-[var(--ff-muted)]">No classes yet. Choose New class to start one.</p>
          ) : (
            <ul className="divide-y divide-[var(--ff-line-soft)] overflow-hidden rounded-lg border border-[var(--ff-line)] bg-white ff-light">
              {data.classes.map((c) => (
                <li key={c.id}>
                  <Link
                    href={classPath(c.id)}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-[var(--ff-surface)] focus-visible:outline-2 focus-visible:outline-[var(--org-ink)]"
                  >
                    <span className="min-w-0 flex-1 basis-48">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{c.name}</span>
                        <Pill tone={c.status === "active" ? "good" : c.status === "closed" ? "neutral" : "warn"}>
                          {CLASS_STATUS_LABEL[c.status]}
                        </Pill>
                      </span>
                      <span className="block text-sm text-[var(--ff-muted)]">
                        {[classDates(c.startsOn, c.endsOn), c.instructorName ?? "No instructor yet"].join(", ")}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums text-[var(--ff-muted)]">
                      {c.learnerCount} learner{c.learnerCount === 1 ? "" : "s"}, {c.sessionCount} session
                      {c.sessionCount === 1 ? "" : "s"}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--ff-subtle)]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
