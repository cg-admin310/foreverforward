"use client";

// The stockroom: what's here, what's promised to a kid, and what's running low.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DeskReward } from "@/lib/actions/lula-reward-desk";
import { KINDS, kindArt } from "@/lib/lula/rewards";

const free = (r: DeskReward) => r.stock.reduce((n, s) => n + s.qty, 0);
const live = (r: DeskReward) => r.status !== "closed";
export const isLow = (r: DeskReward) => live(r) && free(r) <= r.low_at;
const cash = (c: number) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function sheet(list: DeskReward[]) {
  // A leading = + - or @ would run as a formula in a spreadsheet.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["Reward", "Kind", "Where", "Size", "Free", "Set aside (all sizes)", "Gone out (all sizes)", "Points", "Our value estimate"], ...list.flatMap((r) => (r.stock.length ? r.stock : [{ size: "", qty: 0 }]).map((s) => [r.title, KINDS[r.kind], r.digital ? "Digital" : r.bin, s.size, s.qty, r.aside, r.out, r.points, r.value_cents / 100]))];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `lula-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Inventory({ rewards, row }: { rewards: DeskReward[]; row: (r: DeskReward) => React.ReactNode }) {
  const [show, setShow] = useState<"all" | "low" | "out" | "hidden">("all");
  const [find, setFind] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const on = rewards.filter(live);
  const list = rewards.filter((r) => r.title.toLowerCase().includes(find.toLowerCase()) && (show === "all" ? live(r) : show === "low" ? isLow(r) && free(r) > 0 : show === "out" ? live(r) && free(r) === 0 : r.status !== "open"));
  const sum = (f: (r: DeskReward) => number) => on.reduce((n, r) => n + f(r), 0);
  const tiles: [string, string | number, string][] = [
    ["Free to earn", sum(free), "On the shelf, not promised to anybody"],
    ["Set aside", sum((r) => r.aside), "A kid asked. Still here until it goes out"],
    ["Gone out", rewards.reduce((n, r) => n + r.out, 0), "Shipped, picked up or emailed"],
    ["Worth about", cash(sum((r) => (free(r) + r.aside) * r.value_cents)), "Our own estimate of what's here"],
  ];
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([t, n, about]) => (
          <div key={t} className="ff-light rounded-xl border border-[#CBD2E3] bg-white p-4">
            <dt className="text-sm font-semibold">{t}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{typeof n === "number" ? n.toLocaleString("en-US") : n}</dd>
            <dd className="mt-1 text-xs text-[var(--ff-muted)]">{about}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        {([["all", "Everything"], ["low", `Running low (${on.filter((r) => isLow(r) && free(r) > 0).length})`], ["out", `Out (${on.filter((r) => free(r) === 0).length})`], ["hidden", "Not shown to kids"]] as const).map(([k, name]) => (
          <Button key={k} size="sm" variant={show === k ? "default" : "outline"} aria-pressed={show === k} onClick={() => setShow(k)}>
            {name}
          </Button>
        ))}
        <Input aria-label="Find a reward" placeholder="Find a reward" value={find} onChange={(e) => setFind(e.target.value)} className="ml-auto w-48" />
        <Button size="sm" variant="outline" onClick={() => sheet(rewards)}>
          Download as a spreadsheet
        </Button>
      </div>
      <ul className="space-y-2">
        {list.map((r) => {
          const n = free(r);
          return (
            <li key={r.id} className="ff-light overflow-hidden rounded-xl border border-[#CBD2E3] bg-white">
              <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-2 p-3 text-left hover:bg-[#F5F7FC]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.photo ?? kindArt(r.kind)} alt="" className="h-14 w-14 rounded-lg bg-[#E8EEFB] object-contain" />
                <span className="min-w-44 flex-1">
                  <span className="block font-semibold">{r.title}</span>
                  <span className="block text-sm text-[var(--ff-muted)]">
                    {[r.digital ? "Digital" : r.bin || "No spot written down", `${r.points.toLocaleString("en-US")} points`, r.status !== "open" && (r.status === "draft" ? "not shown yet" : "retired")].filter(Boolean).join(", ")}
                  </span>
                  {r.stock.some((s) => s.size) && (
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {r.stock.filter((s) => s.size).map((s) => (
                        <span key={s.size} className={`rounded px-1.5 py-0.5 text-xs font-semibold ${s.qty ? "bg-[#E8EEFB]" : "bg-[#F3F4F8] text-[var(--ff-muted)] line-through"}`}>
                          {s.size}: {s.qty}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span className="flex gap-6 text-center text-xs text-[var(--ff-muted)]">
                  {([["Free", n], ["Set aside", r.aside], ["Gone out", r.out]] as const).map(([t, x]) => (
                    <span key={t} className="w-14">
                      <span className="block text-xl font-bold tabular-nums text-[#0F1E45]">{x}</span>
                      {t}
                    </span>
                  ))}
                </span>
                <span className={`w-24 rounded-md px-2 py-1 text-center text-xs font-bold ${!live(r) ? "bg-[#F3F4F8]" : n === 0 ? "bg-[#FDE3E0] text-[#8A1F11]" : isLow(r) ? "bg-[#FFF0CC] text-[#6B4700]" : "bg-[#DDF7EC] text-[#0B5239]"}`}>{!live(r) ? "Retired" : n === 0 ? "Out" : isLow(r) ? "Running low" : "Good"}</span>
              </button>
              {open === r.id && <div className="border-t border-[#E3E8F3] p-4">{row(r)}</div>}
            </li>
          );
        })}
        {!list.length && <li className="text-sm text-[var(--ff-muted)]">Nothing here.</li>}
      </ul>
    </div>
  );
}
