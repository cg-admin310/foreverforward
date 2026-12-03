"use client";

// The sign-up table as a real HTML table: sortable headers (with aria-sort),
// filter chips as toggle buttons, and the filing cabinet as a button. Same
// rows, same sorts and filters as the wall screen in 3D.

import { Archive, ArrowDown, ArrowUp, ArrowUpDown, Check } from "lucide-react";
import { COLUMNS, FILTERS, ROWS, shortDate, type Row } from "./model";
import { COPY } from "./copy";
import type { TableViewProps } from "./index";

export function cellText(r: Row, col: (typeof COLUMNS)[number]["id"]): string {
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
  sort,
  filters,
  visible,
  cabinetOpen,
  locked,
  filterHeld,
  palette,
  onSort,
  onFilter,
  onCabinet,
  showCabinet,
}: TableViewProps & { showCabinet: boolean }) {
  return (
    <div className="space-y-3 p-3 sm:p-4" style={{ background: palette.bg }}>
      <div role="group" aria-label={COPY.flat.filtersLabel} className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold" style={{ color: palette.muted }}>
          {COPY.table.filter}
        </span>
        {FILTERS.map((f) => {
          const on = !!filters[f.id];
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              disabled={locked || (!on && filterHeld)}
              onClick={() => onFilter(f.id)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: on ? palette.signal : palette.line,
                background: on ? palette.signal : "transparent",
                color: on ? palette.bg : palette.text,
                outlineColor: palette.signal,
              }}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {COPY.filters[f.id]}
            </button>
          );
        })}
        {filterHeld && (
          <span className="text-sm" style={{ color: palette.muted }}>
            {COPY.flat.predictFirst}
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border" style={{ borderColor: palette.line, background: palette.panel }}>
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <caption className="px-3 pb-1 pt-3 text-left" style={{ color: palette.text }}>
            <span className="font-bold">{COPY.table.name}</span>{" "}
            <span className="font-normal" style={{ color: palette.muted }}>
              {COPY.table.todayLong} {COPY.table.showing(visible.length, ROWS.length)}.
            </span>
          </caption>
          <thead>
            <tr style={{ borderBottom: `1px solid ${palette.line}` }}>
              {COLUMNS.map((c) => {
                const on = sort?.col === c.id;
                const words = on && sort ? COPY.sortWords[c.type][sort.dir] : "";
                const Icon = !on ? ArrowUpDown : sort?.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.id} scope="col" aria-sort={on ? (sort?.dir === "asc" ? "ascending" : "descending") : "none"} className="p-0">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onSort(c.id)}
                      aria-label={COPY.flat.sortButton(COPY.columns[c.id], COPY.types[c.type], on ? COPY.flat.sortedState(words) : COPY.flat.notSorted)}
                      className="flex w-full items-center gap-1.5 px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed"
                      style={{ color: on ? palette.signal : palette.text, outlineColor: palette.signal }}
                    >
                      <span>
                        <span className="block font-bold">{COPY.columns[c.id]}</span>
                        <span className="block text-[11px] font-medium" style={{ color: palette.muted }}>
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
                {COLUMNS.map((c) =>
                  c.id === "name" ? (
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
                <td colSpan={COLUMNS.length} className="px-3 py-4 text-center" style={{ color: palette.muted }}>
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
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2"
          style={{ borderColor: palette.line, color: palette.text, outlineColor: palette.signal }}
        >
          <Archive className="h-4 w-4" aria-hidden />
          {cabinetOpen ? COPY.toolbar.closeOldWay : COPY.toolbar.oldWay}
        </button>
      )}
    </div>
  );
}
