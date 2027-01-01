import { Andika, Anybody, Fredoka, Kanit, Lexend } from "next/font/google";
import "./lula.css";
import { CookieNotice } from "@/components/site/cookie-notice";
import { LulaShell } from "@/components/lula/shell";
import { TestBar } from "@/components/lula/test-bar";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { getLulaPlayer, getLulaWho, getSchool, hasFamily, isBigKid, isSignedIn, isTeacher } from "@/lib/lula/server";

export const metadata = { icons: { icon: "/images/lula/lula-crest-small.webp" } };

// For the elementary world. Its a, g, 1, l and I are easy to tell apart, for people learning to read.
const andika = Andika({ variable: "--font-little", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false });

// The shout for teens: wide, heavy and square-shouldered, like lettering on a ship.
const anybody = Anybody({ variable: "--font-lula", subsets: ["latin"], axes: ["wdth"], display: "swap" });
// The slanted lettering on the game's own name plates.
const kanit = Kanit({ variable: "--font-tag", subsets: ["latin"], style: "italic", weight: "700", display: "swap", preload: false });
// Everything you read. Lexend was drawn to be easy on people who find reading hard.
const lexend = Lexend({ variable: "--font-lexend", subsets: ["latin"], display: "swap" });
// Headings in LULA Littles.
const fredoka = Fredoka({ variable: "--font-pop", subsets: ["latin"], display: "swap", preload: false });

export default async function LulaLayout({ children }: { children: React.ReactNode }) {
  const [player, who, school, signedIn, bigKid, teacher, family] = await Promise.all([getLulaPlayer(), getLulaWho(), getSchool(), isSignedIn(), isBigKid(), isTeacher(), hasFamily()]);
  return (
    <LulaShell player={player} who={who} teacher={teacher} family={family} school={school} signedIn={signedIn} bigKid={bigKid} fontClass={[andika, anybody, kanit, lexend, fredoka].map((f) => f.variable).join(" ")}>
      {children}
      {/* The front door and the grown-ups' pages, never over a game. */}
      <CookieNotice only={["/lula", "/lula/family", "/lula/grown-ups"]} />
      {SAMPLE && <TestBar signedIn={signedIn} />}
    </LulaShell>
  );
}
