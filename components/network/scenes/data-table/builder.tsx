"use client";

// The question builder: the learner puts a question together from parts
// (which columns to show, up to two conditions, a sort, how many rows to
// keep) and sees it read back in plain English and as the line of SQL a
// database would run. Ordinary buttons and selects, so it works the same
// from a keyboard or a screen reader, beside either view.

import { useId } from "react";
import { Check, Plus, X } from "lucide-react";
import type { ScenePalette } from "../theme";
import {
  COLUMNS,
  LIMITS,
  MAX_CONDITIONS,
  OPS_FOR,
  column,
  conditionOn,
  nextCondition,
  sqlOf,
  valuesFor,
  type ColumnId,
  type Condition,
  type Op,
  type Query,
  type SortDir,
} from "./model";
import { COPY } from "./copy";

const B = COPY.builder;

export function QueryBuilder({
  palette,
  query,
  onChange,
  disabled = false,
  secondHeld = false,
}: {
  palette: ScenePalette;
  query: Query;
  onChange: (next: Query) => void;
  disabled?: boolean;
  /** True while a second condition waits for the learner's prediction. */
  secondHeld?: boolean;
}) {
  const id = useId();
  const selectStyle: React.CSSProperties = {
    borderColor: palette.line,
    background: palette.bg,
    color: palette.text,
    outlineColor: palette.signal,
    colorScheme: "dark",
  };
  const selectClass =
    "min-w-0 rounded-md border px-2 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11";

  const toggleColumn = (col: ColumnId) => {
    const on = query.show.includes(col);
    if (on && query.show.length === 1) return;
    const show = COLUMNS.map((c) => c.id).filter((c) => (c === col ? !on : query.show.includes(c)));
    onChange({ ...query, show });
  };

  const setCondition = (i: number, c: Condition) => onChange({ ...query, where: query.where.map((w, k) => (k === i ? c : w)) });
  const removeCondition = (i: number) => onChange({ ...query, where: query.where.filter((_, k) => k !== i) });
  const addCondition = () => {
    if (query.where.length >= MAX_CONDITIONS || secondHeld) return;
    onChange({ ...query, where: [...query.where, nextCondition(query.where)] });
  };

  const sortValue = query.sort ? `${query.sort.col}:${query.sort.dir}` : "";
  const setSort = (v: string) => {
    if (!v) return onChange({ ...query, sort: null });
    const [col, dir] = v.split(":") as [ColumnId, SortDir];
    onChange({ ...query, sort: { col, dir } });
  };

  const label = (text: string) => (
    <span className="block text-xs font-bold uppercase tracking-wide" style={{ color: palette.muted }}>
      {text}
    </span>
  );

  return (
    <div className="space-y-3 rounded-xl border p-3" style={{ borderColor: palette.line, background: palette.raised }}>
      <p className="text-[15px] font-bold" style={{ color: palette.text }}>
        {B.heading}
      </p>

      {/* SELECT */}
      <div role="group" aria-label={B.show} className="space-y-1.5">
        {label(B.show)}
        <div className="flex flex-wrap gap-1.5">
          {COLUMNS.map((c) => {
            const on = query.show.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                disabled={disabled || (on && query.show.length === 1)}
                onClick={() => toggleColumn(c.id)}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60 [@media(pointer:coarse)]:min-h-11"
                style={{
                  borderColor: on ? palette.signal : palette.line,
                  background: on ? palette.signal : "transparent",
                  color: on ? palette.bg : palette.text,
                  outlineColor: palette.signal,
                }}
              >
                {/* A tick as well as the fill, so the state never rests on color alone */}
                {on && <Check className="h-3.5 w-3.5" aria-hidden />}
                {COPY.columns[c.id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* WHERE */}
      <div className="space-y-1.5">
        {label(B.where)}
        {query.where.length === 0 && (
          <p className="text-sm" style={{ color: palette.muted }}>
            {B.noConditions}
          </p>
        )}
        {query.where.map((c, i) => {
          const type = column(c.col).type;
          return (
            <div key={i}>
              {i > 0 && (
                <p className="py-0.5 text-xs font-bold uppercase" style={{ color: palette.signal }}>
                  {B.and}
                </p>
              )}
              <div role="group" aria-label={B.conditionLabel(i + 1)} className="space-y-1.5 rounded-lg border p-2" style={{ borderColor: palette.line }}>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label={B.columnLabel(i + 1)}
                    value={c.col}
                    disabled={disabled}
                    onChange={(e) => setCondition(i, conditionOn(e.target.value as ColumnId))}
                    className={`${selectClass} flex-1`}
                    style={selectStyle}
                  >
                    {COLUMNS.map((col) => (
                      <option key={col.id} value={col.id}>
                        {COPY.columns[col.id]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={B.opLabel(i + 1)}
                    value={c.op}
                    disabled={disabled || OPS_FOR[type].length === 1}
                    onChange={(e) => setCondition(i, { ...c, op: e.target.value as Op })}
                    className={`${selectClass} flex-1`}
                    style={selectStyle}
                  >
                    {OPS_FOR[type].map((op) => (
                      <option key={op} value={op}>
                        {B.ops[op]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={B.removeCondition(i + 1)}
                    disabled={disabled}
                    onClick={() => removeCondition(i)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border focus-visible:outline focus-visible:outline-2 disabled:opacity-50 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                    style={{ color: palette.text, borderColor: palette.line, outlineColor: palette.signal }}
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <select
                  aria-label={B.valueLabel(i + 1)}
                  value={c.value}
                  disabled={disabled}
                  onChange={(e) => setCondition(i, { ...c, value: e.target.value })}
                  className={`${selectClass} w-full`}
                  style={selectStyle}
                >
                  {valuesFor(c.col).map((v) => (
                    <option key={v} value={v}>
                      {B.value(c.col, v)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
        {query.where.length < MAX_CONDITIONS && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={addCondition}
              disabled={disabled || secondHeld}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
              style={{ borderColor: palette.line, color: palette.text, outlineColor: palette.signal }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              {B.addCondition}
            </button>
            {secondHeld && !disabled && (
              <p className="text-sm font-semibold" style={{ color: palette.signal }}>
                {B.predictFirst}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ORDER BY and LIMIT */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
        <label htmlFor={`${id}-sort`}>{label(B.sort)}</label>
        <select id={`${id}-sort`} value={sortValue} disabled={disabled} onChange={(e) => setSort(e.target.value)} className={selectClass} style={selectStyle}>
          <option value="">{B.noSort}</option>
          {COLUMNS.flatMap((c) =>
            (["asc", "desc"] as const).map((dir) => (
              <option key={`${c.id}:${dir}`} value={`${c.id}:${dir}`}>
                {B.sortOption(c.id, dir)}
              </option>
            ))
          )}
        </select>
        <label htmlFor={`${id}-keep`}>{label(B.keep)}</label>
        <select
          id={`${id}-keep`}
          value={query.limit ?? ""}
          disabled={disabled}
          onChange={(e) => onChange({ ...query, limit: e.target.value ? Number(e.target.value) : null })}
          className={selectClass}
          style={selectStyle}
        >
          <option value="">{B.everyRow}</option>
          {LIMITS.map((n) => (
            <option key={n} value={n}>
              {B.firstN(n)}
            </option>
          ))}
        </select>
      </div>

      {/* The question, read back */}
      <div className="space-y-1.5 border-t pt-2.5" style={{ borderColor: palette.line }}>
        <p className="sr-only">{B.inWords}</p>
        <p className="text-[15px] font-semibold leading-snug" style={{ color: palette.text }}>
          {B.sentence(query)}
        </p>
        <p className="text-xs font-semibold" style={{ color: palette.muted }}>
          {B.inSql}
        </p>
        <code className="block break-words font-mono text-[13px] leading-relaxed" style={{ color: palette.signal }}>
          {sqlOf(query)}
        </code>
      </div>
    </div>
  );
}
