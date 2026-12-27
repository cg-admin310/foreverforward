"use client";

// A client's own page: the one next thing to do, then their time to talk,
// their steps and their intake, with Travis beside it. The same page serves
// the private link in an email and the Learning Network account.

import { useRef, useState } from "react";
import { CalendarClock, MessageCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Notice, Panel } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { cancelMyTime, closePage, connectMyFile, deleteMyChat, refreshDesk, setMyReminders, tickMyStep } from "@/lib/actions/travis-client";
import { INTAKE, missingRequired, type IntakeAnswers } from "@/lib/travis/intake";
import { dayLA, whenLA } from "@/lib/travis/labels";
import type { Via } from "@/lib/travis/client";
import type { ChatMessage, ClientDesk } from "@/lib/travis/types";
import { TravisChat, type TravisChatHandle } from "../chat";
import { IntakeFlow } from "./intake-flow";
import { TimePicker } from "./time-picker";

const HOW = { call: "Phone call", video: "Video call", in_person: "In person" } as const;

export function ClientHome({ via, initial, messages, chatOn, open, ask: draft }: { via: Via; initial: ClientDesk; messages: ChatMessage[]; chatOn: boolean; open?: "intake" | "book"; ask?: string }) {
  const [desk, setDesk] = useState(initial);
  const [answers, setAnswers] = useState<IntakeAnswers>(initial.intake.answers);
  const [view, setView] = useState<"home" | "intake">(open === "intake" && !initial.intake.sent ? "intake" : "home");
  const [picking, setPicking] = useState<string | null>(open === "book" && initial.booking.openings.length && !initial.appointments.length ? "new" : null);
  const [chat, setChat] = useState({ key: 0, messages, open: !!draft });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const travis = useRef<TravisChatHandle>(null);

  const canBook = desk.booking.openings.length > 0;
  const next = desk.appointments[0];
  const todo = desk.steps.filter((s) => !s.doneAt);
  const left = missingRequired(answers).length;
  const started = Object.values(answers).some(Boolean);

  async function reload() {
    const r = await refreshDesk(via);
    if (r.success) setDesk(r.data);
  }
  async function act(run: () => Promise<{ success: true; data?: unknown } | { success: false; error: string }>, said?: string) {
    setBusy(true);
    const r = await run();
    if (r.success) {
      const words = typeof r.data === "string" ? r.data : said;
      if (words) toast.success(words);
      await reload();
    } else toast.error(r.error);
    setBusy(false);
  }
  function ask(text: string) {
    setChat((c) => ({ ...c, open: true }));
    travis.current?.send(text);
  }

  const picker = (move?: string) => (
    <TimePicker
      via={via}
      booking={desk.booking}
      move={move}
      onDone={async (said) => {
        setNotice(said);
        setPicking(null);
        await reload();
      }}
      onTaken={reload}
      onCancel={() => setPicking(null)}
    />
  );

  const home = (
    <div className="space-y-6">
      {notice && <div role="status"><Notice tone="good">{notice}</Notice></div>}
      {desk.unconnected && (
        <Notice tone="warn">
          <span className="block font-semibold">We already have a file under your email.</span>
          <span className="mt-1 block">We&apos;ll email you a link. Open it on this device and the two are connected.</span>
          <Button size="sm" variant="outline" className="mt-3" busy={busy} onClick={() => act(connectMyFile)}>Email me the link</Button>
        </Notice>
      )}

      {/* The one next thing */}
      {!desk.intake.sent ? (
        <section className="rounded-2xl bg-[#0F1E45] p-6 text-white ff-dark sm:p-7">
          <h2 className="text-2xl font-bold tracking-tight">{started ? "Finish telling us about you." : "First, tell us about you."}</h2>
          <p className="mt-2 text-[#D6DCEC]">
            {started ? `${left ? `${left} ${left === 1 ? "question" : "questions"} to go.` : "Look it over and send it."} Your answers are saved.` : `${INTAKE.length} short questions, about 10 minutes. It saves as you go.`}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button size="lg" onClick={() => setView("intake")}>{started ? "Keep going" : "Start"}</Button>
            {chatOn && (
              <button type="button" onClick={() => ask("Help me fill out my intake.")} className="min-h-11 font-semibold underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                Do it with Travis instead
              </button>
            )}
          </div>
        </section>
      ) : (
        !next && canBook && picking !== "new" && (
          <section className="rounded-2xl bg-[#0F1E45] p-6 text-white ff-dark sm:p-7">
            <h2 className="text-2xl font-bold tracking-tight">Next, pick a time to talk.</h2>
            <p className="mt-2 text-[#D6DCEC]">We have your intake. {desk.caseManager ? `${desk.caseManager} will` : "We'll"} go over it with you and plan what&apos;s first.</p>
            <Button size="lg" className="mt-5" onClick={() => setPicking("new")}>See open times</Button>
          </section>
        )
      )}

      <Panel className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Time to talk</h2>
        {desk.appointments.map((a) => (
          <div key={a.id} className="mt-4 border-t border-[var(--ff-line)] pt-4 first-of-type:border-0 first-of-type:pt-0">
            <p className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <span>
                <span className="block font-semibold">{whenLA(a.startsAt)}</span>
                <span className="block text-[var(--ff-muted)]">{HOW[a.kind]} with {a.with}, {a.minutes} minutes</span>
                {a.location && (/^https:\/\//.test(a.location) ? <a href={a.location} className="block break-all text-[var(--ff-secondary)] underline">{a.location}</a> : <span className="block text-[var(--ff-muted)]">{a.location}</span>)}
              </span>
            </p>
            {picking === a.id ? (
              <div className="mt-5">{picker(a.id)}</div>
            ) : (
              <div className="mt-3 flex gap-3">
                {canBook && <Button size="sm" variant="outline" className="min-h-10" onClick={() => { setNotice(null); setPicking(a.id); }}>Move it</Button>}
                <Button size="sm" variant="ghost" className="min-h-10" disabled={busy} onClick={() => { if (window.confirm(`Cancel ${whenLA(a.startsAt)}?`)) void act(() => cancelMyTime(via, a.id)); }}>Cancel it</Button>
              </div>
            )}
          </div>
        ))}
        {!next && picking !== "new" && (
          <p className="mt-2 text-[var(--ff-muted)]">
            {canBook ? "Nothing booked yet." : via === "account" && desk.remindersOn === null ? "Send your intake and you can book a time here." : "No open times to book right now. We'll reach out, or email hello@4everforward.net."}
          </p>
        )}
        {!next && canBook && picking !== "new" && <Button variant="outline" className="mt-4" onClick={() => { setNotice(null); setPicking("new"); }}>Pick a time</Button>}
        {picking === "new" && <div className="mt-4">{picker()}</div>}
      </Panel>

      {desk.steps.length > 0 && (
        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Your next steps</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">{todo.length ? `${desk.steps.length - todo.length} of ${desk.steps.length} done` : "All done. Nice work."}</p>
          <ul className="mt-3">
            {[...todo, ...desk.steps.filter((s) => s.doneAt)].map((s) => (
              <li key={s.id}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={!!s.doneAt}
                    onChange={(e) => {
                      const done = e.target.checked;
                      setDesk((d) => ({ ...d, steps: d.steps.map((x) => (x.id === s.id ? { ...x, doneAt: done ? new Date().toISOString() : null } : x)) }));
                      void act(() => tickMyStep(via, s.id, done));
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#0F1E45]"
                  />
                  <span>
                    <span className={cn("block font-medium", s.doneAt && "text-[var(--ff-muted)] line-through")}>{s.text}</span>
                    {s.dueOn && !s.doneAt && <span className="block text-sm text-[var(--ff-muted)]">By {dayLA(`${s.dueOn}T20:00:00Z`)}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {desk.intake.sent && (
        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Your intake</h2>
          <p className="mt-1 text-[var(--ff-muted)]">{via === "link" ? "Sent. To keep it private it doesn't show here. Need to change something? Tell your case manager." : "Sent. Your case manager has it."}</p>
          {via === "account" && <Button variant="outline" className="mt-4" onClick={() => setView("intake")}>Read or change it</Button>}
        </Panel>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--ff-muted)]">
        {desk.remindersOn !== null && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={desk.remindersOn}
              onChange={(e) => {
                const on = e.target.checked;
                setDesk((d) => ({ ...d, remindersOn: on }));
                void act(() => setMyReminders(via, on), on ? "Reminders are on." : "Reminders are off.");
              }}
              className="h-5 w-5 accent-[#0F1E45]"
            />
            Email me reminders
          </label>
        )}
        {via === "link" && (
          <form action={closePage}>
            <button type="submit" className="min-h-11 underline underline-offset-4">Shared device? Close my page</button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <div className={cn("grid gap-8", chatOn && "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]")}>
      <div className={cn("min-w-0", chatOn && "pb-20 lg:pb-0")}>
        {view === "intake" ? (
          <Panel className="p-5 sm:p-8">
            <IntakeFlow
              via={via}
              answers={answers}
              setAnswers={(change) => setAnswers((a) => ({ ...a, ...change }))}
              sent={desk.intake.sent}
              onClose={() => setView("home")}
              onAsk={chatOn ? ask : () => toast("Travis can't chat right now. Reply to our email and a person will help.")}
              onSent={async () => {
                setNotice("Sent. Thank you for telling us about you.");
                await reload();
                setView("home");
              }}
            />
          </Panel>
        ) : (
          home
        )}
      </div>

      {chatOn && (
        <>
          <button
            type="button"
            onClick={() => setChat((c) => ({ ...c, open: true }))}
            className={cn("fixed bottom-5 right-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#F2A93B] px-5 font-semibold text-[#0F1E45] shadow-[0_10px_30px_-8px_rgba(15,30,69,0.5)] lg:hidden", chat.open && "hidden")}
          >
            <MessageCircle className="h-5 w-5" aria-hidden /> Ask Travis
          </button>
          <section
            aria-label="Travis"
            className={cn("flex-col overflow-hidden bg-white ff-light lg:sticky lg:top-24 lg:flex lg:h-[min(42rem,calc(100dvh-8rem))] lg:rounded-2xl lg:border lg:border-[var(--ff-line)]", chat.open ? "fixed inset-0 z-50 flex lg:z-auto" : "hidden")}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--ff-line)] px-4 py-3">
              <div>
                <p className="font-semibold">Travis</p>
                <p className="text-xs text-[var(--ff-muted)]">AI assistant</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className="min-h-10 px-2 text-sm text-[var(--ff-muted)] hover:underline" onClick={async () => {
                  const r = await deleteMyChat(via);
                  if (r.success) setChat((c) => ({ ...c, key: c.key + 1, messages: [] }));
                  else toast.error(r.error);
                }}>
                  Delete chat
                </button>
                <button type="button" aria-label="Close Travis" onClick={() => setChat((c) => ({ ...c, open: false }))} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[#0F1E45]/5 lg:hidden">
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <TravisChat
                key={chat.key}
                ref={travis}
                endpoint="/api/travis/member"
                body={{ via }}
                initial={chat.messages}
                draft={draft}
                placeholder="Ask Travis anything"
                intro={`Hey ${desk.firstName}. I'm an AI assistant, not a person. I can fill in your intake with you, find a time to talk, or answer questions.`}
                suggestions={[desk.intake.sent ? "What should I do next?" : "Help me fill out my intake.", ...(canBook ? ["Find me a time to talk."] : []), via === "account" ? "Explain the chapter I'm on a different way." : "What does Forever Forward do?"]}
                onEvent={(e) => {
                  if (e.t === "intake") setAnswers((a) => ({ ...a, ...e.answers }));
                  if (e.t === "refresh") void reload();
                }}
              />
            </div>
            <p className="border-t border-[var(--ff-line)] px-4 py-2 text-xs leading-relaxed text-[var(--ff-muted)]">
              Staff don&apos;t read this chat. If it sounds like someone may be in danger, Travis tells our team. In an emergency call 911. In a crisis, call or text 988.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
