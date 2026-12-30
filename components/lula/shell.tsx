"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Star, UserRound, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { saveProgress } from "@/lib/actions/lula";
import { levelOf, totalPoints } from "@/lib/lula/buckets";
import { balance } from "@/lib/lula/wallet";
import { signOutAndForget } from "@/lib/network/sign-out";
import { switchToAccount, switchToGuest, useLula } from "@/lib/lula/progress";
import { useReading } from "@/lib/lula/little/say";
import type { School } from "@/lib/lula/school";
import type { LulaPlayer } from "@/lib/lula/server";

const LINKS = [
  { href: "/lula/outpost", label: "Outpost" },
  { href: "/lula/center", label: "The Center" },
  { href: "/lula/arcade", label: "Arcade", also: "/lula/play" },
  { href: "/lula/make", label: "Game Lab" },
  { href: "/lula/courses", label: "Courses", also: "/lula/learn" },
  { href: "/lula/tutors", label: "Educators", also: "/lula/studio" },
  { href: "/lula/projects", label: "Projects", also: "/lula/explore" },
  { href: "/lula/rewards", label: "Rewards", also: "/lula/reports" },
];

const LITTLE_LINKS = [
  { href: "/lula/little", label: "Paper Hill" },
  { href: "/lula/courses", label: "Classes" },
  { href: "/lula/tutors", label: "Teachers" },
  { href: "/lula/rewards", label: "Rewards", also: "/lula/reports" },
];
/** Pages that dress for whichever school the visitor is in. */
const SHARED = ["/lula/me", "/lula/courses", "/lula/tutors", "/lula/rewards", "/lula/reports"];
/** Where an elementary kid with an account can go. Everything else brings them home to the hill. */
const FOR_LITTLE = ["/lula/little", ...SHARED, "/lula/grown-ups", "/lula/family", "/lula/sign-in"];

export function LulaShell({ player, who, school, fontClass, children }: { player: LulaPlayer | null; who: "player" | "parent" | "guest"; school: School | null; fontClass: string; children: React.ReactNode }) {
  const path = usePathname();
  const save = useLula();
  const memberId = player?.memberId ?? null;
  useEffect(() => {
    if (memberId) switchToAccount(memberId, player!.save, saveProgress);
    else switchToGuest();
    // Only when the person changes; later saves flow from the browser up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId]);
  const router = useRouter();
  const lost = player?.school === "elementary" && !FOR_LITTLE.some((p) => path.startsWith(p));
  useEffect(() => {
    if (lost) router.replace("/lula/little");
  }, [lost, router]);
  const little = lost || path.startsWith("/lula/little") || (school === "elementary" && SHARED.some((p) => path.startsWith(p)));
  const links = little ? LITTLE_LINKS : LINKS;
  const { level, into, need } = levelOf(totalPoints(save.points));
  const points = balance(save).toLocaleString("en-US");
  const on = (l: { href: string; also?: string }) => path.startsWith(l.href) || (!!l.also && path.startsWith(l.also));

  return (
    <div className={cn("lula flex flex-col", fontClass, little && "little")}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-[var(--deep)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:px-6">
          <Link href={player?.school === "elementary" ? "/lula/little" : "/lula"} className="tessel-brand">
            <Image src="/images/lula/lula-logo-small.webp" unoptimized alt="LULA" width={120} height={40} />
          </Link>
          <nav aria-label="Lula" className="hidden xl:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={on(l) ? "page" : undefined} className={cn("flex h-16 items-center border-b-4 whitespace-nowrap border-transparent px-2.5 font-semibold text-[var(--soft)] hover:text-white", little ? "text-[15px]" : "lula-shout pt-1 text-[17px]", on(l) && "border-[var(--gold)] text-white")}>
                {l.label}
              </Link>
            ))}
          </nav>
          {little ? <ReadToggle /> : <div className="ml-auto flex items-center gap-2.5" aria-label={`Level ${level}. ${into} of ${need} points to the next level.`} role="img">
            <span className="h-3.5 w-24 -skew-x-12 overflow-hidden bg-[var(--panel)] max-sm:hidden xl:max-2xl:hidden">
              <span className="block h-full bg-[#5CF2D6] transition-[width] duration-700" style={{ width: `${(100 * into) / need}%` }} />
            </span>
            <span className={cn("whitespace-nowrap text-sm font-bold tabular-nums max-sm:hidden", player?.school && "xl:max-2xl:hidden")}>Level {level}</span>
          </div>}
          <Link href="/lula/rewards" aria-label={`${points} points to spend`} className={cn("flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-extrabold tabular-nums", little ? "bg-[var(--panel)]" : "bg-[var(--gold)] text-[var(--ink)]")}>
            <Star className="h-4 w-4 fill-current" aria-hidden />
            {points}
          </Link>
          {who === "player" && player?.school && (
            <Link href="/lula/me" aria-current={path === "/lula/me" ? "page" : undefined} className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 text-sm font-bold hover:bg-[var(--line)]">
              <UserRound className="h-4 w-4" aria-hidden />
              <span className="max-sm:sr-only">My page</span>
            </Link>
          )}
          {who !== "player" && (
            <Link href={who === "parent" ? "/lula/family" : "/lula/sign-in"} className="whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 py-2.5 text-sm font-bold hover:bg-[var(--line)]">
              {who === "parent" ? "My family" : "Sign in"}
            </Link>
          )}
        </div>
        <nav aria-label="Lula" className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] xl:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={on(l) ? "page" : undefined} className={cn("flex min-h-11 items-center whitespace-nowrap border-b-4 border-transparent px-3 font-semibold text-[var(--soft)]", little ? "text-sm" : "lula-shout pt-1 text-lg", on(l) && "border-[var(--gold)] text-white")}>
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {lost ? null : children}
      </main>
      <footer className="bg-[var(--deep)] px-4 py-8 text-sm text-[var(--soft)] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3">
          <p className="mr-auto">
            LULA is part of{" "}
            <Link href="/" className="font-semibold text-white underline underline-offset-4">
              Forever Forward
            </Link>
            .
          </p>
          <Link href="/lula/grown-ups" className="py-1.5 underline-offset-4 hover:underline">
            For grown-ups
          </Link>
          {who !== "guest" && (
            <button
              type="button"
              className="py-1.5 underline-offset-4 hover:underline"
              onClick={async () => {
                await signOutAndForget();
                window.location.assign("/lula");
              }}
            >
              Sign out
            </button>
          )}
          {!player?.school && (
            <Link href="/lula#schools" className="py-1.5 underline-offset-4 hover:underline">
              Change school
            </Link>
          )}
          <Link href="/privacy" className="py-1.5 underline-offset-4 hover:underline">
            Privacy
          </Link>
          {player?.meet !== undefined && player.meet !== "account" && <span>Your grown-up can see what you do here.</span>}
          <span>Need to talk? Call or text 988, any time.</span>
        </div>
      </footer>
    </div>
  );
}

function ReadToggle() {
  const [on, flip] = useReading();
  return (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className="ml-auto flex min-h-11 items-center gap-2 rounded-full bg-[var(--panel)] px-4 font-bold">
      {on ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
      <span className="hidden sm:inline">Read to me: {on ? "on" : "off"}</span>
      <span className="sr-only sm:hidden">Read to me</span>
    </button>
  );
}
