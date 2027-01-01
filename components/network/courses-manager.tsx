"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Copy, Download, GraduationCap, Pencil, Plus, Settings2, Users } from "lucide-react";
import {
  createCourse,
  duplicateCourse,
  getOfferingRoster,
  grantEnrollmentAccess,
  saveOffering,
  type EnrollmentRow,
  type ManageCoursesData,
  type ManagedCourse,
} from "@/lib/actions/network/builder";
import { countClasses } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { formatPrice, orgPath } from "@/lib/network/constants";
import type { Delivery } from "@/lib/network/types";
import {
  Button,
  EmptyState,
  Field,
  LinkButton,
  Notice,
  Panel,
  Pill,
  ProgressBar,
  buttonClass,
  formatDay,
  inputClass,
} from "@/components/network/ui";
import { ClassesPanel } from "@/components/network/cohorts/class-list";
import { cn } from "@/lib/utils";

type PanelKind = "offer" | "roster" | "classes";
type Open = { courseId: string; panel: PanelKind } | null;

export function CoursesManager({ orgId, slug, data }: { orgId: string; slug: string; data: ManageCoursesData }) {
  const router = useRouter();
  const [open, setOpen] = useState<Open>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [classCounts, setClassCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let current = true;
    attempt(() => countClasses(orgId)).then((res) => {
      if (current && res.success && res.data) setClassCounts(res.data);
    });
    return () => {
      current = false;
    };
  }, [orgId]);

  const offered = [...data.mine, ...data.adopted].filter((c) => c.offering);
  const notOffered = data.mine.filter((c) => !c.offering);

  const toggle = (courseId: string, panel: PanelKind) =>
    setOpen((prev) => (prev?.courseId === courseId && prev.panel === panel ? null : { courseId, panel }));

  const copy = async (course: ManagedCourse) => {
    setBusyId(course.courseId);
    setError(null);
    const res = await attempt(() => duplicateCourse(orgId, course.courseId));
    setBusyId(null);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not copy the course. Check your connection and try again.");
      return;
    }
    router.push(orgPath(slug, `manage/courses/${res.data.id}`));
  };

  const row = (course: ManagedCourse) => (
    <CourseRow
      key={course.courseId}
      orgId={orgId}
      slug={slug}
      course={course}
      isAdmin={data.isAdmin}
      classCount={course.offering ? classCounts[course.offering.id] ?? 0 : 0}
      open={open?.courseId === course.courseId ? open.panel : null}
      copying={busyId === course.courseId}
      onToggle={(panel) => toggle(course.courseId, panel)}
      onCopy={() => copy(course)}
      onSaved={() => {
        setOpen(null);
        router.refresh();
      }}
    />
  );

  return (
    <div className="space-y-10">
      {error && <Notice>{error}</Notice>}

      <section aria-labelledby="offered">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="offered" className="text-lg font-bold tracking-tight">
              In your members&apos; catalog
            </h2>
            <p className="text-sm text-[var(--ff-muted)]">What your members can see and sign up for.</p>
          </div>
        </div>
        {offered.length === 0 ? (
          <EmptyState
            title="Nothing in your catalog yet"
            body="Add a ready-made course from the network below, or build your own and offer it."
          />
        ) : (
          <div className="space-y-3">{offered.map(row)}</div>
        )}
      </section>

      <section aria-labelledby="yours">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="yours" className="text-lg font-bold tracking-tight">
              Courses you&apos;re building
            </h2>
            <p className="text-sm text-[var(--ff-muted)]">Your own courses that members can&apos;t see yet.</p>
          </div>
          <Button onClick={() => setCreating((v) => !v)} variant={creating ? "outline" : "accent"}>
            <Plus className="h-4 w-4" aria-hidden />
            New course
          </Button>
        </div>
        {creating && <NewCourseForm orgId={orgId} slug={slug} />}
        {notOffered.length === 0 ? (
          !creating && <p className="text-sm text-[var(--ff-muted)]">No courses in progress.</p>
        ) : (
          <div className="mt-3 space-y-3">{notOffered.map(row)}</div>
        )}
      </section>

      {data.available.length > 0 && (
        <section aria-labelledby="network">
          <h2 id="network" className="text-lg font-bold tracking-tight">
            Ready-made from the network
          </h2>
          <p className="mb-3 text-sm text-[var(--ff-muted)]">
            Add one to your catalog as it is, or copy it and rewrite the sections for your own audience. The lessons
            stay the same.
          </p>
          <div className="space-y-3">{data.available.map(row)}</div>
        </section>
      )}
    </div>
  );
}

function CourseRow({
  orgId,
  slug,
  course,
  isAdmin,
  classCount,
  open,
  copying,
  onToggle,
  onCopy,
  onSaved,
}: {
  orgId: string;
  slug: string;
  course: ManagedCourse;
  isAdmin: boolean;
  classCount: number;
  open: PanelKind | null;
  copying: boolean;
  onToggle: (panel: PanelKind) => void;
  onCopy: () => void;
  onSaved: () => void;
}) {
  const o = course.offering;
  const canOffer = isAdmin && (course.status === "published" || !!o);
  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3 p-4 sm:p-5">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold leading-snug">{course.title}</h3>
            {course.owned && course.status !== "published" && (
              <Pill tone={course.status === "archived" ? "warn" : "neutral"}>
                {course.status === "archived" ? "Archived" : "Draft"}
              </Pill>
            )}
            {o && <Pill tone={o.status === "active" ? "good" : "neutral"}>{o.status === "active" ? "Open" : "Hidden"}</Pill>}
            {course.owned && course.isShared && <Pill>Shared with partners</Pill>}
            {course.tier === "signature" && <Pill tone="accent">Forever Forward course</Pill>}
          </div>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">
            {[
              course.audience ? `For ${course.audience.toLowerCase()}` : null,
              `${course.stepCount} step${course.stepCount === 1 ? "" : "s"}`,
              course.owned ? null : `by ${course.ownerName ?? "the network"}`,
              o ? (o.delivery === "instructor_led" ? "with an instructor" : "self-paced") : null,
              o ? (course.alwaysFree ? "free" : formatPrice(o.price_cents).toLowerCase()) : null,
              o?.starts_on ? `starts ${formatDay(o.starts_on)}` : null,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {o && (
            <Button variant={open === "roster" ? "primary" : "outline"} size="sm" onClick={() => onToggle("roster")}>
              <Users className="h-4 w-4" aria-hidden />
              {course.enrolledCount} learner{course.enrolledCount === 1 ? "" : "s"}
            </Button>
          )}
          {o && (
            <Button variant={open === "classes" ? "primary" : "outline"} size="sm" onClick={() => onToggle("classes")}>
              <GraduationCap className="h-4 w-4" aria-hidden />
              Classes ({classCount})
            </Button>
          )}
          {course.tier === "signature" && (
            <LinkButton href={orgPath(slug, `manage/courses/${course.courseId}/guide`)} variant="outline" size="sm">
              <BookOpen className="h-4 w-4" aria-hidden />
              Facilitator guide
            </LinkButton>
          )}
          {canOffer && (
            <Button variant={open === "offer" ? "primary" : o ? "outline" : "accent"} size="sm" onClick={() => onToggle("offer")}>
              {o ? <Settings2 className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
              {o ? "Price & schedule" : course.owned ? "Offer to members" : "Add to our catalog"}
            </Button>
          )}
          {course.owned && course.tier !== "signature" ? (
            <LinkButton href={orgPath(slug, `manage/courses/${course.courseId}`)} variant="outline" size="sm">
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </LinkButton>
          ) : null}
          {course.tier !== "signature" && (
            <Button variant="ghost" size="sm" busy={copying} onClick={onCopy}>
              {!copying && <Copy className="h-4 w-4" aria-hidden />}
              {course.owned ? "Duplicate" : "Copy to adapt"}
            </Button>
          )}
        </div>
        {course.owned && course.status === "draft" && isAdmin && (
          <p className="w-full text-sm text-[var(--ff-subtle)]">Publish this course to offer it to members.</p>
        )}
      </div>
      {open === "offer" && <OfferingForm orgId={orgId} course={course} onSaved={onSaved} />}
      {open === "roster" && o && <Roster orgId={orgId} offeringId={o.id} isAdmin={isAdmin} paid={o.price_cents > 0} />}
      {open === "classes" && o && <ClassesPanel orgId={orgId} slug={slug} offeringId={o.id} />}
    </Panel>
  );
}

function OfferingForm({ orgId, course, onSaved }: { orgId: string; course: ManagedCourse; onSaved: () => void }) {
  const o = course.offering;
  const [delivery, setDelivery] = useState<Delivery>(o?.delivery ?? "self_paced");
  const [price, setPrice] = useState(o && o.price_cents > 0 ? String(o.price_cents / 100) : "");
  const [startsOn, setStartsOn] = useState(o?.starts_on ?? "");
  const [endsOn, setEndsOn] = useState(o?.ends_on ?? "");
  const [note, setNote] = useState(o?.schedule_note ?? "");
  const [active, setActive] = useState(o ? o.status === "active" : true);
  const [leaderboard, setLeaderboard] = useState(o ? o.show_leaderboard !== false : true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dollars = price.trim() ? Number(price) : 0;
    if (Number.isNaN(dollars) || dollars < 0) {
      setError("Enter the price as a number, or leave it blank for free.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await attempt(() => saveOffering(orgId, {
      courseId: course.courseId,
      delivery,
      priceCents: Math.round(dollars * 100),
      startsOn: delivery === "instructor_led" ? startsOn || null : null,
      endsOn: delivery === "instructor_led" ? endsOn || null : null,
      scheduleNote: note,
      status: active ? "active" : "inactive",
      showLeaderboard: leaderboard,
    }));
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Could not save. Check your connection and try again.");
      return;
    }
    onSaved();
  };

  const choice = (value: Delivery, label: string, blurb: string) => (
    <label
      className={cn(
        "flex-1 cursor-pointer rounded-xl border p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
        delivery === value ? "border-[#0F1E45] bg-white ff-light" : "border-[#C2CADD] bg-white/60 hover:border-[#0F1E45]/40"
      )}
    >
      <input type="radio" name="delivery" className="sr-only" checked={delivery === value} onChange={() => setDelivery(value)} />
      <span className="block font-semibold">{label}</span>
      <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">{blurb}</span>
    </label>
  );

  return (
    <form method="post" onSubmit={submit} className="space-y-4 border-t border-[#D5DBEA] bg-[#F0F3FA] ff-light p-4 sm:p-5">
      {error && <Notice>{error}</Notice>}
      <fieldset>
        <legend className="mb-2 text-sm font-medium">How will members take it?</legend>
        <div className="flex flex-col gap-2 sm:flex-row">
          {choice("self_paced", "At their own pace", "Members start whenever they like and move through on their own.")}
          {choice("instructor_led", "With an instructor", "Run it as one or more classes, each with its own instructor, dates and sessions.")}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        {course.alwaysFree ? (
          <div className="text-sm text-[var(--ff-muted)] sm:pt-7">Forever Forward courses are always free to members.</div>
        ) : (
        <Field label="Price" hint="Leave blank for free.">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ff-subtle)]">$</span>
            <input
              className={cn(inputClass, "pl-7")}
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0"
            />
          </div>
        </Field>
        )}
        {delivery === "instructor_led" && (
          <>
            <Field label="Starts">
              <input className={inputClass} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
            </Field>
            <Field label="Ends (optional)">
              <input className={inputClass} type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
            </Field>
          </>
        )}
      </div>
      <Field label="Schedule note (optional)" hint="Shown on the course page, like “Tuesdays 6 to 7:30pm, Room 4”.">
        <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} />
      </Field>
      {course.gameMode && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={leaderboard}
            onChange={(e) => setLeaderboard(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
          />
          <span>
            <span className="block font-medium">Show a leaderboard</span>
            <span className="block text-[var(--ff-muted)]">
              Members see others&apos; points, by first name and last initial only. Each class can also turn its own
              leaderboard off.
            </span>
          </span>
        </label>
      )}
      {price.trim() && Number(price) > 0 && (
        <p className="text-sm text-[var(--ff-muted)]">
          For paid courses, members sign up and wait. You collect payment your usual way, then open the course for them
          from its learner list.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 accent-[var(--org-ink)]"
          />
          Members can see this course
        </label>
        <Button type="submit" busy={busy}>
          {o ? "Save" : "Add to catalog"}
        </Button>
      </div>
    </form>
  );
}

function Roster({
  orgId,
  offeringId,
  isAdmin,
  paid,
}: {
  orgId: string;
  offeringId: string;
  isAdmin: boolean;
  paid: boolean;
}) {
  const [rows, setRows] = useState<EnrollmentRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await attempt(() => getOfferingRoster(orgId, offeringId));
    if (res.success) setRows(res.data ?? []);
    else setError(res.error ?? "Could not load the learner list. Check your connection and try again.");
  }, [orgId, offeringId]);

  useEffect(() => {
    let current = true;
    attempt(() => getOfferingRoster(orgId, offeringId)).then((res) => {
      if (!current) return;
      if (res.success) setRows(res.data ?? []);
      else setError(res.error ?? "Could not load the learner list. Check your connection and try again.");
    });
    return () => {
      current = false;
    };
  }, [orgId, offeringId]);

  const grant = async (id: string) => {
    setBusyId(id);
    setError(null);
    const res = await attempt(() => grantEnrollmentAccess(orgId, id));
    if (!res.success) setError(res.error ?? "Could not open the course for them. Try again.");
    await load();
    setBusyId(null);
  };

  return (
    <div className="border-t border-[#D5DBEA] bg-[#F0F3FA] ff-light p-4 sm:p-5">
      {error && <Notice>{error}</Notice>}
      {!rows && !error && <p className="text-sm text-[var(--ff-muted)]">Loading…</p>}
      {rows?.length === 0 && <p className="text-sm text-[var(--ff-muted)]">No learners yet.</p>}
      {rows && rows.length > 0 && isAdmin && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--ff-muted)]">
            The download adds dates, final exam results and certificate codes. It opens in Excel or Google Sheets.
          </p>
          <a href={`/api/network/report/${offeringId}`} download className={buttonClass("outline", "sm")}>
            <Download className="h-4 w-4" aria-hidden />
            Download CSV
          </a>
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-[#D5DBEA] bg-white ff-light">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#D5DBEA] text-[var(--ff-subtle)]">
                <th className="px-4 py-2.5 font-medium">Member</th>
                <th className="px-4 py-2.5 font-medium">Class</th>
                <th className="px-4 py-2.5 font-medium">Progress</th>
                <th className="px-4 py-2.5 font-medium">Before</th>
                <th className="px-4 py-2.5 font-medium">After</th>
                {paid && <th className="px-4 py-2.5 text-right font-medium">Payment</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.enrollmentId} className="border-b border-[#E9EDF6] last:border-0">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-[var(--ff-muted)]">{r.email}</p>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--ff-muted)]">{r.className ?? "Self-paced"}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex w-36 items-center gap-2.5">
                      <ProgressBar percent={r.percent} />
                      <span className="tabular-nums text-[var(--ff-muted)]">{r.percent}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{r.pretest ?? "–"}</td>
                  <td className="px-4 py-2.5 tabular-nums">{r.posttest ?? "–"}</td>
                  {paid && (
                    <td className="px-4 py-2.5 text-right">
                      {r.access === "awaiting_payment" ? (
                        isAdmin ? (
                          <Button size="sm" busy={busyId === r.enrollmentId} onClick={() => grant(r.enrollmentId)}>
                            Mark paid and open
                          </Button>
                        ) : (
                          <Pill tone="warn">Waiting</Pill>
                        )
                      ) : (
                        <Pill tone="good">Open</Pill>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function NewCourseForm({ orgId, slug }: { orgId: string; slug: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await attempt(() => createCourse(orgId, { title, audience }));
    if (!res.success || !res.data) {
      setBusy(false);
      setError(res.error ?? "Could not create the course. Check your connection and try again.");
      return;
    }
    router.push(orgPath(slug, `manage/courses/${res.data.id}`));
  };

  return (
    <Panel className="p-5">
      <form method="post" onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        {error && (
          <div className="sm:col-span-3">
            <Notice>{error}</Notice>
          </div>
        )}
        <Field label="Course name">
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tech Basics for Our Seniors"
            required
            autoFocus
          />
        </Field>
        <Field label="Who is it for?">
          <input className={inputClass} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Adults 60+" />
        </Field>
        <Button type="submit" busy={busy}>
          Start building
        </Button>
      </form>
    </Panel>
  );
}
