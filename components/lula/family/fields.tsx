"use client";

import { cn } from "@/lib/utils";
import { GRADES } from "@/lib/lula/school";
import { DECK_ROOMS, SWITCHES, type Switch } from "@/lib/lula/family";
import type { Open } from "@/lib/lula/open-names";

export const box = "mt-1.5 block min-h-12 w-full rounded-xl bg-white px-4 py-2.5 font-normal text-[var(--ink)]";

export const link = "min-h-11 font-semibold underline underline-offset-4";

export type Switches = Record<Switch, boolean>;
/** What a parent can say yes to. Messages and voice are for friends, so they need friends on. */
export function SwitchList({ value, onChange, teen, deck = false, checked, open, busy = false }: { /** A Sky Deck kid: rooms with other Sky Deck kids, and nothing else. */ deck?: boolean; value: Switches; onChange: (s: Switches) => void; teen: boolean; checked: boolean; open: Open; busy?: boolean }) {
  return (
    <ul className="divide-y divide-[var(--line)]">
      {(deck ? SWITCHES.filter((s) => s.id === "friends").map((s) => ({ ...s, ...DECK_ROOMS })) : SWITCHES).map((s) => {
        const off = (s.talk && !teen && !deck) || ((s.id === "voice" || s.id === "messages") && !value.friends);
        const on = value[s.id] && !off;
        // Closed on LULA: nobody new can say yes. A yes from before can be taken back.
        const closed = deck ? !open.deck : (s.id === "messages" || s.id === "voice") && !open[s.id];
        const stuck = off || (closed && !on);
        return (
          <li key={s.id}>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              disabled={stuck || busy}
              onClick={() => onChange({ ...value, [s.id]: !on, ...(s.id === "friends" && on ? { messages: false, voice: false } : {}) })}
              className="flex w-full items-center gap-4 py-4 text-left disabled:cursor-not-allowed"
            >
              <span className={cn("flex-1", stuck && "opacity-60")}>
                <span className="block text-lg font-bold">{s.name}</span>
                <span className="block leading-snug text-[var(--soft)]">
                  {s.about}
                  {s.talk && !teen && !deck ? " For ages 13 to 17." : closed ? (on ? " It's closed for everyone right now, so your yes is waiting." : " It's closed for everyone right now.") : (s.id === "voice" || s.id === "messages") && !value.friends ? " Needs friends switched on." : on && s.talk && !checked ? " Starts after we've talked with you." : ""}
                </span>
              </span>
              <span aria-hidden className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-[#45F0A0]" : "bg-[var(--line)]", stuck && "opacity-60")}>
                <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform", on && "translate-x-6")} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export const LISTEN = { name: "LULA listens when they read or spell", about: "Your kid reads out loud and the words we hear light up, or spells a word out loud and the letters fill in. Some computers do this by themselves. On other devices, like iPhones and iPads, the browser's maker, such as Apple or Google, may get the sound to turn it into words. That's what this is for. We never get or keep the sound." };

export function GradePick({ value, onChange, disabled }: { value: number | ""; onChange: (g: number) => void; disabled?: boolean }) {
  return (
    <select required value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className={box}>
      <option value="" disabled>
        Pick a grade
      </option>
      {GRADES.map((g) => (
        <option key={g.grade} value={g.grade}>
          {g.name}
        </option>
      ))}
    </select>
  );
}
