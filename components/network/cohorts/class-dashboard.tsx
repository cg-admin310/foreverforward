"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BarChart3, BookOpen, Check, Copy, Download, MonitorPlay, Pencil, Printer, RefreshCw, UserPlus } from "lucide-react";
import { closeClass, regenerateJoinCode } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { orgPath } from "@/lib/network/constants";
import { TIMEZONES, formatSessionTime, zonedParts, type ClassDashboard } from "@/lib/network/cohorts";
import { CopyField } from "@/components/network/copy-field";
import {
  Button,
  Field,
  LinkButton,
  Notice,
  Panel,
  Pill,
  TabPanel,
  Tabs,
  buttonClass,
  inputClass,
  useConfirm,
} from "@/components/network/ui";
import { ClassForm } from "@/components/network/cohorts/class-form";
import { CLASS_STATUS_LABEL, classDates } from "@/components/network/cohorts/format";
import { LearnersTab } from "@/components/network/cohorts/learners-tab";
import { SessionsTab } from "@/components/network/cohorts/sessions-tab";
import { AddLearners } from "@/components/network/cohorts/add-learners";
import { HeadsetsTab } from "@/components/network/cohorts/headsets-tab";
import { HandsOnCheckPanel } from "@/components/network/cohorts/hands-on-check";
import { NextStepList } from "@/components/network/interest/next-step-list";
import { ClassRollupPanel } from "@/components/network/progress/class-rollup";
import type { HandsOnData } from "@/lib/actions/network/hands-on";
import type { ClassProgress } from "@/lib/actions/network/progress";
import type { NextStepRow } from "@/lib/network/interest";

export type ClassTab = "overview" | "learners" | "sessions" | "add" | "download" | "headsets";

/** Four tabs. "Add learners" and "Download" are actions on the Learners tab (old links to them still work). */
type MainTab = "overview" | "learners" | "sessions" | "headsets";
const TABS: { id: MainTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "learners", label: "Learners" },
  { id: "sessions", label: "Meetings" },
  { id: "headsets", label: "Headsets" },
];

const mainOf = (t: ClassTab): MainTab => (t === "add" || t === "download" ? "learners" : t);

export function ClassDashboardView({
  orgId,
  data,
  initialTab,
  xrEnabled = false,
  handsOn = null,
  nextSteps = [],
  progress = null,
}: {
  orgId: string;
  data: ClassDashboard;
  initialTab: ClassTab;
  /** The org has XR practice switched on: show the Headsets tab. */
  xrEnabled?: boolean;
  /** The course's hands-on check for this class. Null: the course has none, so no panel. */
  handsOn?: HandsOnData | null;
  /** Learners in this class who asked for the course's next step. */
  nextSteps?: NextStepRow[];
  /** The class's numbers together, for the Overview. Null: they couldn't be loaded. */
  progress?: ClassProgress | null;
}) {
  const [tab, setTabState] = useState<MainTab>(mainOf(initialTab));
  const [tool, setTool] = useState<"add" | "download" | null>(
    initialTab === "add" || initialTab === "download" ? initialTab : null
  );
  // The learner picked with Give headset on the Learners tab.
  const [giveTo, setGiveTo] = useState<string | null>(null);
  // Keep the open tab in the address, so a refresh or a shared link lands in the same place.
  const setTab = (next: ClassTab) => {
    const main = mainOf(next);
    setTabState(main);
    setGiveTo(null);
    setTool(next === "add" || next === "download" ? next : null);
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  };
  const tabs = xrEnabled ? TABS : TABS.filter((t) => t.id !== "headsets");
  const stuck = data.learners.filter((l) => l.stuck).length;
  const giveHeadset = (enrollmentId: string) => {
    setTab("headsets");
    setGiveTo(enrollmentId);
  };

  return (
    <div>
      <Tabs
        label="Class"
        idBase="class"
        className="mb-6"
        value={tab}
        onChange={setTab}
        items={tabs.map((t) => ({
          id: t.id,
          label: (
            <>
              {t.label}
              {t.id === "learners" && (
                <span className="tabular-nums text-[var(--ff-subtle)]">
                  {data.learners.length}
                  {stuck > 0 && <span className="ml-1 text-[#96291A]">({stuck} stuck)</span>}
                </span>
              )}
              {t.id === "sessions" && <span className="tabular-nums text-[var(--ff-subtle)]">{data.sessions.length}</span>}
            </>
          ),
        }))}
      />

      <TabPanel idBase="class" id={tab}>
        {tab === "overview" && <Overview orgId={orgId} data={data} onTab={setTab} nextSteps={nextSteps} progress={progress} />}
        {tab === "learners" && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={tool === "add" ? "primary" : "outline"}
                size="sm"
                aria-expanded={tool === "add"}
                onClick={() => setTab(tool === "add" ? "learners" : "add")}
              >
                <UserPlus className="h-4 w-4" aria-hidden />
                Add learners
              </Button>
              <Button
                variant={tool === "download" ? "primary" : "outline"}
                size="sm"
                aria-expanded={tool === "download"}
                onClick={() => setTab(tool === "download" ? "learners" : "download")}
              >
                <Download className="h-4 w-4" aria-hidden />
                Download
              </Button>
            </div>
            {tool === "add" && (
              <Panel className="p-4 sm:p-5">
                <AddLearners orgId={orgId} classId={data.cohort.id} closed={data.cohort.status === "closed"} />
              </Panel>
            )}
            {tool === "download" && <DownloadTab data={data} />}
            <LearnersTab
              orgId={orgId}
              data={data}
              onAdd={() => setTab("add")}
              xrEnabled={xrEnabled}
              onGiveHeadset={giveHeadset}
            />
            {handsOn && <HandsOnCheckPanel orgId={orgId} classId={data.cohort.id} data={handsOn} />}
          </div>
        )}
        {tab === "sessions" && <SessionsTab orgId={orgId} data={data} />}
        {tab === "headsets" && xrEnabled && <HeadsetsTab orgId={orgId} data={data} giveTo={giveTo} />}
      </TabPanel>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Overview
 * ------------------------------------------------------------------------ */

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-[var(--ff-subtle)]">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-[var(--ff-ink)]">{children}</dd>
    </div>
  );
}

/**
 * The first chapter of today's session, or of the next one coming up, or of
 * the last one if they're all past. Null when no session covers a chapter.
 */
function currentSessionChapter(data: ClassDashboard): string | null {
  const known = new Set(data.chapters.map((ch) => ch.id));
  const withChapters = data.sessions
    .map((s) => ({ ...s, moduleIds: s.moduleIds.filter((id) => known.has(id)) }))
    .filter((s) => s.moduleIds.length > 0)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  if (withChapters.length === 0) return null;
  const today = zonedParts(new Date().toISOString(), data.cohort.timezone).date;
  const current = withChapters.find((s) => zonedParts(s.startsAt, data.cohort.timezone).date >= today);
  return (current ?? withChapters[withChapters.length - 1]).moduleIds[0];
}

function Overview({
  orgId,
  data,
  onTab,
  nextSteps,
  progress,
}: {
  orgId: string;
  data: ClassDashboard;
  onTab: (t: ClassTab) => void;
  nextSteps: NextStepRow[];
  progress: ClassProgress | null;
}) {
  const router = useRouter();
  const c = data.cohort;
  const [editing, setEditing] = useState(false);
  const [joinCode, setJoinCode] = useState(c.join_code);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<"code" | "close" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [host, setHost] = useState("");
  const [confirm, confirmDialog] = useConfirm();

  // Printing shows only the join card (see the print styles below), then puts the page back.
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 60);
    return () => {
      window.removeEventListener("afterprint", done);
      window.clearTimeout(timer);
    };
  }, [printing]);

  const zone = TIMEZONES.find((z) => z.id === c.timezone)?.label ?? c.timezone;
  const chapterTitle = new Map(data.chapters.map((ch, i) => [ch.id, `${i + 1}. ${ch.title}`]));
  const joinPath = joinCode ? orgPath(data.orgSlug, `class/${encodeURIComponent(joinCode)}`) : null;
  // Present mode opens at the chapter of today's session (or the next one), unless another is picked.
  const [sessionChapter] = useState(() => currentSessionChapter(data));
  const [presentChapter, setPresentChapter] = useState(sessionChapter ?? "");
  const chapterQuery = presentChapter ? `&chapter=${encodeURIComponent(presentChapter)}` : "";
  const presentPath = data.myEnrollmentId
    ? orgPath(data.orgSlug, `learn/${data.myEnrollmentId}?present=1${chapterQuery}`)
    : orgPath(data.orgSlug, `courses/${data.offeringId}?present=1${chapterQuery}`);

  const copyCode = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Select the code and copy it yourself.");
    }
  };

  const newCode = async () => {
    if (
      joinCode &&
      !(await confirm({
        title: "Make a new join code?",
        body: "The old code stops working, including on printed cards.",
        confirmLabel: "Make a new code",
      }))
    )
      return;
    setBusy("code");
    setError(null);
    const res = await attempt(() => regenerateJoinCode(orgId, c.id));
    setBusy(null);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not make a new code. Check your connection and try again.");
      return;
    }
    setJoinCode(res.data.joinCode);
    router.refresh();
  };

  const close = async () => {
    const ok = await confirm({
      title: "Close this class?",
      body: "Learners keep their progress, and you can reopen it by editing the class.",
      confirmLabel: "Close class",
    });
    if (!ok) return;
    setBusy("close");
    setError(null);
    const res = await attempt(() => closeClass(orgId, c.id));
    setBusy(null);
    if (!res.success) {
      setError(res.error ?? "Could not close the class. Check your connection and try again.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      {confirmDialog}
      <div className="space-y-6">
        {error && <Notice>{error}</Notice>}
        {progress && <ClassRollupPanel classId={c.id} progress={progress} canDownloadCsv={data.viewerIsAdmin} />}
        <Panel className="p-5">
          {editing ? (
            <ClassForm
              orgId={orgId}
              offeringId={data.offeringId}
              cohort={c}
              teachers={data.teachers}
              canAssignInstructor={data.canAssignInstructor}
              me={data.viewerId}
              gameMode={data.course.gameMode}
              onSaved={() => {
                setEditing(false);
                router.refresh();
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold">About this class</h2>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    <Pencil className="h-4 w-4" aria-hidden />
                    Edit
                  </Button>
                  {c.status !== "closed" && (
                    <Button variant="ghost" size="sm" busy={busy === "close"} onClick={close}>
                      Close class
                    </Button>
                  )}
                </div>
              </div>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Fact label="Course">
                  {data.course.title}
                  {c.course_version && <span className="text-[var(--ff-muted)]"> (version {c.course_version})</span>}
                </Fact>
                <Fact label="Status">
                  <Pill tone={c.status === "active" ? "good" : c.status === "closed" ? "neutral" : "warn"}>
                    {CLASS_STATUS_LABEL[c.status]}
                  </Pill>
                </Fact>
                <Fact label="Instructor">{data.instructorName ?? "No instructor yet"}</Fact>
                <Fact label="Dates">{classDates(c.starts_on, c.ends_on)}</Fact>
                <Fact label="Time zone">{zone}</Fact>
                <Fact label="Chapters open">{c.pacing === "by_session" ? "As sessions happen" : "All at once"}</Fact>
                {c.schedule_note && <Fact label="Schedule">{c.schedule_note}</Fact>}
                {data.course.gameMode && <Fact label="Leaderboard">{c.show_leaderboard ? "On" : "Off"}</Fact>}
                <Fact label="Find a class">{c.listed ? "Listed publicly" : "Not listed"}</Fact>
                <Fact label="Learners">{data.learners.length}</Fact>
              </dl>
              {data.course.version && c.course_version && data.course.version !== c.course_version && (
                <p className="mt-4 text-sm text-[var(--ff-accent)]">
                  The course is now on version {data.course.version}. This class started on {c.course_version}.
                </p>
              )}
            </>
          )}
        </Panel>

        <Panel className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Session plan</h2>
            <Button variant="outline" size="sm" onClick={() => onTab("sessions")}>
              {data.sessions.length ? "Sessions and attendance" : "Plan sessions"}
            </Button>
          </div>
          {data.sessions.length === 0 ? (
            <p className="text-sm text-[var(--ff-muted)]">No sessions yet. Plan one a week, one chapter each, and adjust from there.</p>
          ) : (
            <ol className="space-y-3">
              {data.sessions.map((s) => (
                <li key={s.id} className="text-sm">
                  <p className="font-medium">{s.title}</p>
                  <p className="text-[var(--ff-muted)]">
                    {formatSessionTime(s.startsAt, c.timezone, s.endsAt)}
                    {s.location ? `, ${s.location}` : ""}
                  </p>
                  {s.moduleIds.length > 0 && (
                    <p className="text-[var(--ff-subtle)]">{s.moduleIds.map((id) => chapterTitle.get(id) ?? "Removed chapter").join(", ")}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel className="p-5">
          <h2 className="font-semibold">Join code</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">Learners sign in, then enter this code to join the class.</p>
          {joinCode ? (
            <>
              <p className="mt-4 select-all text-center font-mono text-4xl font-bold tracking-[0.12em]">{joinCode}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button variant="outline" size="sm" onClick={copyCode}>
                  {copied ? <Check className="h-4 w-4 text-[#2F7A36]" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? "Copied" : "Copy code"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setHost(window.location.host);
                    setPrinting(true);
                  }}
                >
                  <Printer className="h-4 w-4" aria-hidden />
                  Print join card
                </Button>
                <Button variant="ghost" size="sm" busy={busy === "code"} onClick={newCode}>
                  {busy !== "code" && <RefreshCw className="h-4 w-4" aria-hidden />}
                  New code
                </Button>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <Button size="sm" busy={busy === "code"} onClick={newCode}>
                Make a join code
              </Button>
            </div>
          )}
          {c.status === "closed" && <p className="mt-3 text-sm text-[var(--ff-accent)]">This class is closed, so the code won&apos;t let anyone in.</p>}
        </Panel>

        <Panel className="p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            Asked for the next step
            {nextSteps.some((r) => !r.followedUp) && (
              <Pill tone="accent">{nextSteps.filter((r) => !r.followedUp).length}</Pill>
            )}
          </h2>
          <p className="mb-3 mt-1 text-sm text-[var(--ff-muted)]">Learners who finished and want to keep going.</p>
          <NextStepList orgId={orgId} rows={nextSteps} classId={data.cohort.id} />
        </Panel>

        <Panel className="space-y-4 p-5">
          <h2 className="font-semibold">Invite links</h2>
          {joinPath && <CopyField label="Join this class" path={joinPath} />}
          <CopyField label="Sign in" path={orgPath(data.orgSlug, "sign-in")} />
          <p className="text-sm text-[var(--ff-muted)]">
            To add people by email instead, use Add learners. New people get an invite to set their password.
          </p>
        </Panel>

        <Panel className="p-5">
          <h2 className="font-semibold">Teach it</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">
            Present mode shows the current step full screen in large type, without anyone&apos;s name, for a projector.
          </p>
          {data.chapters.length > 0 && (
            <div className="mt-3">
              <Field label="Start at">
                <select className={inputClass} value={presentChapter} onChange={(e) => setPresentChapter(e.target.value)}>
                  <option value="">The beginning</option>
                  {data.chapters.map((ch, i) => (
                    <option key={ch.id} value={ch.id}>
                      {i + 1}. {ch.title}
                      {ch.id === sessionChapter ? " (this session)" : ""}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <LinkButton href={presentPath} variant="primary" size="sm" className="mt-3">
            <MonitorPlay className="h-4 w-4" aria-hidden />
            Open in present mode
          </LinkButton>
          <div className="mt-4 space-y-2 border-t border-[var(--ff-line-soft)] pt-4 text-sm">
            <p>
              <Link
                href={orgPath(data.orgSlug, `manage/courses/${data.course.id}/guide`)}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline"
              >
                <BookOpen className="h-4 w-4" aria-hidden />
                Facilitator guide
              </Link>
              <span className="block text-[var(--ff-muted)]">How to run each chapter with a group.</span>
            </p>
            {data.viewerIsAdmin && (
              <p>
                <Link
                  href={`${orgPath(data.orgSlug, "manage/outcomes")}?class=${encodeURIComponent(c.id)}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden />
                  Class outcomes
                </Link>
                <span className="block text-[var(--ff-muted)]">What this class learned, for reports.</span>
              </p>
            )}
          </div>
        </Panel>
      </div>

      {printing && joinCode && (
        <>
          <style>{`@media print {
  body * { visibility: hidden !important; }
  #ff-join-card, #ff-join-card * { visibility: visible !important; }
  #ff-join-card { display: flex !important; position: fixed; inset: 0; }
}`}</style>
          <div
            id="ff-join-card"
            className="hidden flex-col items-center justify-center gap-6 bg-white ff-light p-12 text-center text-[var(--ff-ink)]"
          >
            <p className="text-2xl font-semibold">{data.course.title}</p>
            <p className="text-xl">{c.name}</p>
            <p className="text-lg">Your class code</p>
            <p className="font-mono text-7xl font-bold tracking-[0.12em]">{joinCode}</p>
            <p className="text-lg">
              Go to {host}
              {orgPath(data.orgSlug, "sign-in")}, sign in, and enter the code.
            </p>
            {c.schedule_note && <p className="text-lg">{c.schedule_note}</p>}
          </div>
        </>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Download
 * ------------------------------------------------------------------------ */

function DownloadTab({ data }: { data: ClassDashboard }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const query = new URLSearchParams({ class: data.cohort.id });
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  const badRange = !!from && !!to && to < from;
  return (
    <Panel className="max-w-2xl space-y-4 p-5">
      <div>
        <h2 className="font-semibold">Class report</h2>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          One row per learner: progress, chapters finished, attended hours, time on task, pre-test, post-test and gain,
          final exam attempts, completion date and certificate code. It opens in Excel or Google Sheets. Journals and
          reflections are never included.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From (optional)" hint="Only learners active in this period. Hours and time count inside it.">
          <input className={inputClass} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To (optional)">
          <input className={inputClass} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
      {badRange && <Notice tone="warn">The end date has to be on or after the start date.</Notice>}
      <a
        href={`/api/network/report/${data.offeringId}?${query.toString()}`}
        download
        aria-disabled={badRange}
        className={buttonClass("primary", "md", badRange ? "pointer-events-none opacity-55" : undefined)}
      >
        <Download className="h-4 w-4" aria-hidden />
        Download CSV
      </a>
      <div className="border-t border-[var(--ff-line-soft)] pt-4">
        <h3 className="font-semibold">To share with a funder or partner</h3>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          The class summary is one page with no names: completion, test gain, attendance, labs, the hands-on check and
          headset jobs, week by week.
          {data.viewerIsAdmin
            ? " The learner file has one row per learner, without emails or birth dates; anyone under 18 is named by first name and last initial."
            : " An admin can also download a file with one row per learner."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`/api/network/class-progress/${data.cohort.id}?format=pdf`} download className={buttonClass("outline", "sm")}>
            <Download className="h-4 w-4" aria-hidden />
            Class summary (PDF)
          </a>
          {data.viewerIsAdmin && (
            <a href={`/api/network/class-progress/${data.cohort.id}?format=csv`} download className={buttonClass("outline", "sm")}>
              <Download className="h-4 w-4" aria-hidden />
              Learner file to share (CSV)
            </a>
          )}
        </div>
      </div>
    </Panel>
  );
}
