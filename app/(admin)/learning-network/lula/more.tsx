"use client";

// Reports, families, videos and kids' games, on the LULA staff page.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MadePlayer } from "@/components/lula/games/made";
import { reviewGame, type ReviewGame } from "@/lib/actions/lula-games";
import { reviewVideo } from "@/lib/actions/lula-media";
import { gradeName } from "@/lib/lula/school";
import { checkParent, type FamilyRow } from "@/lib/actions/lula-family";
import { setOpen, type loadOpen } from "@/lib/actions/lula-open";
import { OPENABLE } from "@/lib/lula/open-names";
import { handleReport, type RoomReport } from "@/lib/actions/lula-safety";
import type { ReviewVideo } from "@/lib/actions/lula-tutors";
import { bucket } from "@/lib/lula/buckets";

export type Act = (run: () => Promise<{ success: true } | { success: false; error: string }>, done: string) => Promise<void>;
interface Shared {
  act: Act;
  busy: boolean;
  card: string;
}
const REASON = { mean: "Being mean", private: "Asking for private information", unsafe: "Made them feel unsafe", other: "Something else", worry: "Someone may be hurting" };

export function Reports({ reports, act, busy, card }: Shared & { reports: RoomReport[] }) {
  if (!reports.length) return null;
  return (
    <section id="reports" className="scroll-mt-6">
      <h2 className="text-lg font-semibold">Reports from players</h2>
      <ul className="mt-3 space-y-3">
        {reports.map((r) => (
          <li key={r.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-semibold">
                  {REASON[r.reason]} {r.handled && <span className="font-normal text-[var(--ff-muted)]">(done)</span>}
                </p>
                {r.reason === "worry" && (
                  <p>
                    Nobody reported this. {r.by} typed words to a friend that sound like someone may be hurting. Both of them were shown who to call. The message itself isn&apos;t kept here. A person should decide what to do next.
                  </p>
                )}
                <p className={r.reason === "worry" ? "hidden" : undefined}>
                  {r.by} reported {r.about}{r.aboutWho && ` (${r.aboutWho})`}{r.room ? `, room ${r.room}` : " in messages"}, {new Date(r.at).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" })}
                </p>
                <p className="text-sm text-[var(--ff-muted)]">{r.room ? "In the room" : "The two of them"}: {r.inRoom.join(", ") || "Nobody on record"}</p>
                {r.words.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-semibold">Read the {r.words.length} messages sent with it</summary>
                    <ul className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
                      {r.words.map((w, i) => (
                        <li key={i}>
                          <span className="font-semibold">{w.by}:</span> {w.body} <span className="text-sm text-[var(--ff-muted)]">{new Date(w.at).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "short", timeStyle: "short" })}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              {!r.handled && (
                <Button disabled={busy} onClick={() => act(() => handleReport(r.id), "Marked done.")}>
                  Mark done
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function VideoReview({ videos, act, busy, card }: Shared & { videos: ReviewVideo[] }) {
  return (
    <section id="videos" className="scroll-mt-6">
      <h2 className="text-lg font-semibold">Videos</h2>
      <ul className="mt-3 space-y-3">
        {videos.map((v) => (
          <li key={v.id} className={card}>
            <div className="grid gap-5 sm:grid-cols-[18rem_1fr]">
              { }
              <video src={v.src} poster={v.poster} controls playsInline preload="none" className="aspect-video w-full rounded-lg bg-black object-contain" />
              <div className="min-w-0">
                <p className="font-semibold">{v.title}</p>
                <p className="text-sm text-[var(--ff-muted)]">
                  {v.tutor?.display_name}, {bucket(v.bucket).name}, {v.status === "approved" ? "live" : "waiting"}
                  {v.is_intro && ", intro"}
                </p>
                {v.line && <p className="mt-2">{v.line}</p>}
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer font-medium">What they say</summary>
                  <p className="mt-1 whitespace-pre-wrap">{v.words}</p>
                </details>
                <div className="mt-3 flex gap-2">
                  {v.status === "review" && (
                    <Button disabled={busy} onClick={() => act(() => reviewVideo(v.id, "approved"), "It's live.")}>
                      Approve
                    </Button>
                  )}
                  <Button variant="outline" disabled={busy} onClick={() => window.confirm(`Take down "${v.title}"? It leaves this list and can't be brought back here.`) && void act(() => reviewVideo(v.id, "removed"), "Taken down.")}>
                    Take down
                  </Button>
                </div>
              </div>
            </div>
          </li>
        ))}
        {videos.length === 0 && <li className="text-[var(--ff-muted)]">No videos yet.</li>}
      </ul>
    </section>
  );
}

function OneGame({ g, act, busy, card }: Shared & { g: ReviewGame }) {
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<string | null>(null);
  const [note, setNote] = useState("");
  return (
    <li className={card}>
      <p className="font-semibold">
        {g.title} <span className="font-normal text-[var(--ff-muted)]">by {g.credit} ({g.status === "review" ? "waiting" : g.status === "approved" ? `in the arcade, ${g.plays} plays` : "sent back"})</span>
      </p>
      {g.how && <p>{g.how}</p>}
      {run > 0 && (
        <div className="lula mt-3 h-[26rem] overflow-hidden rounded-lg" style={{ minHeight: 0 }}>
          {end ? <p className="flex h-full items-center justify-center text-xl font-bold">{end}</p> : <MadePlayer key={run} data={g.data} onEnd={(won) => setEnd(won ? "You beat it." : "Game over.")} />}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => (setEnd(null), setRun(run + 1))}>
          {run ? "Play again" : "Play it"}
        </Button>
        {g.status !== "approved" && (
          <Button disabled={busy} onClick={() => act(() => reviewGame(g.id, "approved", ""), "It's in the arcade.")}>
            Approve
          </Button>
        )}
        <Input aria-label="Note to the player" placeholder="What should they change?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="max-w-64" />
        <Button variant="outline" disabled={busy || !note.trim()} onClick={() => act(() => reviewGame(g.id, "changes", note), "Sent back with your note.")}>
          Send back
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => window.confirm(`Remove "${g.title}"?`) && void act(() => reviewGame(g.id, "removed", ""), "Removed.")}>
          Remove
        </Button>
      </div>
    </li>
  );
}
export function GameReview({ games, ...shared }: Shared & { games: ReviewGame[] }) {
  return (
    <section id="games" className="scroll-mt-6">
      <h2 className="text-lg font-semibold">Games kids made</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">Play it, and check the name and the how-to-play line for anything private or unkind.</p>
      <ul className="mt-3 space-y-3">
        {games.map((g) => (
          <OneGame key={g.id} g={g} {...shared} />
        ))}
        {games.length === 0 && <li className="text-[var(--ff-muted)]">No games yet.</li>}
      </ul>
    </section>
  );
}

/** They confirmed their email and added a kid, or another parent made them a second one, so they're waiting for us to talk with them. */
export const needsTalk = (f: FamilyRow) => f.verified && f.note === null && (f.kids.length > 0 || f.shared.some((k) => k.can === "manage"));

function OneFamily({ f, act, busy, card }: Shared & { f: FamilyRow }) {
  const [note, setNote] = useState("");
  return (
    <li className={`${card} flex flex-wrap items-start justify-between gap-4`}>
      <div className="min-w-0">
        <p className="font-semibold">
          {f.name} <span className="font-normal text-[var(--ff-muted)]">({f.note !== null ? "talked" : !f.verified ? "hasn't confirmed their email" : needsTalk(f) ? "waiting to talk" : f.shared.length ? "following along" : "no kids added yet"})</span>
        </p>
        <p className="text-sm">
          <a href={`mailto:${f.email}`} className="underline underline-offset-2">{f.email}</a>
          {f.phone && `, ${f.phone}`}
        </p>
        {f.kids.map((k, i) => (
          <p key={i} className="mt-1 text-sm">
            {k.name}, {gradeName(k.grade)}: {k.on.join(", ") || "nothing switched on"}
          </p>
        ))}
        {f.shared.length > 0 && (
          <p className="mt-1 text-sm">Invited by another parent: {f.shared.map((k) => `${k.name} (${k.can === "manage" ? "parent or guardian" : "follows along"})`).join(", ")}</p>
        )}
        {f.note && <p className="mt-1 text-sm text-[var(--ff-muted)]">{f.note}</p>}
      </div>
      {f.note !== null ? (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Close classes, friends and voice for ${f.name}'s kids until you talk again? This also erases the note about how you checked who they are${f.note ? `: "${f.note}"` : ""}.`)) void act(() => checkParent(f.id, null), "Closed until you talk again.");
          }}
        >
          Undo
        </Button>
      ) : (
        needsTalk(f) && (
          <span className="flex flex-wrap gap-2">
            <Input aria-label={`How you talked with ${f.name}`} placeholder="By phone, Jan 12, showed ID" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="w-64" />
            <Button disabled={busy || note.trim().length < 5} onClick={() => act(() => checkParent(f.id, note), "Done. Their switches work now.")}>
              We talked
            </Button>
          </span>
        )
      )}
    </li>
  );
}
/** Our own switches. Closed beats every parent's switch, for every family at once. */
export function OpenSwitches({ open, act, busy, card }: Shared & { open: Awaited<ReturnType<typeof loadOpen>> }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">Open or closed for everyone</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">Closed beats every parent&apos;s switch. New messages, calls and prize requests stop right away, and a call already going ends within about 30 seconds. Nothing is deleted, so parents&apos; answers are still there when you open it again. Any LULA reviewer can close one. Only a super admin can open one.</p>
      {!open.rows ? (
        <p className="mt-3">All of them are closed. Run migrations 052 and 053 to be able to open them.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {OPENABLE.map((o) => {
            const row = open.rows!.find((r) => r.what === o.id);
            const on = !!row?.open;
            return (
              <li key={o.id} className={card}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex-1 basis-72">
                    <p className="font-semibold">
                      {o.name}: {on ? "open" : "closed"}
                    </p>
                    <p>{on ? o.open : o.closed}</p>
                    {row?.at && (
                      <p className="mt-1 text-sm text-[var(--ff-muted)]">
                        {on ? "Opened" : "Closed"} by {row.by || "staff"}, {new Date(row.at).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    )}
                  </div>
                  {on ? (
                    <Button variant="outline" disabled={busy} onClick={() => act(() => setOpen(o.id, false), `${o.name}: closed for everyone.`)}>
                      Close it
                    </Button>
                  ) : (
                    open.canOpen && (
                      <Button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Open "${o.name}" for every family whose parent said yes? Only do this after the lawyer and the child safety reviewer have signed off.`)) void act(() => setOpen(o.id, true), `${o.name}: open.`);
                        }}
                      >
                        Open it
                      </Button>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function Families({ families, ...shared }: Shared & { families: FamilyRow[] }) {
  return (
    <section id="families" className="scroll-mt-6">
      <h2 className="text-lg font-semibold">Families</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">Talk with each parent or guardian once and make sure it&apos;s really them. Their kids can already sign in, play and learn. Classes, tutoring, prizes, friends, messages and voice stay closed until you do. Friends, messages and voice also need the parent&apos;s own switches.</p>
      <ul className="mt-3 space-y-3">
        {families.map((f) => (
          <OneFamily key={f.id} f={f} {...shared} />
        ))}
        {families.length === 0 && <li className="text-[var(--ff-muted)]">No families yet.</li>}
      </ul>
    </section>
  );
}
