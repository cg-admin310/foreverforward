"use client";

// The Lula Center: the world, and everything on the screen around it.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { game, PHRASES, playerName, TOGETHER } from "@/lib/lula/catalog";
import type { ArcadeGame } from "@/lib/lula/maker";
import { questions } from "@/lib/lula/math";
import { EXHIBITS } from "@/lib/lula/museum";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { useRoom } from "@/lib/lula/room";
import type { Meet } from "@/lib/lula/family";
import { useVoice } from "@/lib/lula/voice";
import { EDGE, SPOTS, type Place } from "@/lib/lula/world";
import { ArcadeList } from "@/components/lula/arcade-list";
import { GameStage } from "@/components/lula/game-stage";
import type { Race } from "@/components/lula/games/types";
import { Closet } from "./closet";
import { lookAround, Stick, useKeys } from "./controls";
import { FriendsPanel, Phrases, TalkButton, useRoomCode } from "./friends";
import { Panel } from "./panel";
import type { Controls, View } from "./scene";

const CenterScene = dynamic(() => import("./scene").then((m) => m.CenterScene), {
  ssr: false,
  loading: () => <p className="flex h-full items-center justify-center text-lg font-semibold">Opening the doors…</p>,
});

type PanelId = "arcade" | "shop" | "gallery" | "friends" | "say" | null;
const RACE_IN = 10;

function Exhibits() {
  const [i, setI] = useState(0);
  const save = useLula();
  const e = EXHIBITS[i];
  const seen = save.done.includes(`g:${e.id}`);
  return (
    <div>
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl p-5" style={{ background: e.color }}>
        {e.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="lula-shout text-7xl text-[var(--ink)]">{e.year}</span>
        )}
      </div>
      <p className="mt-4 font-semibold text-[var(--soft)]">{e.name}</p>
      <h3 className="text-2xl font-extrabold leading-tight">{e.title}</h3>
      <p className="mt-3 text-lg leading-relaxed">{e.story}</p>
      <p className="mt-4 border-t-4 pt-3 text-lg font-semibold" style={{ borderColor: e.color }}>
        {e.think}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="lula-btn" disabled={seen} onClick={() => doneOnce(`g:${e.id}`) && award("words", 10)}>
          {seen ? "Read" : "I read it, +10"}
        </button>
        <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setI((i + 1) % EXHIBITS.length)}>
          Next one
        </button>
      </div>
    </div>
  );
}

/** Who's ahead. Friends may still be driving, so it keeps checking. */
function Standings({ race, mine, unit }: { race: Race; mine: React.RefObject<number>; unit: string }) {
  const [rows, setRows] = useState<{ id: string; name: string; dist: number }[]>([]);
  useEffect(() => {
    const read = () => setRows([{ id: "me", name: "You", dist: mine.current }, ...race.rivals()].sort((a, b) => b.dist - a.dist));
    const first = setTimeout(read, 0);
    const id = setInterval(read, 1000);
    return () => (clearTimeout(first), clearInterval(id));
  }, [race, mine]);
  return (
    <ol className="mt-6 w-full max-w-sm space-y-2 text-left">
      {rows.map((r, i) => (
        <li key={r.id} className={cn("flex justify-between rounded-xl bg-[var(--panel)] px-4 py-3 text-lg font-bold", r.id === "me" && "bg-[var(--gold)] text-[var(--ink)]")}>
          <span>
            {i + 1}. {r.name}
          </span>
          <span className="tabular-nums">{Math.round(r.dist)} {unit}</span>
        </li>
      ))}
    </ol>
  );
}

export function LulaCenter({ meet, canTalk }: { meet: Meet; canTalk: boolean }) {
  const save = useLula();
  const [entered, setEntered] = useState(false);
  const [here, setHere] = useState<Place | null>(null);
  const [panel, setPanel] = useState<PanelId>(null);
  const [view, setView] = useState<View>("walk");
  const [playing, setPlaying] = useState<{ id: string; made?: ArcadeGame } | null>(null);
  const [code, setCode] = useRoomCode();
  const voice = useVoice(code);
  const [lines, setLines] = useState<Record<string, string>>({});
  const [invite, setInvite] = useState<{ from: string; seed: number; game: string; left: number; going: boolean } | null>(null);
  const [racing, setRacing] = useState<{ seed: number; game: string } | null>(null);
  const controls = useRef<Controls>({ x: 0, y: 0, yaw: Math.PI, jump: null });
  const myDist = useRef(0);

  const bubble = useCallback((id: string, k: number) => {
    setLines((l) => ({ ...l, [id]: PHRASES[k] }));
    setTimeout(() => setLines((l) => Object.fromEntries(Object.entries(l).filter(([key, v]) => key !== id || v !== PHRASES[k]))), 4000);
  }, []);
  const room = useRoom(code, "center", EDGE, { name: save.name, look: save.look, drone: save.drone }, {
    say: bubble,
    race: (from, seed, n) => TOGETHER[n] && setInvite({ from, seed, game: TOGETHER[n], left: RACE_IN, going: false }),
  });

  // Keyboard walking. Off while a panel or a game has the keys.
  const frozen = !entered || panel !== null || view !== "walk" || playing !== null || racing !== null;
  const spot = SPOTS.find((s) => s.id === here);
  const act = useCallback(() => {
    if (here === "theater") setView("watch");
    else if (here) setPanel(here);
    if (here === "shop") setView("mirror");
  }, [here]);
  useKeys(controls, frozen, act);

  // The start of a race, counted down on each player's own clock.
  const counting = invite !== null;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setInvite((v) => v && { ...v, left: v.left - 1 }), 1000);
    return () => clearInterval(id);
  }, [counting]);
  if (invite && invite.left <= 0) {
    if (invite.going) {
      setRacing({ seed: invite.seed, game: invite.game });
      setPanel(null);
      setView("walk");
      setPlaying(null);
    }
    setInvite(null);
  }

  const { friends, dists, dist } = room;
  const race = useMemo<Race | undefined>(
    () =>
      racing === null
        ? undefined
        : {
            seed: racing.seed,
            gates: questions(racing.seed, 24),
            rivals: () => friends.filter((f) => dists.current.has(f.id)).map((f) => ({ id: f.id, name: f.name, dist: dists.current.get(f.id)! })),
            report: (d) => {
              myDist.current = d;
              dist(d);
            },
          },
    [racing, friends, dists, dist]
  );
  const close = () => {
    setPanel(null);
    setView("walk");
  };
  const go = (id: Place) => {
    const s = SPOTS.find((x) => x.id === id)!;
    close();
    controls.current.jump = { x: s.x, z: s.z, face: s.face };
  };
  const chip = "min-h-11 rounded-xl bg-[var(--deep)] px-3.5 text-sm font-bold hover:bg-[var(--panel)]";
  return (
    <div className="relative h-[calc(100dvh-7.25rem)] min-h-[30rem] select-none overflow-hidden bg-[var(--deep)] lg:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">The Lula Center</h1>
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={(e) => view === "walk" && lookAround(e, controls)}
      >
        <CenterScene look={save.look} controls={controls} view={view} friends={room.friends} poses={room.poses} lines={lines} onNear={setHere} onMove={room.move} paused={playing !== null || racing !== null} />
      </div>

      {!entered && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0A1533]/70 px-5 text-center">
          <p className="lula-shout text-5xl sm:text-7xl">The Lula Center</p>
          <p className="mt-4 max-w-md text-lg">
            You&apos;re <strong className="text-[var(--gold)]">{playerName(save.name)}</strong>. Move with the arrow keys or the stick. Drag to look around.
          </p>
          <button type="button" className="lula-btn mt-7 text-lg" onClick={() => setEntered(true)} autoFocus>
            Walk in
          </button>
        </div>
      )}

      {entered && (
        <>
          <nav aria-label="Go to" className="absolute left-3 top-3 z-10 flex max-w-[70%] flex-wrap gap-1.5">
            {SPOTS.map((s) => (
              <button key={s.id} type="button" className={cn(chip, here === s.id && "bg-[var(--gold)] text-[var(--ink)] hover:bg-[var(--gold)]")} onClick={() => go(s.id)}>
                {s.name}
              </button>
            ))}
            <Link href="/lula/outpost" className={cn(chip, "inline-flex items-center")}>
              Go outside
            </Link>
          </nav>
          {panel === null && view === "walk" && (
            <>
              <div className="absolute right-3 top-3 z-10 flex gap-1.5">
                {room.status === "in" && (
                  <button type="button" className={cn(chip, "inline-flex items-center gap-2")} onClick={() => setPanel("say")}>
                    <MessageCircle className="h-5 w-5" aria-hidden /> Say
                  </button>
                )}
                <button type="button" className={cn(chip, "inline-flex items-center gap-2")} onClick={() => setPanel("friends")}>
                  <Users className="h-5 w-5" aria-hidden />
                  {room.status === "in" ? `${room.friends.length + 1} here` : "Friends"}
                </button>
                <TalkButton voice={voice} />
              </div>
              <Stick controlsRef={controls} />
              {spot && (
                <button type="button" className="lula-btn absolute bottom-6 right-5 z-10 text-lg sm:left-1/2 sm:right-auto sm:-translate-x-1/2" onClick={act}>
                  {spot.verb}
                  <kbd className="hidden rounded-md bg-[#0F1E45]/15 px-2 text-sm [@media(pointer:fine)]:inline">E</kbd>
                </button>
              )}
            </>
          )}
          {view === "watch" && (
            <div className="absolute inset-x-0 bottom-6 z-10 flex flex-col items-center gap-3 px-4 text-center">
              <p className="rounded-xl bg-[var(--deep)] px-4 py-2 font-semibold">Now showing: clips from Proving Ground, our job simulators. Everyone sees the same thing at the same time.</p>
              <button type="button" className="lula-btn" onClick={close}>
                Get up
              </button>
            </div>
          )}

          {panel === "shop" && (
            <Panel title="Your look" onClose={close}>
              <Closet />
            </Panel>
          )}
          {panel === "gallery" && (
            <Panel title="The Makers" onClose={close}>
              <Exhibits />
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
          {panel === "arcade" && (
            <Panel title="Pick a game" onClose={close}>
              <ArcadeList
                friends={room.status === "in" ? room.friends.length : 0}
                busy={invite !== null}
                onPlay={(id, made) => (close(), setPlaying({ id, made }))}
                onTogether={(id) => {
                  const seed = Math.floor(Math.random() * 2 ** 31);
                  room.race(seed, TOGETHER.indexOf(id));
                  setInvite({ from: "You", seed, game: id, left: RACE_IN, going: true });
                  close();
                }}
              />
            </Panel>
          )}
          {panel === "friends" && (
            <Panel title="Friends" onClose={close}>
              <FriendsPanel meet={meet} canTalk={canTalk} code={code} setCode={setCode} status={room.status} friends={room.friends} voice={voice} />
            </Panel>
          )}
        </>
      )}

      {invite && (
        <div role="status" className="fixed inset-x-4 top-20 z-[60] mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-[var(--ink)]">
          <p className="text-lg font-bold">
            {invite.from === "You" ? `${game(invite.game)!.name} starts` : `${invite.from} wants to play ${game(invite.game)!.name}. Starts`} in {Math.max(0, invite.left)}
          </p>
          {invite.going ? (
            <span className="font-semibold">You&apos;re in</span>
          ) : (
            <button type="button" className="lula-btn" onClick={() => setInvite({ ...invite, going: true })}>
              I&apos;m in
            </button>
          )}
        </div>
      )}
      {playing && <GameStage id={playing.id} made={playing.made} onExit={() => setPlaying(null)} />}
      {/* eslint-disable-next-line react-hooks/refs -- the race reads its refs while driving, not while rendering */}
      {racing !== null && race && (
        <GameStage
          id={racing.game}
          race={race}
          standings={<Standings race={race} mine={myDist} unit={racing.game === "stack-up" ? "floors" : "m"} />}
          onExit={() => {
            setRacing(null);
            dists.current.clear();
            myDist.current = 0;
          }}
        />
      )}
    </div>
  );
}
