"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { deleteEvent, saveEvent } from "@/lib/actions/network/community";
import type { NetEvent } from "@/lib/network/types";
import { EventList } from "@/components/network/event-list";
import { Button, Field, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};
/** False on the server and during hydration, true once we're in the browser. */
const useInBrowser = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const pad = (n: number) => String(n).padStart(2, "0");
const dateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function OrgCalendar({
  orgId,
  events,
  canEdit,
}: {
  orgId: string;
  events: NetEvent[];
  canEdit: boolean;
}) {
  const router = useRouter();
  // The calendar is in the viewer's timezone, so it only draws in the browser.
  const inBrowser = useInBrowser();
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Date | null>(null);
  const [adding, setAdding] = useState(false);
  const cursor = month ?? new Date(today.getFullYear(), today.getMonth(), 1);

  const byDay = useMemo(() => {
    const map = new Map<string, NetEvent[]>();
    for (const e of events) {
      const key = dayKey(new Date(e.starts_at));
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return map;
  }, [events]);

  const remove = async (id: string) => {
    await deleteEvent(orgId, id);
    router.refresh();
  };
  // Class sessions are changed from their class page, so they get a label here instead of a delete button.
  const removeButton = canEdit
    ? (e: NetEvent) =>
        e.cohort_id ? (
          <Pill className="h-fit">Class session</Pill>
        ) : (
          <button
            type="button"
            onClick={() => remove(e.id)}
            className="h-fit rounded-md p-1.5 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#A3301F]"
            aria-label={`Delete ${e.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )
    : undefined;

  if (!inBrowser) {
    return <Panel className="h-[420px] animate-pulse bg-[#F4F2EB]" aria-busy="true" />;
  }

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)),
  ];
  const move = (delta: number) => {
    setMonth(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));
    setSelected(null);
  };

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const upcoming = events.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= startOfToday);
  const shown = selected ? byDay.get(dayKey(selected)) ?? [] : upcoming.slice(0, 12);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Panel className="p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMonth(null);
                setSelected(null);
              }}
            >
              Today
            </Button>
            <button
              type="button"
              onClick={() => move(-1)}
              className="rounded-md p-2 hover:bg-black/5"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => move(1)} className="rounded-md p-2 hover:bg-black/5" aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-medium text-[var(--ff-subtle)]">
          {WEEKDAYS.map((d) => (
            <div key={d} className="pb-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[#D5DBEA] bg-[#D5DBEA]">
          {cells.map((date, i) => {
            if (!date) return <div key={`blank-${i}`} className="min-h-[58px] bg-[#F5F7FC] ff-light sm:min-h-[88px]" />;
            const dayEvents = byDay.get(dayKey(date)) ?? [];
            const isToday = dayKey(date) === dayKey(today);
            const isSelected = !!selected && dayKey(date) === dayKey(selected);
            return (
              <button
                key={date.getDate()}
                type="button"
                onClick={() => setSelected(isSelected ? null : date)}
                aria-pressed={isSelected}
                aria-label={`${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}`}
                className={cn(
                  "flex min-h-[58px] flex-col items-stretch gap-1 bg-white ff-light p-1.5 text-left transition-colors hover:bg-[#F0F3FA] focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[var(--org-ink)] sm:min-h-[88px]",
                  isSelected && "bg-[#F0F3FA] ff-light ring-2 ring-inset ring-[var(--org-ink)]"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-sm tabular-nums",
                    isToday ? "bg-[var(--org-primary)] font-bold text-[var(--org-on-primary)]" : "text-[#26345F]"
                  )}
                >
                  {date.getDate()}
                </span>
                {dayEvents.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    className="hidden truncate rounded bg-[var(--org-accent)] px-1.5 py-0.5 text-[11px] font-medium leading-tight text-[var(--org-on-accent)] sm:block"
                  >
                    {e.title}
                  </span>
                ))}
                {dayEvents.length > 2 && (
                  <span className="hidden text-[11px] text-[var(--ff-subtle)] sm:block">+{dayEvents.length - 2} more</span>
                )}
                {dayEvents.length > 0 && (
                  <span className="mx-auto h-1.5 w-1.5 rounded-full bg-[var(--org-ink)] sm:hidden" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="space-y-4">
        {canEdit &&
          (adding ? (
            <EventForm
              orgId={orgId}
              defaultDate={dateInput(selected ?? today)}
              onDone={() => {
                setAdding(false);
                router.refresh();
              }}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <Button onClick={() => setAdding(true)} className="w-full">
              <Plus className="h-4 w-4" aria-hidden />
              Add an event
            </Button>
          ))}
        <Panel className="p-5">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="font-semibold">
              {selected
                ? selected.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
                : "Coming up"}
            </h2>
            {selected && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-sm text-[var(--ff-muted)] underline-offset-4 hover:underline"
              >
                Show all
              </button>
            )}
          </div>
          <EventList
            events={shown}
            empty={selected ? "Nothing planned for this day." : "Nothing on the calendar yet."}
            action={removeButton}
          />
        </Panel>
      </div>
    </div>
  );
}

function EventForm({
  orgId,
  defaultDate,
  onDone,
  onCancel,
}: {
  orgId: string;
  defaultDate: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    // Built from local date + time, so the event lands at the time the organizer typed.
    const res = await saveEvent(orgId, {
      title,
      description,
      location,
      startsAt: new Date(`${date}T${start}`).toISOString(),
      endsAt: end ? new Date(`${date}T${end}`).toISOString() : undefined,
    });
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Could not save the event.");
      return;
    }
    onDone();
  };

  return (
    <Panel className="p-5">
      <form method="post" onSubmit={submit} className="space-y-3.5">
        <h2 className="font-semibold">New event</h2>
        {error && <Notice>{error}</Notice>}
        <Field label="What's happening?">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
        </Field>
        <Field label="Date">
          <input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">
            <input className={inputClass} type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          </Field>
          <Field label="Ends (optional)">
            <input className={inputClass} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Field label="Where (optional)">
          <input
            className={inputClass}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Room, address, or video link"
          />
        </Field>
        <Field label="Details (optional)">
          <textarea
            className={cn(inputClass, "min-h-[72px] resize-y")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            Add to calendar
          </Button>
        </div>
      </form>
    </Panel>
  );
}
