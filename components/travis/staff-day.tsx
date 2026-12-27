"use client";

// What a case manager sees first: today, new intakes, and who needs a look.

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dayLA, LA, whenLA } from "@/lib/travis/labels";
import type { CaseRow, StaffDay } from "@/lib/travis/types";

const HOW = { call: "Phone call", video: "Video call", in_person: "In person" } as const;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: LA, hour: "numeric", minute: "2-digit" });

function Row({ onOpen, lead, name, detail, tone }: { onOpen: () => void; lead?: string; name: string; detail: string; tone?: "urgent" }) {
  return (
    <li className="border-b border-[#E3E8F3] last:border-0">
      <button type="button" onClick={onOpen} className="flex min-h-12 w-full items-baseline gap-4 py-2.5 text-left hover:bg-[#F5F7FC]">
        {lead && <span className="w-20 shrink-0 font-semibold tabular-nums">{lead}</span>}
        <span className="min-w-0">
          <span className="font-medium underline-offset-4">{name}</span>
          <span className={cn("block text-[var(--ff-muted)]", tone === "urgent" && "text-[#96291A]")}>{detail}</span>
        </span>
      </button>
    </li>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

export function StaffHome({ name, cases, day, onOpen, onBooking, onAdd }: { name: string; cases: CaseRow[]; day: StaffDay; onOpen: (id: string) => void; onBooking: () => void; onAdd: () => void }) {
  const look = cases.filter((c) => c.attention.length).sort((a, b) => Number(b.attention[0].level === "urgent") - Number(a.attention[0].level === "urgent"));
  return (
    <div className="mx-auto max-w-2xl px-5 py-8 text-sm text-[#0F1E45] sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Hi, {name}.</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onBooking}>Booking hours</Button>
          <Button onClick={onAdd}>Add a person</Button>
        </div>
      </div>

      {!day.bookingOn && (
        <div className="mt-5 rounded-lg bg-[#FEF4E2] px-4 py-3">
          <p className="font-medium">Let people book you.</p>
          <p className="mt-0.5 text-[var(--ff-muted)]">
            Set your hours once. Then people can pick a time from their phone, and Travis can offer them one.{" "}
            <button type="button" onClick={onBooking} className="font-medium text-[var(--ff-secondary)] underline underline-offset-4">Set my hours</button>
          </p>
        </div>
      )}

      <Block title="Today">
        {day.today.length ? (
          <ul>{day.today.map((a) => <Row key={a.id} onOpen={() => onOpen(a.participantId)} lead={clock(a.startsAt)} name={a.name} detail={`${HOW[a.kind]}, ${a.minutes} minutes`} />)}</ul>
        ) : (
          <p className="text-[var(--ff-muted)]">Nothing booked today.</p>
        )}
      </Block>

      {day.newIntakes.length > 0 && (
        <Block title="New intakes">
          <ul>{day.newIntakes.map((i) => <Row key={i.participantId} onOpen={() => onOpen(i.participantId)} name={i.name} detail={`Sent in ${dayLA(i.at)}`} />)}</ul>
        </Block>
      )}

      <Block title={look.length ? `Need a look (${look.length})` : "Need a look"}>
        {look.length ? (
          <ul>{look.slice(0, 8).map((c) => <Row key={c.id} onOpen={() => onOpen(c.id)} name={c.name} detail={c.attention[0].text} tone={c.attention[0].level === "urgent" ? "urgent" : undefined} />)}</ul>
        ) : (
          <p className="text-[var(--ff-muted)]">{cases.length ? "You're all caught up." : "No cases yet. Add a person to start one."}</p>
        )}
      </Block>

      {day.week.length > 0 && (
        <Block title="Later this week">
          <ul>{day.week.map((a) => <Row key={a.id} onOpen={() => onOpen(a.participantId)} name={a.name} detail={`${whenLA(a.startsAt)}. ${HOW[a.kind]}`} />)}</ul>
        </Block>
      )}

      {day.waitingIntakes.length > 0 && (
        <Block title="Intakes still out">
          <ul>{day.waitingIntakes.map((i) => <Row key={i.participantId} onOpen={() => onOpen(i.participantId)} name={i.name} detail={`Asked ${dayLA(i.askedAt)}`} />)}</ul>
        </Block>
      )}
    </div>
  );
}
