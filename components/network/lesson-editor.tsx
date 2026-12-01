"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Pencil, Plus, X } from "lucide-react";
import {
  deleteLesson,
  saveLesson,
  type LessonDetail,
} from "@/lib/actions/network/builder";
import type { QuestionInput } from "@/lib/network/course-write";
import { LESSON_TOPICS, orgPath } from "@/lib/network/constants";
import { Markdown } from "@/components/network/markdown";
import { QuestionEditor, toQuestionInput } from "@/components/network/question-editor";
import { Button, Field, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const STARTER = `## Start with why it matters

Open with something the learner already cares about, then name the idea. Put each **key term** in bold the first time, with a plain definition right there.

## Explain the idea

Short paragraphs. Everyday words. One idea at a time.

## Remember this

- The first thing they should walk away with
- The second thing
`;

export function LessonEditor({
  orgId,
  slug,
  detail,
  returnTo,
  canShare,
}: {
  orgId: string;
  slug: string;
  detail: LessonDetail | null;
  returnTo?: string;
  canShare: boolean;
}) {
  const router = useRouter();
  const lesson = detail?.lesson;
  const readOnly = !!detail && !detail.owned;
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [topic, setTopic] = useState(lesson?.topic ?? "general");
  const [summary, setSummary] = useState(lesson?.summary ?? "");
  const [body, setBody] = useState(lesson?.body ?? STARTER);
  const [keyPoints, setKeyPoints] = useState<string[]>(lesson?.key_points?.length ? lesson.key_points : [""]);
  const [estMinutes, setEstMinutes] = useState(lesson?.est_minutes ? String(lesson.est_minutes) : "");
  const [isShared, setIsShared] = useState(lesson?.is_shared ?? false);
  const [questions, setQuestions] = useState<QuestionInput[]>((detail?.questions ?? []).map(toQuestionInput));
  const [preview, setPreview] = useState(readOnly);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const back = returnTo ?? orgPath(slug, "manage/lessons");

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const res = await saveLesson(orgId, {
      id: lesson?.id,
      title,
      topic,
      summary,
      body,
      keyPoints,
      estMinutes: estMinutes ? Number(estMinutes) : null,
      isShared,
      status: "published",
      questions,
    });
    setBusy(false);
    if (!res.success || !res.data) {
      setMessage({ tone: "bad", text: res.error ?? "Could not save the lesson." });
      return;
    }
    if (!lesson) {
      const target = orgPath(slug, `manage/lessons/${res.data.id}`);
      router.replace(returnTo ? `${target}?from=${encodeURIComponent(returnTo)}` : target);
      router.refresh();
      return;
    }
    setMessage({ tone: "good", text: "Saved." });
    router.refresh();
  };

  const remove = async () => {
    if (!lesson) return;
    setBusy(true);
    const res = await deleteLesson(orgId, lesson.id);
    setBusy(false);
    if (!res.success) {
      setMessage({ tone: "bad", text: res.error ?? "Could not delete the lesson." });
      setConfirmDelete(false);
      return;
    }
    router.push(orgPath(slug, "manage/lessons"));
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {returnTo ? "Back to the course" : "Lesson library"}
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
            {readOnly ? lesson?.title : lesson ? "Edit lesson" : "New lesson"}
          </h1>
          <p className="mt-1.5 max-w-xl text-[15px] text-[var(--ff-muted)]">
            {readOnly
              ? "This lesson is shared with the network. You can use it in your courses, but only its owner can change it."
              : "A lesson teaches one idea to anyone. Don't write it for a particular audience: your course's sections do that, and members can have the lesson rewritten around what they know."}
          </p>
        </div>
        {readOnly && <Pill>Read only</Pill>}
      </div>

      <fieldset disabled={readOnly} className="space-y-6">
        <Panel className="space-y-4 p-5 sm:p-6">
          <Field label="Lesson title">
            <input
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="How Your Home Gets Online"
              maxLength={160}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <Field label="Topic">
              <select className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)}>
                {LESSON_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Minutes to read">
              <input
                className={inputClass}
                type="number"
                min={1}
                max={120}
                value={estMinutes}
                onChange={(e) => setEstMinutes(e.target.value)}
                placeholder="8"
              />
            </Field>
          </div>
          <Field label="One-line summary">
            <input
              className={inputClass}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What the modem, the router, and Wi-Fi each actually do."
              maxLength={200}
            />
          </Field>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-semibold">The lesson</h2>
            {!readOnly && (
              <Button variant="ghost" size="sm" onClick={() => setPreview((v) => !v)}>
                {preview ? <Pencil className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                {preview ? "Keep writing" : "See how it looks"}
              </Button>
            )}
          </div>
          {preview ? (
            <div className="rounded-lg border border-[#E9EDF6] bg-[#FDFCF9] p-5">
              <Markdown text={body} />
            </div>
          ) : (
            <>
              <textarea
                className={cn(inputClass, "min-h-[420px] resize-y font-mono text-[14px] leading-relaxed")}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                aria-label="Lesson text"
              />
              <p className="mt-2 text-xs leading-relaxed text-[var(--ff-subtle)]">
                Formatting: start a line with <code>## </code> for a heading or <code>- </code> for a bullet, and wrap
                a key term in <code>**two stars**</code> to bold it.
              </p>
            </>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="font-semibold">What every version must teach</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">
            When a member has this lesson rewritten for them, these points are guaranteed to stay. Keep them short
            and factual.
          </p>
          <div className="mt-4 space-y-2">
            {keyPoints.map((point, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={cn(inputClass, "py-2")}
                  value={point}
                  onChange={(e) => setKeyPoints(keyPoints.map((p, n) => (n === i ? e.target.value : p)))}
                  placeholder="The router shares one internet connection with every device in the home."
                  aria-label={`Key point ${i + 1}`}
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setKeyPoints(keyPoints.filter((_, n) => n !== i))}
                    className="rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5"
                    aria-label={`Remove key point ${i + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!readOnly && keyPoints.length < 12 && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setKeyPoints([...keyPoints, ""])}>
              <Plus className="h-4 w-4" aria-hidden />
              Add a point
            </Button>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="font-semibold">Lesson quiz</h2>
          <p className="mb-4 mt-1 text-sm text-[var(--ff-muted)]">
            Optional. A few ungraded questions at the end of the lesson so members can check themselves.
          </p>
          <QuestionEditor
            questions={questions}
            onChange={setQuestions}
            disabled={readOnly}
            emptyHint="No quiz on this lesson. Members just read and continue."
          />
        </Panel>

        {canShare && !readOnly && (
          <Panel className="p-5 sm:p-6">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={isShared}
                onChange={(e) => setIsShared(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--org-ink)]"
              />
              <span>
                <span className="block font-semibold">Share with partner organizations</span>
                <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">
                  Partners can put this lesson in their own courses. They can&apos;t change it.
                </span>
              </span>
            </label>
          </Panel>
        )}
      </fieldset>

      {!readOnly && (
        <div className="sticky bottom-0 -mx-4 mt-6 border-t border-[#D5DBEA] bg-[#F5F7FC]/95 ff-light px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
          {message && (
            <div className="mb-3">
              <Notice tone={message.tone}>{message.text}</Notice>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {lesson ? (
              confirmDelete ? (
                <span className="flex items-center gap-2 text-sm">
                  Delete this lesson for good?
                  <Button variant="danger" size="sm" onClick={remove} busy={busy}>
                    Delete
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    Keep it
                  </Button>
                </span>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
                  Delete lesson
                </Button>
              )
            ) : (
              <span />
            )}
            <Button onClick={save} busy={busy} size="lg">
              Save lesson
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
