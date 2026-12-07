"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ChevronDown,
  Megaphone,
  MessageSquareText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  saveCourse,
  type BuilderData,
  type LessonRow,
} from "@/lib/actions/network/builder";
import type { QuestionInput } from "@/lib/network/course-write";
import { MAX_SPONSOR_SLOTS, normalizeHex, orgPath, topicLabel } from "@/lib/network/constants";
import type { CourseStatus } from "@/lib/network/types";
import { QuestionEditor, toQuestionInput } from "@/components/network/question-editor";
import { Button, Field, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

interface Step {
  /** Stable key for React; real rows also carry their database id. */
  key: string;
  id?: string;
  kind: "segment" | "lesson" | "sponsor";
  title: string;
  body: string;
  lessonId: string | null;
  sponsorId: string | null;
}

type Tab = "path" | "tests" | "details";
type TestKind = "pretest" | "posttest" | "final";

const TESTS: { kind: TestKind; title: string; blurb: string }[] = [
  {
    kind: "pretest",
    title: "Pre-test",
    blurb: "Asked before the first step. Members don't see the answers, so it works as a true starting point.",
  },
  {
    kind: "final",
    title: "Final exam",
    blurb: "Asked after the last step. Members must reach the pass mark to finish, and can retake it.",
  },
  {
    kind: "posttest",
    title: "Post-test",
    blurb: "Asked at the very end. Members see their score next to their pre-test score.",
  },
];

let localKey = 0;
const nextKey = () => `new-${++localKey}`;

export function CourseBuilder({ orgId, slug, data }: { orgId: string; slug: string; data: BuilderData }) {
  const router = useRouter();
  const { course } = data;
  const lessonById = useMemo(() => new Map(data.library.map((l) => [l.id, l])), [data.library]);

  const [tab, setTab] = useState<Tab>("path");
  const [title, setTitle] = useState(course.title);
  const [summary, setSummary] = useState(course.summary ?? "");
  const [audience, setAudience] = useState(course.audience ?? "");
  const [estMinutes, setEstMinutes] = useState(course.est_minutes ? String(course.est_minutes) : "");
  const [passThreshold, setPassThreshold] = useState(String(course.pass_threshold));
  const [isShared, setIsShared] = useState(course.is_shared);
  const [status, setStatus] = useState<CourseStatus>(course.status);
  const [steps, setSteps] = useState<Step[]>(
    // This builder edits standard courses: sections, lessons and sponsor pages.
    data.items
      .filter((it) => it.kind === "segment" || it.kind === "lesson" || it.kind === "sponsor")
      .map((it) => ({
        key: it.id,
        id: it.id,
        kind: it.kind as Step["kind"],
        title: it.title,
        body: it.body ?? "",
        lessonId: it.lesson_id,
        sponsorId: it.kind === "sponsor" && it.sponsor_slot ? (data.slotSponsors[it.sponsor_slot] ?? null) : null,
      }))
  );
  const [tests, setTests] = useState<Record<TestKind, QuestionInput[]>>({
    pretest: data.tests.pretest.map(toQuestionInput),
    posttest: data.tests.posttest.map(toQuestionInput),
    final: data.tests.final.map(toQuestionInput),
  });
  const [openStep, setOpenStep] = useState<string | null>(null);
  const [picker, setPicker] = useState<number | null>(null); // insert position while choosing a lesson
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const touch = () => {
    setDirty(true);
    setMessage(null);
  };
  const change = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    touch();
  };

  const patchStep = (key: string, patch: Partial<Step>) => {
    setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    touch();
  };
  const move = (i: number, delta: number) => {
    setSteps((prev) => {
      const next = [...prev];
      const j = i + delta;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    touch();
  };
  const insert = (at: number, step: Step) => {
    setSteps((prev) => [...prev.slice(0, at), step, ...prev.slice(at)]);
    touch();
  };
  const addSection = (at: number) => {
    const key = nextKey();
    insert(at, { key, kind: "segment", title: "", body: "", lessonId: null, sponsorId: null });
    setOpenStep(key);
  };
  const addLesson = (at: number, lesson: LessonRow) => {
    insert(at, { key: nextKey(), kind: "lesson", title: "", body: "", lessonId: lesson.id, sponsorId: null });
    setPicker(null);
  };
  const sponsorCount = steps.filter((s) => s.kind === "sponsor").length;
  const sponsorById = useMemo(() => new Map(data.sponsors.map((sp) => [sp.id, sp])), [data.sponsors]);
  const addSponsor = (at: number) => {
    if (sponsorCount >= MAX_SPONSOR_SLOTS) return;
    if (data.sponsors.length === 0) {
      setMessage({
        tone: "bad",
        text: data.isAdmin ? "Add a sponsor on the Sponsors page first." : "Ask an admin to add a sponsor on the Sponsors page first.",
      });
      return;
    }
    const used = new Set(steps.map((s) => s.sponsorId));
    const first = data.sponsors.find((sp) => !used.has(sp.id)) ?? null;
    insert(at, { key: nextKey(), kind: "sponsor", title: "", body: "", lessonId: null, sponsorId: first?.id ?? null });
  };
  const addProps = (at: number) => ({
    onSection: () => addSection(at),
    onLesson: () => setPicker(at),
    onSponsor: () => addSponsor(at),
    sponsorsLeft: MAX_SPONSOR_SLOTS - sponsorCount,
  });

  const save = async (nextStatus: CourseStatus = status): Promise<boolean> => {
    setBusy(true);
    setMessage(null);
    const res = await saveCourse(orgId, course.id, {
      title,
      summary,
      audience,
      coverImageUrl: course.cover_image_url,
      estMinutes: estMinutes ? Number(estMinutes) : null,
      passThreshold: Number(passThreshold) || 70,
      isShared,
      status: nextStatus,
      items: steps.map((s) => ({ id: s.id, kind: s.kind, title: s.title, body: s.body, lessonId: s.lessonId, sponsorId: s.sponsorId })),
      tests,
    });
    setBusy(false);
    if (!res.success) {
      setMessage({ tone: "bad", text: res.error ?? "Could not save the course." });
      return false;
    }
    const ids = res.data?.itemIds ?? [];
    setSteps((prev) => prev.map((step, i) => (ids[i] ? { ...step, id: ids[i] } : step)));
    setStatus(nextStatus);
    setDirty(false);
    setMessage({
      tone: "good",
      text:
        nextStatus === "published" && status !== "published"
          ? "Published. Now choose how to offer it to your members on the Courses page."
          : "Saved.",
    });
    router.refresh();
    return true;
  };

  const openLesson = async (lessonId: string | "new") => {
    if (dirty && !(await save())) return;
    const from = encodeURIComponent(orgPath(slug, `manage/courses/${course.id}`));
    router.push(orgPath(slug, `manage/lessons/${lessonId}?from=${from}`));
  };

  const lessonCount = steps.filter((s) => s.kind === "lesson").length;
  const tabs: { id: Tab; label: string }[] = [
    { id: "path", label: `Course path (${steps.length})` },
    { id: "tests", label: "Tests" },
    { id: "details", label: "Details" },
  ];

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <Link
        href={orgPath(slug, "manage/courses")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Courses
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-2xl font-bold tracking-tight hover:border-[#C2CADD] focus:border-[var(--org-ink)] focus:bg-white focus:outline-none sm:text-[28px]"
          value={title}
          onChange={(e) => change(setTitle)(e.target.value)}
          aria-label="Course name"
          maxLength={160}
        />
        <Pill tone={status === "published" ? "good" : status === "archived" ? "warn" : "neutral"}>
          {status === "published" ? "Published" : status === "archived" ? "Archived" : "Draft"}
        </Pill>
      </div>
      {data.enrolledCount > 0 && (
        <p className="mt-1 px-2 text-sm text-[var(--ff-muted)]">
          {data.enrolledCount} learner{data.enrolledCount === 1 ? " is" : "s are"} taking this course. Their progress is kept when
          you edit or reorder steps.
        </p>
      )}

      <div role="tablist" className="mt-6 flex gap-1 border-b border-[#D5DBEA]">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
              tab === t.id
                ? "border-[#0F1E45] text-[#0F1E45]"
                : "border-transparent text-[var(--ff-subtle)] hover:text-[#0F1E45]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "path" && (
        <div className="mt-6">
          <div className="grid gap-3 rounded-xl bg-[#EBEFF8] ff-light p-4 text-sm leading-relaxed text-[#26345F] sm:grid-cols-2">
            <p className="flex gap-2.5">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold text-[#0F1E45]">Sections</span> talk to your audience in your voice:
                their life, their goals, why the next idea matters to them.
              </span>
            </p>
            <p className="flex gap-2.5">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold text-[#0F1E45]">Lessons</span> teach one idea and come from the lesson
                library. Each member can have a lesson rewritten around how they learn.
              </span>
            </p>
          </div>

          <ol className="mt-5">
            {steps.length === 0 && (
              <li className="rounded-xl border border-dashed border-[#C2CADD] px-6 py-10 text-center">
                <p className="font-semibold">Start your course path</p>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ff-muted)]">
                  Most courses open with a section that welcomes your audience, then lead into the first lesson.
                </p>
              </li>
            )}
            {steps.map((step, i) => {
              const lesson = step.lessonId ? lessonById.get(step.lessonId) : undefined;
              const open = openStep === step.key;
              const isLesson = step.kind === "lesson";
              if (step.kind === "sponsor") {
                const sp = step.sponsorId ? sponsorById.get(step.sponsorId) : undefined;
                const taken = new Set(steps.filter((x) => x.key !== step.key).map((x) => x.sponsorId));
                return (
                  <li key={step.key}>
                    <AddBar {...addProps(i)} quiet />
                    <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#C9C5B9] bg-[#FBFAF6] p-3.5 sm:p-4">
                      <div className="flex flex-col items-center gap-0.5">
                        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-[var(--ff-subtle)] hover:bg-black/5 disabled:opacity-25" aria-label="Move up">
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <span className="text-xs tabular-nums text-[var(--ff-subtle)]">{i + 1}</span>
                        <button type="button" onClick={() => move(i, 1)} disabled={i === steps.length - 1} className="rounded p-1 text-[var(--ff-subtle)] hover:bg-black/5 disabled:opacity-25" aria-label="Move down">
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg"
                        style={{ background: normalizeHex(sp?.primary_color ?? "#0F1E45", "#0F1E45") }}
                        aria-hidden
                      >
                        {sp?.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={sp.logo_url} alt="" className="h-full w-full object-contain p-1" />
                        ) : (
                          <Megaphone className="h-5 w-5 text-white" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--ff-subtle)]">Sponsor page</p>
                        <select
                          className={cn(inputClass, "mt-1 py-1.5")}
                          value={step.sponsorId ?? ""}
                          onChange={(e) => patchStep(step.key, { sponsorId: e.target.value || null })}
                          aria-label="Sponsor"
                        >
                          <option value="">Choose a sponsor</option>
                          {data.sponsors.map((o) => (
                            <option key={o.id} value={o.id} disabled={taken.has(o.id)}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSteps((prev) => prev.filter((x) => x.key !== step.key));
                          touch();
                        }}
                        className="rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#A3301F]"
                        aria-label="Remove sponsor page"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              }
              return (
                <li key={step.key}>
                  <AddBar {...addProps(i)} quiet />
                  <div
                    className={cn(
                      "rounded-xl border bg-white ff-light",
                      isLesson ? "border-[#0F1E45]/25" : "border-[#D5DBEA]"
                    )}
                  >
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <div className="flex flex-col items-center gap-0.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => move(i, -1)}
                          disabled={i === 0}
                          className="rounded p-1 text-[var(--ff-subtle)] hover:bg-black/5 disabled:opacity-25"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <span className="text-xs tabular-nums text-[var(--ff-subtle)]">{i + 1}</span>
                        <button
                          type="button"
                          onClick={() => move(i, 1)}
                          disabled={i === steps.length - 1}
                          className="rounded p-1 text-[var(--ff-subtle)] hover:bg-black/5 disabled:opacity-25"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--ff-subtle)]">
                          {isLesson ? (
                            <BookOpen className="h-3.5 w-3.5" aria-hidden />
                          ) : (
                            <MessageSquareText className="h-3.5 w-3.5" aria-hidden />
                          )}
                          {isLesson ? "Lesson" : "Section for your audience"}
                        </p>
                        {isLesson ? (
                          <>
                            <p className="mt-1 font-semibold leading-snug">{lesson?.title ?? "Lesson unavailable"}</p>
                            {lesson && (
                              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ff-muted)]">
                                <span>{topicLabel(lesson.topic)}</span>
                                {lesson.questionCount > 0 && (
                                  <span>
                                    {lesson.questionCount} quiz question{lesson.questionCount === 1 ? "" : "s"}
                                  </span>
                                )}
                                <span>{lesson.owned ? "Your lesson" : `From ${lesson.ownerName ?? "the network"}`}</span>
                                <button
                                  type="button"
                                  onClick={() => openLesson(lesson.id)}
                                  className="font-semibold text-[#0F1E45] underline-offset-4 hover:underline"
                                >
                                  {lesson.owned ? "Edit lesson" : "Read lesson"}
                                </button>
                              </p>
                            )}
                          </>
                        ) : (
                          <>
                            <input
                              className="mt-1 w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-base font-semibold hover:border-[#C2CADD] focus:border-[var(--org-ink)] focus:outline-none"
                              value={step.title}
                              onChange={(e) => patchStep(step.key, { title: e.target.value })}
                              placeholder="Section title"
                              aria-label="Section title"
                              maxLength={160}
                            />
                            {!open && (
                              <button
                                type="button"
                                onClick={() => setOpenStep(step.key)}
                                className="mt-0.5 block w-full truncate px-1.5 text-left text-sm text-[var(--ff-muted)] hover:text-[#0F1E45]"
                              >
                                {step.body.trim() ? step.body.trim().replace(/\s+/g, " ") : "Write this section…"}
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex items-center">
                        {!isLesson && (
                          <button
                            type="button"
                            onClick={() => setOpenStep(open ? null : step.key)}
                            aria-expanded={open}
                            className="rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5"
                            aria-label={open ? "Close section" : "Write section"}
                          >
                            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSteps((prev) => prev.filter((s) => s.key !== step.key));
                            touch();
                          }}
                          className="rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#A3301F]"
                          aria-label="Remove step"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {!isLesson && open && (
                      <div className="border-t border-[#E9EDF6] p-3.5 sm:p-4">
                        <textarea
                          className={cn(inputClass, "min-h-[200px] resize-y leading-relaxed")}
                          value={step.body}
                          onChange={(e) => patchStep(step.key, { body: e.target.value })}
                          placeholder="Talk to your audience here. What's going on in their life that makes the next lesson matter? End by leading into it."
                          aria-label="Section text"
                          autoFocus
                        />
                        <p className="mt-1.5 text-xs text-[var(--ff-subtle)]">
                          Leave a blank line between paragraphs. Wrap words in **two stars** to bold them.
                        </p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <AddBar {...addProps(steps.length)} />

          {picker !== null && (
            <LessonPicker
              library={data.library}
              used={new Set(steps.map((s) => s.lessonId).filter((id): id is string => !!id))}
              onPick={(lesson) => addLesson(picker, lesson)}
              onNew={() => openLesson("new")}
              onClose={() => setPicker(null)}
            />
          )}
        </div>
      )}

      {tab === "tests" && (
        <div className="mt-6 space-y-5">
          <p className="text-[15px] text-[var(--ff-muted)]">
            All three are optional. Leave one empty and members won&apos;t see it. Lesson quizzes are set on each lesson.
          </p>
          {TESTS.map((t) => (
            <Panel key={t.kind} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {t.title}{" "}
                    <span className="font-normal text-[var(--ff-subtle)]">
                      ({tests[t.kind].length} question{tests[t.kind].length === 1 ? "" : "s"})
                    </span>
                  </h2>
                  <p className="mt-1 max-w-xl text-sm text-[var(--ff-muted)]">{t.blurb}</p>
                </div>
                {t.kind === "posttest" && tests.pretest.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTests((prev) => ({ ...prev, posttest: prev.pretest.map((q) => ({ ...q, options: [...q.options] })) }));
                      touch();
                    }}
                  >
                    Use the pre-test questions
                  </Button>
                )}
              </div>
              <div className="mt-4">
                <QuestionEditor
                  questions={tests[t.kind]}
                  onChange={(next) => {
                    setTests((prev) => ({ ...prev, [t.kind]: next }));
                    touch();
                  }}
                />
              </div>
            </Panel>
          ))}
        </div>
      )}

      {tab === "details" && (
        <div className="mt-6 space-y-5">
          <Panel className="space-y-4 p-5 sm:p-6">
            <Field label="Who is this course for?" hint="Shown on the course page, like “Fathers” or “Teens 13-18”.">
              <input
                className={inputClass}
                value={audience}
                onChange={(e) => change(setAudience)(e.target.value)}
                maxLength={80}
              />
            </Field>
            <Field label="Summary" hint="One or two sentences on what members will be able to do afterward.">
              <textarea
                className={cn(inputClass, "min-h-[84px] resize-y")}
                value={summary}
                onChange={(e) => change(setSummary)(e.target.value)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Total minutes" hint="A rough guess is fine.">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  value={estMinutes}
                  onChange={(e) => change(setEstMinutes)(e.target.value)}
                />
              </Field>
              <Field label="Final exam pass mark (%)" hint="Only matters if the course has a final exam.">
                <input
                  className={inputClass}
                  type="number"
                  min={0}
                  max={100}
                  value={passThreshold}
                  onChange={(e) => change(setPassThreshold)(e.target.value)}
                />
              </Field>
            </div>
          </Panel>

          {data.canShare && (
            <Panel className="p-5 sm:p-6">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => change(setIsShared)(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--org-ink)]"
                />
                <span>
                  <span className="block font-semibold">Make this course available to partner organizations</span>
                  <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">
                    Once it&apos;s published, partners can add it to their own members&apos; catalog or copy it to adapt.
                  </span>
                </span>
              </label>
            </Panel>
          )}

          {status !== "draft" && (
            <Panel className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
              <div>
                <p className="font-semibold">{status === "archived" ? "This course is archived" : "Take this course down"}</p>
                <p className="mt-0.5 text-sm text-[var(--ff-muted)]">
                  {status === "archived"
                    ? "Members can't see it. Their progress is saved."
                    : "Archiving hides it from members without deleting anyone's progress."}
                </p>
              </div>
              <Button variant="outline" busy={busy} onClick={() => save(status === "archived" ? "published" : "archived")}>
                {status === "archived" ? "Publish again" : "Archive course"}
              </Button>
            </Panel>
          )}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D5DBEA] bg-white/95 ff-light backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <p className="min-w-0 flex-1 text-sm text-[var(--ff-muted)]">
            {steps.length} step{steps.length === 1 ? "" : "s"}, {lessonCount} lesson{lessonCount === 1 ? "" : "s"}
            {sponsorCount > 0 && `, ${sponsorCount} of ${MAX_SPONSOR_SLOTS} sponsor pages`}
            {dirty && <span className="font-semibold text-[var(--ff-accent)]">. Unsaved changes</span>}
          </p>
          {message && (
            <div className="order-last w-full sm:order-none sm:w-auto">
              <Notice tone={message.tone}>{message.text}</Notice>
            </div>
          )}
          {status === "draft" ? (
            <>
              <Button variant="outline" busy={busy} onClick={() => save("draft")}>
                Save draft
              </Button>
              <Button busy={busy} onClick={() => save("published")}>
                Publish
              </Button>
            </>
          ) : (
            <Button busy={busy} disabled={!dirty} onClick={() => save()}>
              Save changes
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function AddBar({
  onSection,
  onLesson,
  onSponsor,
  sponsorsLeft,
  quiet = false,
}: {
  onSection: () => void;
  onLesson: () => void;
  onSponsor: () => void;
  sponsorsLeft: number;
  quiet?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2",
        quiet
          ? "h-3 opacity-0 transition-[height,opacity] focus-within:h-11 focus-within:opacity-100 hover:h-11 hover:opacity-100"
          : "mt-4"
      )}
    >
      <Button variant="outline" size="sm" onClick={onSection}>
        <Plus className="h-4 w-4" aria-hidden />
        Section
      </Button>
      <Button variant="outline" size="sm" onClick={onLesson}>
        <Plus className="h-4 w-4" aria-hidden />
        Lesson
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={onSponsor}
        disabled={sponsorsLeft <= 0}
        title={sponsorsLeft <= 0 ? "A course can have up to 4 sponsor pages." : undefined}
      >
        <Plus className="h-4 w-4" aria-hidden />
        Sponsor page
      </Button>
    </div>
  );
}

function LessonPicker({
  library,
  used,
  onPick,
  onNew,
  onClose,
}: {
  library: LessonRow[];
  used: Set<string>;
  onPick: (lesson: LessonRow) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const usable = library.filter((l) => l.status === "published");
  const q = query.trim().toLowerCase();
  const shown = q
    ? usable.filter((l) => `${l.title} ${l.summary ?? ""} ${topicLabel(l.topic)}`.toLowerCase().includes(q))
    : usable;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a lesson"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-t-2xl bg-white ff-light sm:rounded-2xl">
        <div className="border-b border-[#D5DBEA] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Add a lesson</h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ff-subtle)]" aria-hidden />
            <input
              className={cn(inputClass, "pl-9")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons"
              aria-label="Search lessons"
              autoFocus
            />
          </div>
        </div>
        <ul className="flex-1 divide-y divide-[#E9EDF6] overflow-y-auto">
          {shown.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => onPick(l)}
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-[#F0F3FA] sm:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{l.title}</span>
                  {l.summary && <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">{l.summary}</span>}
                  <span className="mt-1 block text-xs text-[var(--ff-subtle)]">
                    {topicLabel(l.topic)}, {l.owned ? "your lesson" : `from ${l.ownerName ?? "the network"}`}
                  </span>
                </span>
                {used.has(l.id) && <Pill>In this course</Pill>}
              </button>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-[var(--ff-muted)]">
              {usable.length === 0 ? "There are no lessons in your library yet." : "No lessons match that search."}
            </li>
          )}
        </ul>
        <div className="border-t border-[#D5DBEA] p-4 sm:p-5">
          <Button variant="primary" className="w-full" onClick={onNew}>
            <Plus className="h-4 w-4" aria-hidden />
            Write a new lesson
          </Button>
        </div>
      </div>
    </div>
  );
}
