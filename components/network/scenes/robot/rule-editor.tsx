"use client";

// The robot's program: up to four "when this, do that" rules checked top to
// bottom, then a default. Plain selects, so it works the same with a mouse,
// a keyboard or a screen reader, in either view. A new rule starts with
// nothing chosen: picking the sensor and the action is the learner's job.

import { ArrowUp, Plus, X } from "lucide-react";
import type { ScenePalette } from "../theme";
import { COPY } from "./copy";
import { ACTIONS, CONDITIONS, MAX_RULES, type ActionId, type ConditionId, type Program, type Rule } from "./model";

export function RuleEditor({
  program,
  firing,
  disabled,
  palette,
  onChange,
}: {
  program: Program;
  /** The rule firing right now (-1 for "otherwise"), or null when not running. */
  firing: number | null;
  disabled: boolean;
  palette: ScenePalette;
  onChange: (next: Program) => void;
}) {
  const selectStyle: React.CSSProperties = {
    background: palette.raised,
    color: palette.text,
    borderColor: palette.line,
  };
  const selectClass = "w-full min-w-0 rounded-md border px-2 py-1.5 text-sm disabled:opacity-60 [@media(pointer:coarse)]:min-h-11";
  // 44px on a touchscreen: these sit close together.
  const iconClass =
    "inline-flex items-center justify-center rounded p-1 disabled:opacity-30 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11";

  const setRule = (i: number, patch: Partial<Rule>) =>
    onChange({ ...program, rules: program.rules.map((r, k) => (k === i ? { ...r, ...patch } : r)) });
  const remove = (i: number) => onChange({ ...program, rules: program.rules.filter((_, k) => k !== i) });
  const moveUp = (i: number) => {
    if (i === 0) return;
    const rules = [...program.rules];
    [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]];
    onChange({ ...program, rules });
  };
  const add = () => {
    if (program.rules.length >= MAX_RULES) return;
    onChange({ ...program, rules: [...program.rules, { when: null, then: null }] });
  };

  const rowStyle = (on: boolean): React.CSSProperties => ({
    borderColor: on ? palette.signal : palette.line,
    background: on ? palette.raised : "transparent",
  });

  return (
    <div>
      <p className="mb-2 text-sm font-semibold" style={{ color: palette.muted }}>
        {COPY.editor.heading}
      </p>
      <ol className="space-y-2">
        {program.rules.map((r, i) => (
          <li key={i} className="rounded-lg border p-2" style={rowStyle(firing === i)}>
            <div className="mb-1.5 flex items-center gap-1">
              <span className="text-xs font-semibold" style={{ color: firing === i ? palette.signal : palette.muted }}>
                {firing === i && <span aria-hidden>▶ </span>}
                {COPY.editor.rule(i + 1)}
                {firing === i ? COPY.editor.runningNow : ""}
              </span>
              <span className="ml-auto flex gap-1">
                <button
                  type="button"
                  onClick={() => moveUp(i)}
                  disabled={disabled || i === 0}
                  aria-label={COPY.editor.moveUp(i + 1)}
                  className={iconClass}
                  style={{ color: palette.muted }}
                >
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  disabled={disabled}
                  aria-label={COPY.editor.remove(i + 1)}
                  className={iconClass}
                  style={{ color: palette.muted }}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </span>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 text-sm">
              <label htmlFor={`rule-${i}-when`} style={{ color: palette.text }}>
                {COPY.editor.when}
              </label>
              <select
                id={`rule-${i}-when`}
                aria-describedby={r.when ? `rule-${i}-help` : undefined}
                value={r.when ?? ""}
                disabled={disabled}
                onChange={(e) => setRule(i, { when: (e.target.value || null) as ConditionId | null })}
                className={selectClass}
                style={selectStyle}
              >
                <option value="" disabled>
                  {COPY.editor.choose}
                </option>
                {CONDITIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {r.when && (
                <p id={`rule-${i}-help`} className="col-start-2 text-xs leading-snug" style={{ color: palette.muted }}>
                  {COPY.conditions[r.when].help}
                </p>
              )}
              <label htmlFor={`rule-${i}-then`} style={{ color: palette.text }}>
                {COPY.editor.then}
              </label>
              <select
                id={`rule-${i}-then`}
                value={r.then ?? ""}
                disabled={disabled}
                onChange={(e) => setRule(i, { then: (e.target.value || null) as ActionId | null })}
                className={selectClass}
                style={selectStyle}
              >
                <option value="" disabled>
                  {COPY.editor.choose}
                </option>
                {ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            {(r.when === null || r.then === null) && (
              <p className="mt-1.5 text-xs" style={{ color: palette.muted }}>
                {COPY.editor.unfinished}
              </p>
            )}
          </li>
        ))}
        <li className="rounded-lg border p-2" style={rowStyle(firing === -1)}>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 text-sm">
            <label htmlFor="rule-otherwise" style={{ color: firing === -1 ? palette.signal : palette.text }}>
              {firing === -1 && <span aria-hidden>▶ </span>}
              {COPY.editor.otherwise}
            </label>
            <select
              id="rule-otherwise"
              value={program.otherwise}
              disabled={disabled}
              onChange={(e) => onChange({ ...program, otherwise: e.target.value as ActionId })}
              className={selectClass}
              style={selectStyle}
            >
              {ACTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </li>
      </ol>
      <button
        type="button"
        onClick={add}
        disabled={disabled || program.rules.length >= MAX_RULES}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 [@media(pointer:coarse)]:min-h-11"
        style={{ borderColor: palette.line, color: palette.text }}
      >
        <Plus className="h-4 w-4" aria-hidden />
        {program.rules.length >= MAX_RULES ? COPY.editor.full(MAX_RULES) : COPY.editor.add}
      </button>
    </div>
  );
}
