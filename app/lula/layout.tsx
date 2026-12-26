import { Andika } from "next/font/google";
import "./lula.css";
import { LulaShell } from "@/components/lula/shell";
import { getLulaPlayer, getLulaWho, getSchool } from "@/lib/lula/server";

// For the elementary world. Its a, g, 1, l and I are easy to tell apart, for people learning to read.
const andika = Andika({ variable: "--font-little", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false });

export default async function LulaLayout({ children }: { children: React.ReactNode }) {
  const [player, who, school] = await Promise.all([getLulaPlayer(), getLulaWho(), getSchool()]);
  return (
    <LulaShell player={player} who={who} school={school} fontClass={andika.variable}>
      {children}
    </LulaShell>
  );
}
