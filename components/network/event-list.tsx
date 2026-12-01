"use client";

import { MapPin } from "lucide-react";
import type { NetEvent } from "@/lib/network/types";

/** Dates are formatted in the viewer's own timezone, so this renders client-side. */
export function eventTime(e: Pick<NetEvent, "starts_at" | "ends_at">): string {
  const start = new Date(e.starts_at);
  const time = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (!e.ends_at) return time(start);
  return `${time(start)} to ${time(new Date(e.ends_at))}`;
}

export function EventList({
  events,
  empty,
  compact = false,
  action,
}: {
  events: NetEvent[];
  empty: string;
  compact?: boolean;
  action?: (event: NetEvent) => React.ReactNode;
}) {
  if (events.length === 0) return <p className="text-sm text-[var(--ff-muted)]">{empty}</p>;
  return (
    <ul className={compact ? "space-y-3.5" : "divide-y divide-[#E9EDF6]"}>
      {events.map((e) => {
        const start = new Date(e.starts_at);
        return (
          <li key={e.id} className={compact ? "flex gap-3" : "flex gap-4 py-4 first:pt-0 last:pb-0"}>
            <div
              className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--org-primary)] leading-none text-[var(--org-on-primary)]"
              suppressHydrationWarning
            >
              <span className="text-[11px] font-medium opacity-80" suppressHydrationWarning>
                {start.toLocaleDateString("en-US", { month: "short" })}
              </span>
              <span className="mt-0.5 text-lg font-bold" suppressHydrationWarning>
                {start.getDate()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug">{e.title}</p>
              <p className="text-sm text-[var(--ff-muted)]" suppressHydrationWarning>
                {start.toLocaleDateString("en-US", { weekday: "long" })}, {eventTime(e)}
              </p>
              {e.location && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--ff-muted)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{e.location}</span>
                </p>
              )}
              {!compact && e.description && (
                <p className="mt-1.5 whitespace-pre-line text-[15px] text-[#26345F]">{e.description}</p>
              )}
            </div>
            {action?.(e)}
          </li>
        );
      })}
    </ul>
  );
}
