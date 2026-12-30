import { Andika, Saira } from "next/font/google";
import "./lula.css";
import { LulaShell } from "@/components/lula/shell";
import { getLulaPlayer, getLulaWho, getSchool } from "@/lib/lula/server";

export const metadata = { icons: { icon: "/images/lula/lula-crest-small.webp" } };

// For the elementary world. Its a, g, 1, l and I are easy to tell apart, for people learning to read.
const andika = Andika({ variable: "--font-little", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false });

// The shout: wide awake, leaning forward, like a team name across a jersey.
const saira = Saira({ variable: "--font-lula", subsets: ["latin"], style: "italic", weight: "900", display: "swap" });

export default async function LulaLayout({ children }: { children: React.ReactNode }) {
  const [player, who, school] = await Promise.all([getLulaPlayer(), getLulaWho(), getSchool()]);
  return (
    <LulaShell player={player} who={who} school={school} fontClass={`${andika.variable} ${saira.variable}`}>
      {children}
    </LulaShell>
  );
}
