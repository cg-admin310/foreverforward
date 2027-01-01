"use client";

// The other grown-ups on a kid's account: who they are, and inviting one.

import { useState } from "react";
import { endAdult, inviteAdult, type FamilyKid, type KidAdult } from "@/lib/actions/lula-family";
import { INVITE_DAYS, MAX_ADULTS } from "@/lib/lula/family";
import { useRun } from "@/components/lula/use-run";
import { box, link } from "./fields";

const and = (names: string[]) => names.join(", ").replace(/, ([^,]*)$/, " and $1");
const CAN = {
  see: { name: "Follow along", about: "They see the planet, what your kid did, courses and notes from educators. They can't change anything, and they don't see friends." },
  manage: { name: "Parent or guardian", about: "They see everything you see. After we've talked with them, they can also change switches, answer rewards and set up tutoring." },
};
const STATE: Record<KidAdult["state"], string> = {
  invited: "Invited. Waiting for their yes.",
  old: "The invite ran out. Send a new one.",
  talk: "Following along. We'll talk with them, then they can change things too.",
  yes: "",
};

function InviteForm({ kid, others, done }: { kid: FamilyKid; others: FamilyKid[]; done: () => void }) {
  const { busy, run, note } = useRun();
  const [can, setCan] = useState<"see" | "manage">("see");
  const [kids, setKids] = useState([kid.id]);
  return (
    <form method="post"
      className="mt-5 max-w-2xl rounded-xl bg-[var(--deep)] p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await run(() => inviteAdult({ kids, name: f.get("name"), email: f.get("email"), can }))) done();
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="font-semibold">
          Their name
          <input name="name" required minLength={2} maxLength={60} autoComplete="off" placeholder="Grandma Jo" className={box} />
        </label>
        <label className="font-semibold">
          Their email
          <input name="email" type="email" required maxLength={200} autoComplete="off" className={box} />
        </label>
      </div>
      <fieldset className="mt-5">
        <legend className="font-semibold">What can they do?</legend>
        {(["see", "manage"] as const).map((c) => (
          <label key={c} className="mt-3 flex cursor-pointer items-start gap-3">
            <input type="radio" name="can" checked={can === c} onChange={() => setCan(c)} className="mt-1 h-5 w-5 shrink-0 accent-[#FFC93C]" />
            <span className="leading-snug">
              <span className="block text-lg font-bold">{CAN[c].name}</span>
              <span className="block text-[var(--soft)]">{CAN[c].about}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {others.length > 0 && (
        <fieldset className="mt-5">
          <legend className="font-semibold">For which kids?</legend>
          <div className="mt-1 flex flex-wrap gap-x-6">
            {[kid, ...others].map((k) => (
              <label key={k.id} className="flex min-h-11 items-center gap-2.5 text-lg">
                <input type="checkbox" checked={kids.includes(k.id)} onChange={(e) => setKids(e.target.checked ? [...kids, k.id] : kids.filter((x) => x !== k.id))} className="h-5 w-5 accent-[#FFC93C]" /> {k.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p className="mt-5 text-[var(--soft)]">We email them. They see nothing until they make their own account and say yes. The invite works for {INVITE_DAYS} days, and you can remove them any time.</p>
      {note}
      <div className="mt-5 flex flex-wrap items-center gap-6">
        <button type="submit" className="lula-btn" disabled={busy || !kids.length}>
          {busy ? "Sending…" : "Send the invite"}
        </button>
        <button type="button" className={link} onClick={done}>
          Never mind
        </button>
      </div>
    </form>
  );
}

export function KidAdults({ kid, others }: { kid: FamilyKid; /** The parent's other kids, to invite someone for all of them at once. */ others: FamilyKid[] }) {
  const { busy, run, note } = useRun();
  const [open, setOpen] = useState(false);
  if (kid.role !== "own")
    return (
      <div>
        <h3 className="text-xl font-extrabold">Grown-ups</h3>
        <p className="mt-2 text-lg leading-relaxed">
          {kid.from} made {kid.name}&apos;s account and invited you. {kid.role === "manage" ? "You're another parent or guardian, so you can change things too." : "You can see how things are going."}
        </p>
        <button type="button" className={`${link} mt-3 text-[#FFB3A1]`} disabled={busy} onClick={() => window.confirm(`Stop following ${kid.name}? ${kid.from} can invite you again.`) && void run(() => endAdult(kid.id, null))}>
          Stop following {kid.name}
        </button>
        {note}
      </div>
    );
  return (
    <div>
      <h3 className="text-xl font-extrabold">Who&apos;s in {kid.name}&apos;s corner</h3>
      <ul className="mt-2 max-w-3xl divide-y divide-[var(--line)]">
        <li className="py-3">
          <p className="text-lg font-bold">You</p>
          <p className="text-[var(--soft)]">You made the account, so only you can invite people, remove them or delete it.</p>
        </li>
        {kid.adults.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-6 py-3">
            <div className="min-w-0">
              <p className="text-lg font-bold">
                {a.name} <span className="font-normal text-[var(--soft)]">{a.can === "manage" ? "parent or guardian" : "follows along"}</span>
              </p>
              <p className="break-words text-[var(--soft)]">{a.email}</p>
              {STATE[a.state] && <p className="font-semibold">{STATE[a.state]}</p>}
            </div>
            <button type="button" className={link} disabled={busy} onClick={() => window.confirm(a.state === "invited" || a.state === "old" ? `Take back ${a.name}'s invite?` : `Remove ${a.name}? They stop seeing ${kid.name}'s account right away.`) && void run(() => endAdult(kid.id, a.id), "Done.")}>
              {a.state === "invited" || a.state === "old" ? "Take back" : "Remove"}
            </button>
          </li>
        ))}
      </ul>
      {note}
      {open ? (
        <InviteForm kid={kid} others={others} done={() => setOpen(false)} />
      ) : kid.adults.length < MAX_ADULTS ? (
        <>
          <p className="mt-4 max-w-2xl text-lg text-[var(--soft)]">Another parent, a grandparent, an aunt or uncle, a coach. Invite someone to watch {others.length ? `${and([kid, ...others].map((k) => k.name))} grow` : `${kid.name} grow`}.</p>
          <button type="button" className="lula-btn mt-4" onClick={() => setOpen(true)}>
            Invite a grown-up
          </button>
        </>
      ) : (
        <p className="mt-4 text-[var(--soft)]">Each kid can have {MAX_ADULTS} other grown-ups.</p>
      )}
    </div>
  );
}
