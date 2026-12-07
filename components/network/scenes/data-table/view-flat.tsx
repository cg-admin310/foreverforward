"use client";

// The sign-up table as a real HTML table: the query it's answering written
// out above it, sortable headers (with aria-sort) for the columns the
// question shows, and the filing cabinet as a button. Same rows and the same
// question as the wall screen in 3D; the question itself is built in the side
// panel, with ordinary form controls.

import { Archive, ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { COLUMNS, ROWS, shortDate, type ColumnId, type Row } from "./model";
import { COPY } from "./copy";
import type { TableViewProps } from "./index";

export function cellText(r: Row, col: ColumnId): string {
  switch (col) {
    case "age":
      return String(r.age);
    case "signed":
      return shortDate(r.signed);
    case "paid":
      return r.paid ? COPY.table.yes : COPY.table.no;
    default:
      return r[col];
  }
}

export function TableFlat({
  query,
  sql,
  visible,
  cabinetOpen,
  locked,
  hud,
  palette,
  onSort,
  onCabinet,
  showCabinet,
}: TableViewProps & { showCabinet: boolean }) {
  const { sort } = query;
  const cols = COLUMNS.filter((c) => query.show.includes(c.id));
  return (
    <div className="space-y-3 p-3 sm:p-4" style={{ background: palette.bg }}>
      {/* While a challenge runs, its clock sits over the top-right corner. On a phone the query goes under
          it (the full width is worth more than the height); on a wider screen it keeps clear beside it. */}
      <figure
        className={`rounded-xl border px-3 py-2 ${hud ? "mt-[136px] sm:mr-[176px] sm:mt-0" : ""}`}
        style={{ borderColor: palette.line, background: palette.panel }}
      >
        <figcaption className="text-xs font-semibold" style={{ color: palette.muted }}>
          {COPY.table.query}
        </figcaption>
        <code className="mt-0.5 block break-words font-mono text-[13px] leading-relaxed" style={{ color: palette.signal }}>
          {sql}
        </code>
      </figure>

      <div className="overflow-x-auto rounded-xl border" style={{ borderColor: palette.line, background: palette.panel }}>
        <table className="w-full min-w-[320px] border-collapse text-left text-sm">
          <caption className="px-3 pb-1 pt-3 text-left" style={{ color: palette.text }}>
            <span className="font-bold">{COPY.table.name}</span>{" "}
            <span className="font-normal" style={{ color: palette.muted }}>
              {COPY.table.todayLong} {COPY.table.showing(visible.length, ROWS.length)}.{locked ? "" : ` ${COPY.stage.tapToSort}.`}
            </span>
          </caption>
          <thead>
            <tr style={{ borderBottom: `1px solid ${palette.line}` }}>
              {cols.map((c) => {
                const on = sort?.col === c.id;
                const words = on && sort ? COPY.orderWords[c.id][sort.dir] : "";
                const Icon = !on ? ArrowUpDown : sort?.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.id} scope="col" aria-sort={on ? (sort?.dir === "asc" ? "ascending" : "descending") : "none"} className="p-0">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onSort(c.id)}
                      aria-label={COPY.flat.sortButton(COPY.columns[c.id], COPY.types[c.type], on ? COPY.flat.sortedState(words) : COPY.flat.notSorted)}
                      className="flex w-full items-center gap-1.5 px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-11"
                      style={{ color: on ? palette.signal : palette.text, outlineColor: palette.signal }}
                    >
                      <span>
                        <span className="block font-bold">{COPY.columns[c.id]}</span>
                        <span className="block text-xs font-medium" style={{ color: palette.muted }}>
                          {COPY.types[c.type]}
                        </span>
                      </span>
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden style={{ opacity: on ? 1 : 0.5 }} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => (
              <tr key={r.id} style={{ background: i % 2 ? "transparent" : palette.raised }}>
                {cols.map((c, k) =>
                  k === 0 ? (
                    <th key={c.id} scope="row" className="px-3 py-1.5 font-semibold" style={{ color: palette.text }}>
                      {cellText(r, c.id)}
                    </th>
                  ) : (
                    <td key={c.id} className={`px-3 py-1.5 ${c.type === "number" || c.type === "date" ? "tabular-nums" : ""}`} style={{ color: palette.text }}>
                      {cellText(r, c.id)}
                    </td>
                  )
                )}
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={cols.length} className="px-3 py-4 text-center" style={{ color: palette.muted }}>
                  {COPY.table.none}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showCabinet && (
        <button
          type="button"
          aria-pressed={cabinetOpen}
          onClick={onCabinet}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 [@media(pointer:coarse)]:min-h-11"
          style={{ borderColor: palette.line, color: palette.text, outlineColor: palette.signal }}
        >
          <Archive className="h-4 w-4" aria-hidden />
          {cabinetOpen ? COPY.toolbar.closeOldWay : COPY.toolbar.oldWay}
        </button>
      )}
    </div>
  );
}
