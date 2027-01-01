"use client";

// The LULA Center: the plaza and everything you can walk into, and all that's
// on the screen around it.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Megaphone, MessageCircle, Users, Volume2, VolumeX, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { arcadeGames } from "@/lib/actions/lula-games";
import { myRewards, rewardShelves } from "@/lib/actions/lula-rewards";
import { ART } from "@/lib/lula/art";
import { game, GAMES, PHRASES, playerName, TOGETHER } from "@/lib/lula/catalog";
import { DECK } from "@/lib/lula/little/deck/deck";
import type { Meet } from "@/lib/lula/family";
import type { ArcadeGame } from "@/lib/lula/maker";
import { useLookAround } from "@/lib/lula/look-around";
import { questions } from "@/lib/lula/math";
import { MIDWAY, midway, newGame, type Input, type MidwayGame } from "@/lib/lula/midway";
import { EXHIBITS } from "@/lib/lula/museum";
import { arcadeFinish, pay, saveBest, unwrap, useLula, wear } from "@/lib/lula/progress";
import { canAskFor, type Reward } from "@/lib/lula/rewards";
import { useRoom } from "@/lib/lula/room";
import { clock as raceClock, seedFor, type Part } from "@/lib/lula/skyline";
import { CLIPS, HOUSES, onNow, SHORTS, SKY_SHOW, WORDS, type Show } from "@/lib/lula/shows";
import { sfx } from "@/lib/lula/sound";
import { useVoice } from "@/lib/lula/voice";
import { balance, MADE_PRICE } from "@/lib/lula/wallet";
import { AREA_NAMES, CABINETS, cabSpot, EDGE, enter, isTheater, MADE_SPOTS, museumSpots, PLANS, RACES, SEATS, THEATERS, walk, type Area, type Spot, type TheaterId } from "@/lib/lula/world";
import { GameArt } from "@/components/lula/game-art";
import { GameStage } from "@/components/lula/game-stage";
import type { Race } from "@/components/lula/games/types";
import { RewardModal } from "@/components/lula/rewards/modal";
import { Shelf } from "@/components/lula/rewards/shelf";
import { beside, useCalls } from "@/lib/lula/calls";
import { CallCard, CallPanel } from "./calls";
import { Closer } from "./closer";
import { Closet } from "./closet";
import { JetButtons, lookAround, newControls, Stick, useJet, useKeys } from "./controls";
import { FriendsPanel, Phrases, TalkButton, useRoomCode, Waiting } from "./friends";
import { usePals, useWhoIsHere } from "@/lib/lula/pals";
import type { Live } from "./midway";
import { Panel } from "./panel";
import { RacePanel } from "./race-panel";
import { useDeck } from "./side";
import type { CabInfo } from "./rooms";
import type { Hand } from "./scene";
import { SignWall } from "./sign-wall";
import { Store, STORES, type Trying } from "./shop";

const CenterScene = dynamic(() => import("./scene").then((m) => m.CenterScene), {
  ssr: false,
  loading: () => <p className="flex h-full items-end justify-center pb-10 text-lg font-semibold">Opening the doors…</p>,
});
const Meter = dynamic(() => import("./midway").then((m) => m.Meter), { ssr: false });

/** The small ones, or a spot's own id: "shop:top", "rewards", "times", "art:tree". */
type PanelId = "map" | "look" | "friends" | "call" | "say" | "words" | (string & {}) | null;
/** What each player pays when friends play together. The learning games are free. */
const fee = (id: string) => game(id)?.price ?? 0;
/** Same number, same game, so everyone gets the same tower or track. */
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const RACE_IN = 10;
const PLACES: Area[] = ["plaza", "arcade", "cabinets", "mall", "theater", "museum"];
const pts = (n: number) => `${n.toLocaleString("en-US")} points`;

/** Who's ahead. Friends may still be going, so it keeps checking. */
function Standings({ race, mine, unit }: { race: Race; mine: React.RefObject<{ dist: number; time: number }>; unit: string }) {
  const [rows, setRows] = useState<{ id: string; name: string; dist: number; time: number }[]>([]);
  useEffect(() => {
    const read = () => setRows([{ id: "me", name: "You", ...mine.current }, ...race.rivals().map((r) => ({ id: r.id, name: r.name, dist: r.dist, time: Math.max(0, r.pose?.t ?? 0) }))].sort((a, b) => (a.time && b.time ? a.time - b.time : a.time ? -1 : b.time ? 1 : b.dist - a.dist)));
    const first = setTimeout(read, 0);
    const id = setInterval(read, 1000);
    return () => (clearTimeout(first), clearInterval(id));
  }, [race, mine]);
  const timed = unit === "time";
  return (
    <ol className="mt-6 w-full max-w-sm space-y-2 text-left">
      {rows.map((r, i) => (
        <li key={r.id} className={cn("flex justify-between rounded-xl bg-[var(--panel)] px-4 py-3 text-lg font-bold", r.id === "me" && "bg-[var(--gold)] text-[var(--ink)]")}>
          <span>
            {i + 1}. {r.name}
          </span>
          <span className="tabular-nums">
            {timed ? (r.time ? raceClock(r.time) : "Still racing") : `${Math.round(r.dist)} ${unit}`}
          </span>
        </li>
      ))}
    </ol>
  );
}

const useNow = (every: number) => {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const read = () => setNow(Date.now());
    const first = setTimeout(read, 0);
    const id = setInterval(read, every);
    return () => (clearTimeout(first), clearInterval(id));
  }, [every]);
  return now;
};
const clock = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
function Showtimes({ shows, go }: { shows: Record<TheaterId, Show[]>; go: (a: Area) => void }) {
  const now = useNow(2000);
  return (
    <ul className="space-y-3">
      {THEATERS.map((t, i) => {
        const on = now ? onNow(shows[t], now) : null;
        return (
          <li key={t} className="rounded-xl p-4 text-[var(--ink)]" style={{ background: HOUSES[t].color }}>
            <p className="font-bold">Theater {i + 1}</p>
            <h3 className="lula-shout text-2xl">{HOUSES[t].name}</h3>
            <p className="font-medium">{HOUSES[t].about}.</p>
            {on ? (
              <>
                <p className="mt-2 font-bold">Now: {on.show.title}</p>
                {on.next.slice(0, 2).map((n) => (
                  <p key={n.at} className="font-medium tabular-nums">
                    {clock(n.at)}: {n.show.title}
                  </p>
                ))}
              </>
            ) : (
              !shows[t].length && <p className="mt-2 font-bold">No shows right now. Check back soon.</p>
            )}
            <button type="button" className="mt-3 min-h-11 rounded-xl bg-[var(--ink)] px-4 font-bold text-white" onClick={() => go(t)}>
              Go in
            </button>
          </li>
        );
      })}
    </ul>
  );
}
function NowPlaying({ list }: { list: Show[] }) {
  const now = useNow(1000);
  const on = now ? onNow(list, now) : null;
  if (!on) return null;
  return (
    <p className="rounded-xl bg-[var(--deep)] px-4 py-2 font-semibold">
      {on.show.title}
      {on.next[0] && on.next[0].show !== on.show && <span className="text-[var(--soft)]">. Next at {clock(on.next[0].at)}: {on.next[0].show.title}</span>}
    </p>
  );
}
function ReadAlong({ list }: { list: Show[] }) {
  const now = useNow(1000);
  const on = now ? onNow(list, now) : null;
  return (
    <>
      <h3 className="text-xl font-extrabold">{on?.show.title}</h3>
      <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{on && (WORDS(on.show) || "Nobody talks in this one.")}</p>
    </>
  );
}

export function LulaCenter({ guest = false, meet, canTalk, prizes, start, videos }: { /** Not signed in: a short look around, and nothing opens. */ guest?: boolean; meet: Meet; canTalk: boolean; /** Real-life prizes are open on LULA. */ prizes: boolean; start: Area; videos: Show[] }) {
  const save = useLula();
  const deck = useDeck();
  const router = useRouter();
  const places = deck ? PLACES.filter((a) => a !== "cabinets") : PLACES;
  const have = balance(save);
  const [entered, setEntered] = useState(false);
  const [area, setArea] = useState<Area>(start);
  const [veil, setVeil] = useState(false);
  const [here, setHere] = useState<Spot | null>(null);
  const [panel, openPanel] = useState<PanelId>(null);
  /** A visitor just tried to use something. */
  const [asked, setAsked] = useState(false);
  const setPanel = useCallback((p: PanelId) => (guest && p !== null ? setAsked(true) : openPanel(p)), [guest, setAsked]);
  const [seat, setSeat] = useState<number | null>(null);
  const [sound, setSound] = useState(false);
  const [trying, setTrying] = useState<Trying | null>(null);
  const [playing, setPlaying] = useState<{ id: string; made?: ArcadeGame; first?: Part } | null>(null);
  const [made, setMade] = useState<ArcadeGame[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  /** What they asked for before, and whether they can ask for more. */
  const [mine, setMine] = useState<Awaited<ReturnType<typeof myRewards>>>(null);
  const canAsk = mine?.canAsk ?? (prizes ? "family" : "closed");
  /** The real thing they're looking at up close. */
  const [irl, setIrl] = useState<Reward | null>(null);

  const [live, setLive] = useState<Live | null>(null);
  const [hud, setHud] = useState({ score: 0, status: "", going: false });
  const [ended, setEnded] = useState<{ id: MidwayGame["id"]; score: number; note: string; best: boolean } | null>(null);
  const [scores, setScores] = useState<{ game: number; name: string; score: number }[]>([]);
  const input = useRef<Input>({ x: 0, y: 0, tap: false });
  const hand = useRef<Hand>({ x: 0, y: 0, moved: false, kx: 0, ky: 0 });
  const beat = useRef(0);

  const [code, setCode] = useRoomCode();
  // In a theater, you only hear the people in that theater.
  const pals = usePals(meet === "ok", code);
  const voice = useVoice(code, isTheater(area) ? area : "", pals.talkers, pals.canTalk);
  const [lines, setLines] = useState<Record<string, string>>({});
  const [invite, setInvite] = useState<{ from: string; seed: number; game: string; left: number; going: boolean } | null>(null);
  const [racing, setRacing] = useState<{ seed: number; game: string } | null>(null);
  const controls = useRef(newControls());
  const jet = useJet(controls, area === "plaza", true);
  const setJet = jet.set;
  const myDist = useRef({ dist: 0, time: 0 });

  const bubble = useCallback((id: string, k: number) => {
    setLines((l) => ({ ...l, [id]: PHRASES[k] }));
    setTimeout(() => setLines((l) => Object.fromEntries(Object.entries(l).filter(([key, v]) => key !== id || v !== PHRASES[k]))), 4000);
  }, []);
  const room = useRoom(code, area, EDGE, { name: save.name, look: save.look, drone: save.drone, handle: pals.me, blocked: pals.blocked, mates: pals.mates }, {
    say: bubble,
    nudge: pals.poke,
    race: (from, seed, n) => // You've already paid for the one you said yes to, so a second invite can't replace it.
      // And nothing pops up over a game you're in the middle of.
      !racing && !playing && TOGETHER[n] && setInvite((v) => (v?.going ? v : { from, seed, game: TOGETHER[n], left: RACE_IN, going: false })),
    score: (from, n, score) => MIDWAY[n] && setScores((l) => [...l.filter((s) => s.game !== n || s.name !== from || s.score > score), { game: n, name: from, score }].slice(-40)),
  });

  useWhoIsHere(pals.poke, room.everyone);

  const shows = useMemo<Record<TheaterId, Show[]>>(() => ({ t1: CLIPS, t2: videos, t3: SHORTS, t4: SKY_SHOW }), [videos]);
  const cabs = useMemo<CabInfo[]>(() => [...CABINETS.map((c) => ({ ...c, name: game(c.id)!.name, price: game(c.id)!.price ?? 0 })), ...made.slice(0, MADE_SPOTS.length).map((g, i) => ({ ...MADE_SPOTS[i], id: g.id, name: g.title, price: MADE_PRICE }))], [made]);
  const spots = useMemo<Spot[]>(() => {
    if (area === "cabinets") return [...PLANS.cabinets.spots, ...cabs.map((c) => cabSpot(c, c.price ? `Play for ${pts(c.price)}` : "Play free"))];
    if (area === "museum") return [...PLANS.museum.spots, ...museumSpots(EXHIBITS.map((e) => e.id), ART.map((a) => a.id))];
    // The game room is the teens'. That door goes to Sky Deck's own games.
    if (deck) return PLANS[area].spots.map((s) => (s.id === "door:cabinets" ? { ...s, verb: "Go to the Sky Deck games" } : s));
    return PLANS[area].spots;
  }, [area, cabs, deck]);
  const near = here?.id ?? null;
  const nearCab = near?.startsWith("cab:") ? cabs.find((c) => near === `cab:${c.id}`) : undefined;

  useEffect(() => {
    if (area === "cabinets") arcadeGames().then(setMade, () => {});
    if (area === "mall") rewardShelves(deck).then(setRewards, () => {});
  }, [area, deck]);
  // Coming in, and at the mall: anything a grown-up said yes to is ready to wear.
  const shopping = area === "mall";
  const checkMine = useCallback(
    () =>
      void myRewards().then((m) => {
        setMine(m);
        if (m) unwrap(m.orders);
      }, () => {}),
    []
  );
  useEffect(checkMine, [shopping, checkMine]);

  /** Fades out, moves you, fades back in. */
  const moving = useRef(false);
  const go = useCallback(
    (to: Area) => {
      if (moving.current) return;
      if (guest) return setAsked(true);
      setPanel(null);
      setTrying(null);
      if (to === area) return;
      if (deck && to === "cabinets") return router.push(`${DECK}/games`);
      moving.current = true;
      setVeil(true);
      setJet(false);
      setTimeout(() => {
        controls.current.jump = enter(to, area);
        setSeat(null);
        setSound(false);
        setHere(null);
        setLive(null);
        setEnded(null);
        setArea(to);
        setTimeout(() => {
          setVeil(false);
          moving.current = false;
        }, 260);
      }, 240);
    },
    [area, setJet, setPanel, setAsked, deck, guest, router]
  );
  const calls = useCalls({
    pals,
    room,
    code,
    setCode,
    here: area,
    busy: racing !== null || playing !== null || live !== null || invite !== null || irl !== null,
    job: null,
    travel: (to) => Object.hasOwn(PLANS, to) && (go(to as Area), true),
    arrive: (at) => {
      setEntered(true);
      setPanel(null);
      setTrying(null);
      setEnded(null);
      setSeat(null);
      if (!at) return;
      setJet(area === "plaza" && !!at.fly);
      controls.current.jump = at.sit ? { x: Math.sign(at.x) * 1.1, z: at.z, face: Math.PI, glow: true } : beside(at, (x, z, dx, dz, up) => walk(area, x, z, dx, dz, up));
      sfx.right();
    },
  });
  const hasMates = pals.list.some((p) => p.kind === "friends");
  const close = () => {
    setPanel(null);
    setTrying(null);
  };
  const act = useCallback(() => {
    // In the air, E is a barrel roll.
    if (controls.current.fly) return void (controls.current.roll = 1);
    if (!here) return;
    if (guest) return setAsked(true);
    const [kind, what] = [here.id.split(":")[0], here.id.slice(here.id.indexOf(":") + 1)];
    if (kind === "door") go(what as Area);
    else if (kind === "seat") setSeat(Number(what));
    else if (kind === "cab") {
      const g = made.find((m) => m.id === what);
      setPlaying(g ? { id: "made", made: g } : { id: what });
    } else setPanel(here.id);
  }, [here, go, made, guest, setPanel, setAsked]);
  const stand = () => {
    if (seat === null) return;
    const s = SEATS[seat];
    controls.current.jump = { x: Math.sign(s.x) * 1.1, z: s.z, face: Math.PI };
    setSeat(null);
    setSound(false);
  };

  /* The arcade floor */
  const begin = (g: MidwayGame) => {
    if (!pay(g.price)) return;
    input.current = { x: 0, y: 0, tap: false };
    hand.current = { x: 0, y: 0, moved: false, kx: 0, ky: 0 };
    beat.current = 0;
    setPanel(null);
    setEnded(null);
    const made = newGame(g.id);
    setHud({ score: 0, status: made.status, going: false });
    setLive({ id: g.id, game: made, input });
  };
  const { score: sendScore } = room;
  const tick = useCallback(() => {
    if (!live) return;
    const g = live.game;
    if (g.beat !== beat.current) {
      beat.current = g.beat;
      if (g.last > 0) sfx.right();
      else sfx.tick();
    }
    setHud({ score: g.score, status: g.status, going: g.beat > 0 });
    if (!g.over) return;
    sfx.win();
    arcadeFinish(midway(live.id)!.name);
    sendScore(MIDWAY.findIndex((m) => m.id === live.id), g.score);
    setEnded({ id: live.id, score: g.score, note: g.note, best: saveBest(`w:${live.id}`, g.score) });
    setLive(null);
  }, [live, sendScore]);
  // Keys during a game: the arrows aim, Space goes.
  useEffect(() => {
    if (!live) return;
    const held = new Set<string>();
    const dir: Record<string, [number, number]> = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1] };
    const apply = () => {
      let [x, y] = [0, 0];
      for (const k of held) [x, y] = [x + dir[k][0], y + dir[k][1]];
      [hand.current.kx, hand.current.ky] = [x, y];
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (dir[k]) held.add(k);
      else if (k === " " || k === "enter") {
        if (e.target instanceof Element && e.target.closest("button")) return;
        if (!e.repeat) input.current.tap = true;
      } else return;
      e.preventDefault();
      apply();
    };
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase()) && apply();
    const clear = () => (held.clear(), apply());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [live]);
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    Object.assign(hand.current, { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2, moved: true });
  };
  /** A mouse goes on the press. A finger aims while it's down and goes when it lifts. */
  const onPress = (e: React.PointerEvent<HTMLElement>) => (e.pointerType === "mouse" || live?.id === "hoops") as boolean;

  // Walking is off while a panel or a game has the keys.
  const left = useLookAround(guest, entered && !asked);
  const wall = guest && (asked || left === 0);
  const frozen = wall || !entered || veil || calls.going !== null || panel !== null || seat !== null || playing !== null || racing !== null || live !== null || ended !== null;
  useKeys(controls, frozen, act, jet.key);
  useEffect(() => {
    if (frozen) [controls.current.lift, controls.current.run, controls.current.hop] = [0, false, false];
  }, [frozen]);

  // The start of a race, counted down on each player's own clock.
  const counting = invite !== null;
  // The city is a big download, so it comes while the countdown runs.
  const next = invite?.game;
  useEffect(() => {
    if (next === "skyline-run") void import("@/components/lula/games/skyline-run");
    if (next === "street-dash" || next === "sky-dash") void import("@/components/lula/games/street-dash");
  }, [next]);
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setInvite((v) => v && { ...v, left: v.left - 1 }), 1000);
    return () => clearInterval(id);
  }, [counting]);
  if (invite && invite.left <= 0) {
    if (invite.going) {
      setRacing({ seed: invite.seed, game: invite.game });
      setPanel(null);
      setTrying(null);
      setPlaying(null);
      setLive(null);
    }
    setInvite(null);
  }

  const { everyone, dists, racers, dist, lane } = room;
  const race = useMemo<Race | undefined>(
    () =>
      racing === null
        ? undefined
        : {
            seed: racing.seed,
            gates: questions(racing.seed, 24),
            rivals: () => everyone.filter((f) => dists.current.has(f.id)).map((f) => ({ id: f.id, name: f.name, dist: dists.current.get(f.id)!, pose: racers.current.get(f.id), look: f.look, drone: f.drone })),
            report: (d, pose) => {
              myDist.current = { dist: d, time: Math.max(0, pose?.t ?? 0) };
              dist(d, pose);
            },
            lane: () => [lane(), everyone.length + 1],
          },
    [racing, everyone, dists, racers, dist, lane]
  );
  const together = room.status === "in" && everyone.length > 0;

  /** How many people from your room are in a place, on the map. */
  const crowd = (a: Area) => {
    const n = everyone.filter((f) => f.at === a).length;
    return n > 0 && <span className="ml-1 whitespace-nowrap text-base font-semibold opacity-80">{n} here</span>;
  };
  const track = panel?.startsWith("race:") ? RACES.find((r) => panel === `race:${r.id}`) : undefined;
  const store = panel?.startsWith("shop:") ? panel.slice(5) : null;
  const station = midway(ended?.id ?? (panel?.startsWith("play:") ? panel.slice(5) : ""));
  const board = station ? [...scores.filter((s) => MIDWAY[s.game].id === station.id), ...(save.best[`w:${station.id}`] ? [{ game: 0, name: "Your best", score: save.best[`w:${station.id}`] }] : [])].sort((a, b) => b.score - a.score).slice(0, 5) : [];
  const chip = "inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--deep)] px-3.5 text-sm font-bold hover:bg-[var(--panel)]";
  const look = trying ? wear(save.look, trying.slot, trying.i) : save.look;
  const view = store === "jet" ? "back" : store || panel === "look" ? "front" : "walk";
  const house = isTheater(area) ? area : null;
  return (
    <div className="relative h-[calc(100dvh-8rem)] min-h-[30rem] select-none overflow-hidden bg-[var(--deep)] md:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">{deck ? "LULA Center" : "The LULA Center"}</h1>
      <div
        className={cn("absolute inset-0 touch-none", live && "cursor-crosshair")}
        onPointerDown={(e) => {
          if (live) {
            point(e);
            if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
            if (onPress(e)) input.current.tap = true;
          } else if (seat === null && view === "walk") lookAround(e, controls);
        }}
        onPointerMove={(e) => live && point(e)}
        onPointerUp={(e) => {
          if (!live) return;
          point(e);
          if (!onPress(e)) input.current.tap = true;
        }}
      >
        <CenterScene
          area={area}
          look={look}
          solo={save.drone}
          controls={controls}
          frozen={frozen}
          view={view}
          spots={spots}
          friends={room.friends}
          poses={room.poses}
          lines={lines}
          mates={pals.mates}
          seat={seat}
          live={live}
          hand={hand}
          near={near}
          cabs={cabs}
          rewards={rewards}
          shows={shows}
          sound={sound}
          paused={playing !== null || racing !== null}
          onNear={setHere}
          onMove={room.move}
          onLand={() => setJet(false)}
          onFly={() => setJet(true)}
          onTick={tick}
        />
      </div>
      {/* The cabinets' screens are drawn from these. */}
      {area === "cabinets" && (
        <div hidden>
          {GAMES.map((g) => (
            <div key={g.id} id={`cab-art-${g.id}`}>
              <GameArt id={g.id} />
            </div>
          ))}
        </div>
      )}
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 z-[15] bg-[var(--deep)] transition-opacity duration-200", veil || calls.going ? "opacity-100" : "opacity-0")} />
      <p className="sr-only" role="status">
        {entered && AREA_NAMES[area]}
      </p>

      {!entered && !wall && !calls.going && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#0A1533]/70 px-5 py-6 text-center">
          <p className="lula-shout text-5xl sm:text-7xl">{start === "plaza" ? (deck ? "LULA Center" : "The LULA Center") : AREA_NAMES[start]}</p>
          {guest ? <p className="mt-4 max-w-md text-xl font-semibold">Look around for {left} seconds. Run, climb and fly! Sign in to race, shop and go inside.</p> : <p className="mt-4 max-w-md text-lg">
            You&apos;re <strong className="text-[var(--gold)]">{playerName(save.name)}</strong>, with <strong className="text-[var(--gold)]">{pts(have)}</strong> to spend. Walk through any door that glows.
          </p>}
          <p className="mt-3 max-w-md text-[15px] [@media(pointer:coarse)]:hidden">Arrow keys or WASD to move, drag to look, E to use things. Outside, hold Shift to sprint and press Space to jump. Run at walls and rails to climb, vault and slide. Press Space again in the air to put on your armor and fly. Q and E roll.</p>
          <p className="mt-3 hidden max-w-md text-[15px] [@media(pointer:coarse)]:block">Left thumb moves you. Push it to the edge to sprint. Drag anywhere else to look around. The buttons on the right jump, fly and use things.</p>
          <button type="button" className="lula-btn mt-7 text-lg" onClick={() => setEntered(true)} autoFocus>
            Walk in
          </button>
        </div>
      )}

      {entered && !live && (
        <>
          {panel === null && !ended && (
            <>
              <div className="absolute left-3 top-3 z-10 flex max-w-[55%] flex-wrap gap-1.5">
                <button type="button" className={chip} onClick={() => setPanel("map")}>
                  <MapPin className="h-5 w-5" aria-hidden /> {AREA_NAMES[area]}
                </button>
                {guest && <span role="timer" className={cn(chip, "tabular-nums", left <= 15 && "!bg-[var(--gold)] text-[var(--ink)]")}>{left} seconds left</span>}
                <button type="button" className={chip} onClick={() => setPanel("look")} hidden={seat !== null}>
                  Your look
                </button>
                <Link href="/lula/center?go=valley" className={chip} hidden={seat !== null || deck}>
                  <Wrench className="h-5 w-5" aria-hidden /> Fix-it jobs
                </Link>
              </div>
              <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5">
                <div className="flex flex-col-reverse items-end gap-1.5 sm:flex-row">
                  {room.status === "in" && (
                    <button type="button" className={chip} onClick={() => setPanel("say")}>
                      <MessageCircle className="h-5 w-5" aria-hidden /> Say
                    </button>
                  )}
                  <button type="button" className={chip} onClick={() => setPanel("friends")}>
                    <Users className="h-5 w-5" aria-hidden />
                    {room.status === "in" ? `${room.friends.length + 1} here` : "Friends"} <Waiting n={pals.waiting} />
                  </button>
                </div>
                {hasMates && (
                  <button type="button" className={chip} aria-label="Call friends over" onClick={() => setPanel("call")}>
                    <Megaphone className="h-5 w-5" aria-hidden /> Call<span className="-ml-1 hidden sm:inline">friends over</span>
                  </button>
                )}
                <TalkButton voice={voice} />
              </div>
              {seat === null && (
                <>
                  <Stick controlsRef={controls} />
                  {area === "plaza" && (
                    <div className="absolute bottom-5 right-5 z-10">
                      <JetButtons controls={controls} jet={jet} parkour />
                    </div>
                  )}
                  {here && (
                    <div className="absolute bottom-40 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-center sm:bottom-8">
                      {nearCab && <p className="lula-shout rounded-xl bg-[var(--deep)] px-4 py-1.5 text-2xl">{nearCab.name}</p>}
                      <div className="flex flex-wrap justify-center gap-2">
                        <button type="button" className="lula-btn whitespace-nowrap text-lg" onClick={act}>
                          {here.verb}
                          <kbd className="hidden rounded-md bg-[#0F1E45]/15 px-2 text-sm [@media(pointer:fine)]:inline">E</kbd>
                        </button>
                        {nearCab && together && TOGETHER.includes(nearCab.id) && !invite && have >= fee(nearCab.id) && (
                          <button
                            type="button"
                            className="lula-btn lula-btn-quiet whitespace-nowrap text-lg"
                            onClick={() => {
                              if (!pay(fee(nearCab.id))) return;
                              const seed = newSeed();
                              room.race(seed, TOGETHER.indexOf(nearCab.id));
                              setInvite({ from: "You", seed, game: nearCab.id, left: RACE_IN, going: true });
                            }}
                          >
                            Play with friends{fee(nearCab.id) > 0 && `, ${fee(nearCab.id)} each`}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
              {seat !== null && house && (
                <div className="absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-3 px-4 text-center">
                  <NowPlaying list={shows[house]} />
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className="lula-btn" onClick={stand}>
                      Get up
                    </button>
                    {house === "t2" && videos.length > 0 && (
                      <>
                        <button type="button" className="lula-btn lula-btn-quiet" aria-pressed={sound} onClick={() => setSound(!sound)}>
                          {sound ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
                          {sound ? "Sound on" : "Sound off"}
                        </button>
                        <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setPanel("words")}>
                          Read along
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {panel === "map" && (
            <Panel title="Go to" onClose={close}>
              <div className="grid gap-2">
                {places.map((a) => (
                  <Fragment key={a}>
                  <button type="button" className={cn("min-h-14 rounded-xl bg-[var(--panel)] px-4 text-left text-lg font-bold", a === area && "bg-[var(--gold)] text-[var(--ink)]")} aria-current={a === area || undefined} onClick={() => go(a)}>
                    {AREA_NAMES[a]} {crowd(a)}
                  </button>
                  {a === "theater" && (
                    <span className="grid grid-cols-2 gap-2 pl-6">
                      {THEATERS.map((t) => (
                        <button key={t} type="button" className={cn("min-h-12 rounded-xl bg-[var(--panel)] px-4 text-left font-bold", t === area && "bg-[var(--gold)] text-[var(--ink)]")} aria-current={t === area || undefined} onClick={() => go(t)}>
                          {AREA_NAMES[t]} {crowd(t)}
                        </button>
                      ))}
                    </span>
                  )}
                  </Fragment>
                ))}
                {/* eslint-disable-next-line @next/next/no-img-element -- a drawing, already small */}
                <img src="/images/lula/district-map.svg" alt="A map of Eastbank. The plaza is in the middle, with the theater, arcade, mall and museum around it. The river and the park are to the west. The two race tracks loop around town." width={400} height={400} className="h-auto w-full rounded-xl" />
                {RACES.map((r) => (
                  <button key={r.id} type="button" className="min-h-14 rounded-xl bg-[var(--panel)] px-4 text-left text-lg font-bold" onClick={() => setPanel(`race:${r.id}`)}>
                    {r.name}: {{ "street-dash": "race on foot", "sky-dash": "race in the air" }[r.id] ?? "race over the city"}
                  </button>
                ))}
                <Link href={deck ? `${DECK}/games` : "/lula/center?go=valley"} className="flex min-h-14 items-center rounded-xl bg-[var(--panel)] px-4 text-lg font-bold">
                  {deck ? "Sky Deck games" : "The valley, where things need fixing"}
                </Link>
              </div>
            </Panel>
          )}
          {panel === "look" && (
            <Panel title="Your look" onClose={close}>
              <Closet onMall={() => go("mall")} />
            </Panel>
          )}
          {store && STORES[store] && (
            <Panel title={STORES[store].name} onClose={close}>
              <Store
                id={store}
                trying={trying}
                setTrying={setTrying}
                rewards={canAsk === "closed" ? [] : rewards}
                onReal={setIrl}
              />
            </Panel>
          )}
          {panel === "rewards" && (
            <Panel title="Reward Center" onClose={close}>
              <p className="mb-4 text-lg leading-relaxed">
                This is where points turn into real things, when somebody donates them. You have <strong className="text-[var(--gold)]">{pts(have)}</strong>.
              </p>
              <Shelf rewards={rewards} narrow onOpen={setIrl} />
              {canAsk === "closed" && <p className="mt-4 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">Asking for these is closed for everyone right now. Your points don&apos;t expire.</p>}
              {canAsk === "family" && rewards.length > 0 && <p className="mt-4 leading-relaxed text-[var(--soft)]">To get one, you need a LULA account and a grown-up we&apos;ve talked with.</p>}
              <Link href={deck ? "/lula/little/rewards" : "/lula/rewards"} className="mt-5 inline-block min-h-11 font-bold underline underline-offset-4">
                How rewards work
              </Link>
            </Panel>
          )}
          {irl && <RewardModal key={irl.id} r={irl} canAsk={canAskFor(irl, mine, prizes)} onAsked={() => (checkMine(), void rewardShelves(deck).then(setRewards, () => {}))} onClose={() => setIrl(null)} />}
          {track && (
            <Panel title={track.name} onClose={close}>
              <RacePanel
                id={track.id}
                friends={together ? everyone.length : 0}
                busy={invite !== null}
                onAlone={(first) => {
                  setPanel(null);
                  setPlaying({ id: track.id, first });
                }}
                onTogether={(first) => {
                  const seed = seedFor(first, newSeed());
                  room.race(seed, TOGETHER.indexOf(track.id));
                  setInvite({ from: "You", seed, game: track.id, left: RACE_IN, going: true });
                  setPanel(null);
                }}
                onFriends={(pals.meet ?? meet) === "closed" ? undefined : () => setPanel("friends")}
              />
            </Panel>
          )}
          {panel === "times" && (
            <Panel title="Showtimes" onClose={close}>
              <Showtimes shows={shows} go={go} />
            </Panel>
          )}
          {panel === "words" && house && (
            <Panel title="Read along" onClose={close}>
              <ReadAlong list={shows[house]} />
            </Panel>
          )}
          {(panel?.startsWith("art:") || panel?.startsWith("maker:") || panel?.startsWith("old:")) && (
            <Panel title={panel.startsWith("art:") ? "Art from math" : panel.startsWith("old:") ? "Things from before" : "The Makers"} onClose={close}>
              <Closer key={panel} id={panel} />
            </Panel>
          )}
          {panel === "say" && (
            <Panel title="Say something" onClose={close}>
              <Phrases
                onPick={(k) => {
                  room.say(k);
                  bubble("me", k);
                  close();
                }}
              />
            </Panel>
          )}
          {panel === "call" && (
            <Panel title="Call friends over" onClose={close}>
              <CallPanel calls={calls} pals={pals} friends={room.friends} here={area} />
            </Panel>
          )}
          {panel === "friends" && (
            <Panel title="Friends" onClose={close}>
              {house && canTalk && <p className="mb-4 rounded-xl bg-[var(--panel)] p-3 font-semibold">In here, voice only reaches friends in {AREA_NAMES[house]}.</p>}
              <FriendsPanel meet={meet} canTalk={canTalk} code={code} setCode={setCode} status={room.status} friends={everyone} here={area} voice={voice} pals={pals} nudge={room.nudge} />
            </Panel>
          )}
          {station && (
            <Panel
              title={station.name}
              onClose={() => {
                setEnded(null);
                close();
              }}
            >
              {ended ? (
                <div aria-live="polite">
                  <p className="lula-pop lula-shout text-7xl" style={{ color: station.color }}>
                    {ended.score}
                  </p>
                  <p className="mt-2 text-lg leading-relaxed">
                    {ended.note}
                    {ended.best && <strong className="text-[var(--gold)]"> New personal best.</strong>}
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-xl font-bold leading-snug">{station.line}</p>
                  <p className="mt-3 text-lg leading-relaxed">{station.how}</p>
                </>
              )}
              {have >= station.price ? (
                <button type="button" className="lula-btn mt-5 w-full text-lg" onClick={() => begin(station)}>
                  {ended ? "Again" : "Play"} for {station.price} points
                </button>
              ) : (
                <div className="mt-5">
                  <p className="text-lg font-semibold">
                    This one takes {station.price} points, and you have {have}.
                  </p>
                  <Link href={deck ? `${DECK}/games` : "/lula/center?go=valley"} className="lula-btn mt-3">
                    {deck ? "Earn more in a Sky Deck game" : "Earn more with a fix-it job"}
                  </Link>
                </div>
              )}
              <p className="mt-3 text-[var(--soft)]">You have {pts(have)}.</p>
              {board.length > 0 && (
                <ol className="mt-5 space-y-2">
                  {board.map((s, i) => (
                    <li key={i} className="flex justify-between rounded-xl bg-[var(--panel)] px-4 py-2.5 font-bold">
                      <span>{s.name}</span>
                      <span className="tabular-nums">{s.score}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          )}
        </>
      )}

      {live && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-col items-center gap-2 px-3 text-center">
            <p className="flex items-baseline gap-4 rounded-xl bg-[var(--deep)] px-5 py-2">
              <span className="lula-shout text-4xl tabular-nums" style={{ color: midway(live.id)!.color }}>
                {hud.score}
              </span>
              <span className="text-lg font-bold" role="status">
                {hud.status}
              </span>
            </p>
            {live.id === "hoops" && <Meter live={live} />}
          </div>
          {!hud.going && (
            <div className="pointer-events-none absolute inset-x-0 bottom-20 z-10 px-4 text-center">
              <p className="mx-auto max-w-md rounded-xl bg-[var(--deep)] px-4 py-2 font-semibold">{midway(live.id)!.how}</p>
            </div>
          )}
          <button type="button" className={cn(chip, "absolute bottom-5 left-1/2 z-10 -translate-x-1/2")} onClick={() => setLive(null)}>
            Stop playing
          </button>
        </>
      )}

      {wall && <SignWall title={left ? "That part needs a sign-in" : "Want to keep playing?"} left={left} onBack={left ? () => setAsked(false) : undefined} />}
      <CallCard calls={calls} />
      {invite && (
        <div role="status" className="fixed inset-x-4 top-20 z-[60] mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-[var(--ink)]">
          <p className="text-lg font-bold">
            {invite.from === "You" ? `${game(invite.game)!.name} starts` : `${invite.from} wants to play ${game(invite.game)!.name}. Starts`} in {Math.max(0, invite.left)}
          </p>
          {invite.going ? (
            <span className="font-semibold">You&apos;re in</span>
          ) : have >= fee(invite.game) ? (
            <button type="button" className="lula-btn" onClick={() => pay(fee(invite.game)) && setInvite({ ...invite, going: true })}>
              I&apos;m in{fee(invite.game) > 0 && `, for ${fee(invite.game)} points`}
            </button>
          ) : (
            <span className="font-semibold">It takes {fee(invite.game)} points, and you have {have}.</span>
          )}
        </div>
      )}
      {playing && <GameStage id={playing.id} made={playing.made} first={playing.first} onExit={() => setPlaying(null)} />}
      {racing !== null && race && (
        <GameStage
          id={racing.game}
          race={race}
          standings={<Standings race={race} mine={myDist} unit={game(racing.game)?.timed ? "time" : racing.game === "stack-up" ? "floors" : "m"} />}
          onExit={() => {
            setRacing(null);
            dists.current.clear();
            myDist.current = { dist: 0, time: 0 };
            room.racers.current.clear();
          }}
        />
      )}
    </div>
  );
}
