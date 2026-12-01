"use client";

import { Plus, Trash2 } from "lucide-react";
import type { QuestionInput } from "@/lib/network/course-write";
import { Button, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

export const blankQuestion = (): QuestionInput => ({
  prompt: "",
  options: ["", "", "", ""],
  correct_index: 0,
  explanation: "",
});

export function toQuestionInput(q: {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
}): QuestionInput {
  return {
    prompt: q.prompt,
    options: [...q.options],
    correct_index: q.correct_index,
    explanation: q.explanation ?? "",
  };
}

/** Multiple-choice questions: type the question, type the answers, tick the right one. */
export function QuestionEditor({
  questions,
  onChange,
  disabled = false,
  addLabel = "Add a question",
  emptyHint,
}: {
  questions: QuestionInput[];
  onChange: (next: QuestionInput[]) => void;
  disabled?: boolean;
  addLabel?: string;
  emptyHint?: string;
}) {
  const patch = (i: number, change: Partial<QuestionInput>) =>
    onChange(questions.map((q, n) => (n === i ? { ...q, ...change } : q)));

  return (
    <div className="space-y-4">
      {questions.length === 0 && emptyHint && <p className="text-sm text-[var(--ff-muted)]">{emptyHint}</p>}
      {questions.map((q, i) => (
        <fieldset key={i} disabled={disabled} className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-4">
          <div className="flex items-start gap-3">
            <legend className="float-left pt-2.5 text-sm font-semibold tabular-nums text-[var(--ff-subtle)]">{i + 1}.</legend>
            <textarea
              className={cn(inputClass, "min-h-[44px] resize-y")}
              rows={1}
              value={q.prompt}
              onChange={(e) => patch(i, { prompt: e.target.value })}
              placeholder="Ask the question"
              aria-label={`Question ${i + 1}`}
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => onChange(questions.filter((_, n) => n !== i))}
                className="mt-1 rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#A3301F]"
                aria-label={`Remove question ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-3 space-y-2 pl-7">
            {q.options.map((option, o) => (
              <div key={o} className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name={`correct-${i}`}
                  checked={q.correct_index === o}
                  onChange={() => patch(i, { correct_index: o })}
                  className="h-4 w-4 shrink-0 accent-[#2F7A36]"
                  aria-label={`Answer ${o + 1} is correct`}
                  title="Mark as the right answer"
                />
                <input
                  className={cn(inputClass, "py-2", q.correct_index === o && option.trim() && "border-[#8BC08F] bg-[#F4FAF3]")}
                  value={option}
                  onChange={(e) => patch(i, { options: q.options.map((x, n) => (n === o ? e.target.value : x)) })}
                  placeholder={o < 2 ? `Answer ${o + 1}` : `Answer ${o + 1} (optional)`}
                  aria-label={`Answer ${o + 1}`}
                />
              </div>
            ))}
            <p className="text-xs text-[var(--ff-subtle)]">Select the circle next to the right answer.</p>
            <input
              className={cn(inputClass, "py-2")}
              value={q.explanation ?? ""}
              onChange={(e) => patch(i, { explanation: e.target.value })}
              placeholder="Why that's right, in one sentence (shown after they answer)"
              aria-label="Explanation"
            />
          </div>
        </fieldset>
      ))}
      {!disabled && (
        <Button variant="outline" size="sm" onClick={() => onChange([...questions, blankQuestion()])}>
          <Plus className="h-4 w-4" aria-hidden />
          {addLabel}
        </Button>
      )}
    </div>
  );
}
