"use client";

// Your friends list, kept fresh while you play: who's here, who's asking, and
// how many messages you haven't read.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadPals, type Pals } from "@/lib/actions/lula-chat";

const EVERY = 20_000;
export function usePals(on: boolean, code: string | null) {
  /** Handles you've asked. The list can't always say so: they may have turned you down. */
  const [asked, setAsked] = useState<string[]>([]);
  const markAsked = useCallback((h: string) => setAsked((a) => [...a, h]), []);
  /** Goes up each time a friend in the room says to look again. */
  const [tick, setTick] = useState(0);
  const [pals, setPals] = useState<Pals | null>(null);
  const turn = useRef(0);
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    const got = await loadPals(code).catch(() => null);
    // A slow answer can't cover up a newer one. A failed one changes nothing.
    if (got && mine === turn.current) setPals(got);
  }, [code]);
  useEffect(() => {
    if (!on) return;
    // In a room it keeps going behind another tab, because it also holds your place there.
    const go = () => (code || document.visibilityState === "visible") && void refresh();
    go();
    const t = setInterval(go, EVERY);
    document.addEventListener("visibilitychange", go);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", go);
    };
  }, [on, code, refresh]);
  const poke = useCallback(() => {
    setTick((n) => n + 1);
    void refresh();
  }, [refresh]);
  const list = useMemo(() => pals?.list ?? [], [pals]);
  /** Friends in this room you may talk with out loud. */
  const talkers = useMemo(() => list.filter((p) => p.kind === "friends" && p.canTalk && p.handle).map((p) => p.id), [list]);
  const calls = useMemo(() => pals?.calls ?? [], [pals]);
  const blocked = useMemo(() => list.flatMap((p) => (p.kind === "blocked" && p.handle ? [p.handle] : [])), [list]);
  const mates = useMemo(() => list.flatMap((p) => (p.kind === "friends" && p.handle ? [p.handle] : [])), [list]);
  return { /** Handles in this room. */ blocked, mates, me: pals?.me ?? null, /** What LULA has open. Null until the list first loads. */ open: pals?.open ?? null, canType: !!pals?.canType, /** Null until the list first loads. */ canTalk: pals?.canTalk ?? null, meet: pals?.meet ?? null, asked, markAsked, tick, poke, list, calls, talkers, waiting: list.reduce((n, p) => n + p.unread + (p.kind === "asking" ? 1 : 0), 0), refresh };
}
/** Somebody came in or left, so who you can add, type to and talk with may have changed. */
export function useWhoIsHere(poke: () => void, everyone: { handle: string }[]) {
  const who = everyone.map((f) => f.handle).sort().join();
  useEffect(() => {
    if (who) poke();
  }, [who, poke]);
}
export type PalsHook = ReturnType<typeof usePals>;
