"use client";

import Image from "next/image";
import Link from "next/link";
import { startActivityClock } from "@/lib/lula/progress";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SchoolProvider } from "./school-context";
import { BookOpen, Building2, Clock, Gamepad2, Gift, Globe, GraduationCap, House, LogOut, Megaphone, Menu, Presentation, Route, Scissors, Star, UserRound, Volume2, VolumeX, Wrench, Users, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { saveProgress } from "@/lib/actions/lula";
import { levelOf, levelPoints } from "@/lib/lula/level";
import { EarnedBar, useDay } from "./levels";
import { balance } from "@/lib/lula/wallet";
import { leaveLula } from "@/lib/lula/leave";
import { retryProgress, switchToAccount, switchToGuest, useLula } from "@/lib/lula/progress";
import { BAND_COOKIE, DECK } from "@/lib/lula/little/deck/deck";
import { useReading } from "@/lib/lula/little/say";
import { SCHOOL_COOKIE, type School } from "@/lib/lula/school";
import { useMuted } from "@/lib/lula/sound";
import { PICK } from "@/lib/lula/tracks/track";
import type { LulaPlayer } from "@/lib/lula/server";
import { ASK_SPRIG, AskSprig, openSprig, sprigIsHere } from "./ask-sprig";
import { FreeTime } from "./free-time";
import { LittlesLogo, PoweredBy } from "./logos";
import { GoalStrip } from "./rewards/goal-strip";

const LINKS = [
  { href: "/lula/base", label: "My base" },
  { href: "/lula/center", label: "The Center" },
  { href: "/lula/arcade", label: "Arcade", also: "/lula/play" },
  { href: "/lula/courses", label: "Courses", also: "/lula/learn" },
  { href: "/lula/tracks", label: "Tracks" },
  { href: "/lula/projects", label: "Projects", also: "/lula/explore" },
  { href: "/lula/educators", label: "Educators" },
  { href: "/lula/rewards", label: "Rewards", also: "/lula/reports" },
];
/** These belong to one kid, so they show up once that kid signs in. */
const OWN = ["/lula/base", "/lula/tracks"];
/** The five a thumb can reach on a phone. Everything else is in the menu. */
const DOCK = [
  { href: "/lula/base", label: "Base", icon: House },
  { href: "/lula/arcade", label: "Play", also: "/lula/play", icon: Gamepad2 },
  { href: "/lula/courses", label: "Learn", also: "/lula/learn", icon: GraduationCap },
  { href: "/lula/projects", label: "Make", also: "/lula/explore", icon: Wrench },
  { href: "/lula/rewards", label: "Rewards", also: "/lula/reports", icon: Gift },
];

type Tab = { href: string; label: string; also?: string | string[] };
/** A kid's own dashboard. First in the menu, and only there once they sign in. */
const MY_PLANET: Tab = { href: "/lula/little/planet", label: "My Planet", also: "/lula/little/tracks" };
const LITTLE_LINKS: Tab[] = [
  { href: "/lula/little", label: "Home" },
  { href: "/lula/little/library", label: "Library" },
  { href: "/lula/little/activities", label: "Activities" },
  { href: "/lula/little/rewards", label: "Rewards", also: "/lula/reports" },
  { href: "/lula/little/teachers", label: "Teachers" },
];
const LITTLE_DOCK = [House, BookOpen, Scissors, Star];
const LITTLE_DOCK_LINKS = [...LITTLE_LINKS.slice(0, 3), LITTLE_LINKS.find((l) => l.label === "Rewards")!];
/** 3rd to 5th grade. Same planet, rewards and teachers, harder things to do. */
const BIG_LINKS: Tab[] = [
  { href: DECK, label: "Sky Deck" },
  { href: `${DECK}/games`, label: "Activities", also: [`${DECK}/make`, `${DECK}/mystery`, "/lula/little/activities"] },
  { href: `${DECK}/library`, label: "Library", also: "/lula/little/library" },
  { href: `${DECK}/city`, label: "LULA Center" },
  { href: "/lula/little/rewards", label: "Rewards", also: "/lula/reports" },
  { href: "/lula/little/teachers", label: "Teachers" },
];
const BIG_DOCK = [House, Gamepad2, BookOpen, Building2];
/** Always last, in its own button. */
const FULL_SYNC = { href: "/lula/little/full-sync", label: "Full Sync" };
/** The only two pages both sides use. Classes, rewards and educators are separate places. */
const SHARED = ["/lula/me", "/lula/reports"];
/** Where an elementary kid with an account can go. Everything else brings them home to the hill. */
const FOR_LITTLE = ["/lula/little", ...SHARED, "/lula/grown-ups", "/lula/family", "/lula/sign-in"];
/** The grown-up's own account: name, password, email, signing out, closing it. */
const ACCOUNT = "/lula/family/account";
/** A grown-up's side. They follow their kids from here; the games and worlds are for the kids' own sign-ins. */
const PARENT_LINKS = [
  { href: "/lula/family", label: "My family" },
  { href: PICK, label: "Tracks" },
  { href: "/lula/educators", label: "Educators", also: "/lula/little/teachers" },
  { href: "/lula/grown-ups", label: "How LULA works" },
  { href: ACCOUNT, label: "Account" },
];
const PARENT_DOCK = [Users, Route, GraduationCap, BookOpen, UserRound];
/** "/lula/courses/": what one class is about, so a parent can read it before signing a teen up. Old links to a kid's lessons go to Tracks. */
const FOR_PARENT = [...PARENT_LINKS.map((l) => l.href), "/lula/courses/", "/lula/sign-in", "/lula/little/teachers", "/lula/rewards", "/lula/little/rewards", "/lula/little/tracks"];

/** An educator's side: their students, lessons, hours and page. The kids' world is one tap away. */
const STUDIO = "/lula/studio";
const FAMILY = { href: "/lula/family", label: "My family" };
const STUDIO_LINKS = [
  { href: STUDIO, label: "Today" },
  { href: `${STUDIO}/students`, label: "Students" },
  { href: `${STUDIO}/lessons`, label: "Lessons", also: `${STUDIO}/course` },
  { href: `${STUDIO}/hours`, label: "Hours" },
  { href: `${STUDIO}/post`, label: "Post" },
  { href: `${STUDIO}/me`, label: "My page" },
];
const STUDIO_DOCK = [House, Users, BookOpen, Clock, Megaphone];

export function LulaShell({ player, who, teacher = false, family = false, school, signedIn, bigKid, fontClass, children }: { /** Signed in to teach: an educator, or Forever Forward staff. */ teacher?: boolean; /** Has a family page of their own. */ family?: boolean; /** In 3rd to 5th grade, or picked that side. */ bigKid: boolean;  player: LulaPlayer | null; who: "player" | "parent" | "guest"; school: School | null; /** Points, levels and planets belong to an account. */ signedIn: boolean; fontClass: string; children: React.ReactNode }) {
  const path = usePathname();
  const save = useLula();
  const memberId = player?.memberId ?? null;
  useEffect(startActivityClock, [path, memberId]);
  useEffect(() => {
    if (memberId) switchToAccount(memberId, player!.save, saveProgress, !!player!.school || who === "parent");
    else switchToGuest();
    window.addEventListener("online", retryProgress);
    return () => window.removeEventListener("online", retryProgress);
    // Only when the person changes; later saves flow from the browser up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId]);
  const router = useRouter();
  const parent = who === "parent";
  // An educator at work: in their studio, or on their own family page.
  const desk = teacher && (path.startsWith(STUDIO) || (family && path.startsWith(FAMILY.href)));
  // Grown-ups get a plain header: no points, no sound, and Sign out where they can see it.
  const grown = parent || desk;
  const lostKid = player?.school === "elementary" && !FOR_LITTLE.some((p) => path.startsWith(p));
  const lost = lostKid || (parent && !FOR_PARENT.some((p) => path.startsWith(p)));
  useEffect(() => {
    if (lost) router.replace(parent ? "/lula/family" : bigKid ? DECK : "/lula/little");
  }, [lost, router, bigKid, parent]);
  // A kid usually signs in next.
  const leave = () => leaveLula(parent || teacher ? "/lula/sign-in" : "/lula");
  const little = lostKid || path.startsWith("/lula/little") || (!parent && school === "elementary" && SHARED.some((p) => path.startsWith(p)));
  // The two home pages say which side they're on. Everywhere else in Littles keeps it.
  const side = path.startsWith(DECK) ? true : path === "/lula/little" ? false : null;
  const [kept, setKept] = useState(bigKid);
  if (side !== null && side !== kept) setKept(side);
  const big = little && (side ?? kept);
  useEffect(() => {
    if (side !== null) document.cookie = `${BAND_COOKIE}=${side ? "g35" : "k2"}; max-age=${180 * 86_400}; path=/lula; samesite=lax`;
  }, [side]);
  const home = big ? DECK : "/lula/little";
  const mine = signedIn ? [MY_PLANET] : [];
  const links: Tab[] = parent ? PARENT_LINKS : desk ? [...STUDIO_LINKS, ...(family ? [FAMILY, { href: ACCOUNT, label: "Account" }] : [])] : big ? [...mine, ...BIG_LINKS] : little ? [...mine, ...LITTLE_LINKS] : LINKS.filter((l) => (signedIn || !OWN.includes(l.href)) && (school !== "middle" || l.href !== "/lula/tracks"));
  const { level, into, need } = levelOf(levelPoints(save));
  const points = balance(save).toLocaleString("en-US");
  // The real numbers are on the device. Show nothing until they load, never a made-up 100.
  const known = !!useDay();
  const on = (l: Tab) => !(l.href === FAMILY.href && path.startsWith(ACCOUNT)) && (l.href === "/lula/little" || l.href === DECK || l.href === STUDIO || (parent && l.href === FAMILY.href) ? path === l.href : path.startsWith(l.href)) || [l.also ?? []].flat().some((a) => path.startsWith(a));
  // Sprig's help desk is for grown-ups, never for a kid who's signed in.
  const sprig = parent || (teacher && family) || !signedIn;
  const sprigHere = sprig && (parent || sprigIsHere(path));
  const [menu, setMenu] = useState<string | null>(null);
  // It closes itself when you get where you were going.
  const open = menu === path;
  // Somebody who came straight to Littles from a link stays in Littles.
  const newLittle = little && !school && !parent;
  useEffect(() => {
    if (!newLittle) return;
    document.cookie = `${SCHOOL_COOKIE}=elementary; max-age=${180 * 86_400}; path=/lula; samesite=lax`;
    router.refresh();
  }, [newLittle, router]);
  const dock = parent ? PARENT_DOCK.map((icon, i) => ({ ...PARENT_LINKS[i], label: i === 3 ? "How it works" : PARENT_LINKS[i].label, icon })) : desk ? STUDIO_DOCK.map((icon, i) => ({ ...STUDIO_LINKS[i], icon })) : big || little ? [
    // Five fit under a thumb. Signed in, their planet takes the home spot on Sky Deck and the last one on Paper Hill.
    ...(signedIn ? [{ ...MY_PLANET, icon: Globe }] : []),
    ...(big ? BIG_DOCK.map((icon, i) => ({ ...BIG_LINKS[i], icon })).slice(signedIn ? 1 : 0) : LITTLE_DOCK.map((icon, i) => ({ ...LITTLE_DOCK_LINKS[i], icon })).slice(0, signedIn ? 3 : 4)),
    { ...FULL_SYNC, icon: Zap },
  ].map((l) => (l.label === "LULA Center" ? { ...l, label: "Center" } : l)) : signedIn ? DOCK : [{ href: "/lula/center", label: "Center", icon: Building2 }, ...DOCK.slice(1)];

  return (
    <div className={cn("lula flex flex-col", fontClass, little && "little", big && "big")}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className={cn("sticky top-0 z-40", little ? "bg-[#fffdf5] shadow-[0_3px_0_#ead7ad]" : "bg-[var(--deep)]")}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:px-6">
          <Link href={parent ? "/lula/family" : desk ? STUDIO : little ? home : player?.school ? "/lula/base" : "/lula"} aria-label={little ? "LULA Littles, home" : "LULA, home"} className={little ? "shrink-0" : "tessel-brand"}>
            {little ? <LittlesLogo /> : <Image src="/images/lula/lula-logo-small.webp" unoptimized alt="" width={120} height={40} />}
          </Link>
          <nav aria-label="LULA" className={cn("hidden lg:ml-2", parent ? "md:flex" : desk ? "lg:flex" : "xl:flex")}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={on(l) ? "page" : undefined} className={cn("flex h-16 items-center border-b-4 whitespace-nowrap border-transparent px-2 font-semibold text-[var(--soft)]", little ? "rounded-t-xl px-3 text-lg hover:bg-[#ffe9b8] hover:text-[#101d38]" : "text-[15px] hover:text-white", big && l.label === "Teachers" && "xl:max-2xl:hidden", on(l) && (big ? "border-[var(--gold)] text-[#fff]" : little ? "border-[var(--gold)] text-[#101d38]" : "border-[var(--gold)] text-white"))}>
                {l.label}
              </Link>
            ))}
            {little && !grown && (
              <Link href={FULL_SYNC.href} aria-current={on(FULL_SYNC) ? "page" : undefined} className="sync-button ml-3 self-center">
                <Zap className="h-5 w-5 fill-current" aria-hidden /> {FULL_SYNC.label}
              </Link>
            )}
          </nav>
          {desk ? (
            <Link href="/lula/base" className="ml-auto flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-bold text-[var(--soft)] hover:bg-[var(--panel)] hover:text-white">
              <Gamepad2 className="h-4 w-4" aria-hidden />
              <span className="max-sm:sr-only">See what kids see</span>
            </Link>
          ) : parent ? <span className="ml-auto" /> : path.startsWith(DECK) ? <SoundToggle /> : little ? <ReadToggle /> : <><SoundToggle /> <div className={cn("flex items-center gap-2.5", !known && "invisible")} hidden={!signedIn} aria-label={`Level ${level}. ${into} of ${need} points to the next level.`} role="img">
            {/* Signed in, the bar gives half its room to Sign out. */}
            <span className={cn("h-3.5 w-24 -skew-x-12 overflow-hidden bg-[var(--panel)] max-sm:hidden xl:max-2xl:hidden", who === "player" && !grown && "2xl:w-12")}>
              <span className="block h-full bg-[var(--gold)] transition-[width] duration-700" style={{ width: `${(100 * into) / need}%` }} />
            </span>
            <span className={cn("whitespace-nowrap text-sm font-bold tabular-nums max-sm:hidden xl:max-2xl:hidden")}>Level {level}</span>
          </div></>}
          {teacher && !desk && (
            <Link href={STUDIO} className={cn("flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-[var(--gold)] px-3 text-sm font-extrabold", little ? "text-[#101d38]" : "text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--ink)]")}>
              <Presentation className="h-4 w-4" aria-hidden />
              <span className="max-sm:sr-only">My studio</span>
            </Link>
          )}
          <Link hidden={!signedIn || desk} href={little ? "/lula/little/rewards" : "/lula/rewards"} aria-label={known ? `${points} points to spend` : "Your points"} className={cn("flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-extrabold tabular-nums", little ? "bg-[var(--panel)]" : "bg-[var(--gold)] text-[var(--ink)]")}>
            <Star className="h-4 w-4 fill-current" aria-hidden />
            <span className={cn(!known && "invisible")}>{points}</span>
          </Link>
          {who === "player" && player?.school && (
            <Link href="/lula/me" title="My page" aria-current={path === "/lula/me" ? "page" : undefined} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 text-sm font-bold hover:bg-[var(--line)]">
              <UserRound className="h-4 w-4" aria-hidden />
              {/* The Littles bar is full on a wide screen, so the two account buttons show their pictures only. */}
              <span className={cn("max-sm:sr-only", little && "xl:sr-only")}>My page</span>
            </Link>
          )}
          {who === "guest" && (
            <Link href="/lula/sign-in" className={cn("whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 py-2.5 text-sm font-bold hover:bg-[var(--line)]", little && "max-sm:hidden")}>
              Sign in
            </Link>
          )}
          {grown && (
            <button type="button" onClick={leave} className="min-h-11 whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 text-sm font-bold hover:bg-[var(--line)]">
              Sign out
            </button>
          )}
          {/* A kid on a wide screen has no menu button, so Sign out sits up here. On smaller screens it is in the menu. */}
          {who === "player" && !grown && (
            <button type="button" onClick={leave} title="Sign out" className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 text-sm font-bold hover:bg-[var(--line)] max-xl:hidden">
              <LogOut className="h-4 w-4" aria-hidden />
              <span className={cn(little && "sr-only")}>Sign out</span>
            </button>
          )}
          <button type="button" aria-expanded={open} aria-controls="lula-menu" aria-label="Menu" onClick={() => setMenu(open ? null : path)} className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--panel)]", parent ? "md:hidden" : desk ? "lg:hidden" : "xl:hidden")}>
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
        {open && (
          <nav aria-label="LULA menu" id="lula-menu" className="max-h-[calc(100dvh-8.25rem)] overflow-y-auto border-t-2 border-[var(--panel)] px-3 pb-4 xl:hidden">
            <ul className="mx-auto grid max-w-3xl sm:grid-cols-2 sm:gap-x-6">
              {[...links, ...(teacher && !desk ? [{ href: STUDIO, label: "My studio" }] : []), ...(little && who === "guest" ? [{ href: "/lula/sign-in", label: "Sign in" }] : [])].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} aria-current={on(l) ? "page" : undefined} className={cn("flex min-h-14 items-center border-b border-[var(--line)] px-2 text-xl font-bold", on(l) && !little && "text-[var(--gold)]")}>
                    {l.label}
                  </Link>
                </li>
              ))}
              {who !== "guest" && (
                <li>
                  <button type="button" onClick={leave} className="flex min-h-14 w-full items-center gap-2.5 border-b border-[var(--line)] px-2 text-left text-xl font-bold">
                    <LogOut className="h-5 w-5" aria-hidden /> Sign out
                  </button>
                </li>
              )}
            </ul>
            {little && !grown && (
              <Link href={FULL_SYNC.href} className="sync-button mx-auto mt-4 flex w-full max-w-3xl !min-h-16 justify-center !text-2xl">
                <Zap className="h-6 w-6 fill-current" aria-hidden /> {FULL_SYNC.label}
              </Link>
            )}
          </nav>
        )}
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {!grown && <EarnedBar />}
        {!grown && <GoalStrip path={path} />}
        {lost ? null : <SchoolProvider value={player?.school ?? school}><FreeTime guest={who === "guest" && !signedIn} little={little} path={path}>{children}</FreeTime></SchoolProvider>}
      </main>
      <footer className="bg-[var(--deep)] px-4 py-8 text-sm text-[var(--soft)] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3">
          <p className="mr-auto">
            <PoweredBy />
          </p>
          <Link href={little ? "/lula/little/teachers" : "/lula/educators"} className="py-1.5 underline-offset-4 hover:underline">
            {little ? "Teachers" : "Educators"}
          </Link>
          <Link href="/lula/grown-ups" className="py-1.5 underline-offset-4 hover:underline">
            For grown-ups
          </Link>
          {sprig && (
            <Link
              href={ASK_SPRIG}
              className="py-1.5 underline-offset-4 hover:underline"
              onClick={(e) => {
                if (!sprigHere) return;
                e.preventDefault();
                openSprig();
              }}
            >
              Grown-ups: ask Sprig
            </Link>
          )}
          {who !== "guest" && (
            <button
              type="button"
              className="py-1.5 underline-offset-4 hover:underline"
              onClick={leave}
            >
              Sign out
            </button>
          )}
          {!player?.school && !parent && (
            <Link href="/lula#schools" className="py-1.5 underline-offset-4 hover:underline">
              Change grade level
            </Link>
          )}
          <Link href="/privacy" className="py-1.5 underline-offset-4 hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="py-1.5 underline-offset-4 hover:underline">
            Terms
          </Link>
          <Link href="/accessibility" className="py-1.5 underline-offset-4 hover:underline">
            Accessibility
          </Link>
          {player?.meet !== undefined && player.meet !== "account" && <span>Your grown-up, and anyone they invite, can see what you do here.</span>}
          <span>Need to talk? Call or text 988, any time.</span>
        </div>
      </footer>
      <nav aria-label="Quick links" className="dock md:hidden">
        {dock.map(({ icon: Icon, ...l }) => (
          <Link key={l.href} href={l.href} aria-current={on(l) ? "page" : undefined} data-sync={l.href === FULL_SYNC.href || undefined}>
            <Icon className="h-6 w-6" aria-hidden />
            {l.label}
          </Link>
        ))}
      </nav>
      {sprig && <AskSprig here={sprigHere} family={family} />}
    </div>
  );
}

function ReadToggle() {
  const [on, flip] = useReading();
  return (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className="ml-auto flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--panel)] px-4 font-bold xl:max-2xl:px-3">
      {on ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
      <span className="hidden sm:inline">Read<span className="xl:max-2xl:hidden"> to me</span>: {on ? "on" : "off"}</span>
      <span className="sr-only sm:hidden">Read to me</span>
    </button>
  );
}

function SoundToggle() {
  const [muted, flip] = useMuted();
  return (
    <button type="button" onClick={flip} aria-label={muted ? "Turn sound on" : "Turn sound off"} className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--soft)] hover:bg-[var(--panel)] hover:text-white">
      {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
    </button>
  );
}
