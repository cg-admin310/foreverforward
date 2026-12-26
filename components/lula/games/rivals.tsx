"use client";

import { useEffect, useState } from "react";
import type { Race } from "./types";

/** How your friends are doing, while you play. */
export function Rivals({ race, unit }: { race: Race; unit: string }) {
  const [rows, setRows] = useState<{ id: string; name: string; dist: number }[]>([]);
  useEffect(() => {
    const id = setInterval(() => setRows([...race.rivals()].sort((a, b) => b.dist - a.dist)), 400);
    return () => clearInterval(id);
  }, [race]);
  return (
    <ul className="pointer-events-none absolute right-3 top-3 space-y-1 text-right text-sm font-bold">
      {rows.map((r) => (
        <li key={r.id} className="rounded-md bg-[#0A1533]/75 px-2.5 py-1">
          {r.name} <span className="tabular-nums text-[var(--gold)]">{Math.round(r.dist)} {unit}</span>
        </li>
      ))}
    </ul>
  );
}
