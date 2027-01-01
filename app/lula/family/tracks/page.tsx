import Link from "next/link";
import { BookOpen, Calculator, SpellCheck } from "lucide-react";
import { TracksNow } from "@/components/lula/family/tracks";
import { weekName } from "@/lib/lula/tracks/plan";
import { WEEKS } from "@/lib/lula/tracks/help";
import { AREAS, LEVELS, levelsFor, live, PICK, type Area, type Level, type TrackId } from "@/lib/lula/tracks/track";
import { pageMetadata } from "@/lib/seo/pages";
import { grownUp } from "./gate";
import "../../tracks.css";

export const metadata = pageMetadata(PICK);

const ICON = { reading: BookOpen, spelling: SpellCheck, math: Calculator };
const COLOR: Record<Area, string> = { reading: "#ff8fbf", spelling: "#ffc93c", math: "#6fd3ec" };
const LINE: Record<"low" | "high", Record<Area, string>> = {
  low: { reading: "A sound a week, with words and a short story.", spelling: "The same words as reading, spelled out loud, tapped or typed.", math: "Learn it, use it in a story, and get quicker." },
  high: { reading: "Short passages, new words, and how to back up an answer.", spelling: "The words people miss most, and how to remember them.", math: "The skills algebra stands on, and then algebra." },
};

export default async function FamilyTracksPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { for: one } = await searchParams;
  const family = await grownUp();
  if (!family)
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="lula-shout text-5xl sm:text-7xl">You pick the track. We help you teach it.</h1>
        <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[var(--soft)]">Reading, spelling and math for 1st, 2nd and 9th grade. Give your kid one short lesson a day for 30, 60, 90 or 180 days, and see how it&apos;s going.</p>
        <p className="mt-4 max-w-2xl text-xl leading-relaxed text-[var(--soft)]">Been a while since you did this kind of homework? Each week comes with a quick refresher for you. It&apos;s free.</p>
        <p className="mt-8 flex flex-wrap gap-4"><Link href="/lula/family#set-up" className="lula-btn">Set up your account</Link><Link href={`/lula/sign-in?next=${PICK}`} className="lula-btn lula-btn-quiet">Sign in</Link></p>
      </div>
    );
  const { kids } = family;
  const picked = kids.find((k) => k.id === one);
  const fits = (l: Level) => kids.filter((k) => levelsFor(k.grade, k.school)[0] === l);
  // Their own kids' grades first.
  const levels = [...LEVELS].sort((a, b) => Number(!!picked && levelsFor(picked.grade, picked.school)[0] === b.id) - Number(!!picked && levelsFor(picked.grade, picked.school)[0] === a.id) || fits(b.id).length - fits(a.id).length);
  return (
    <div className="trk mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="lula-shout text-4xl sm:text-6xl">Tracks</h1>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-[var(--soft)]">Pick a track and give it to your kid. Each one is a short lesson a day, and each week comes with help for you. Little kids only see what you pick. High schoolers can pick their own, too.</p>
      {kids.length ? (
        <section className="mt-8 rounded-2xl bg-[var(--panel)] p-5 sm:p-8" aria-labelledby="now">
          <h2 id="now" className="text-2xl font-extrabold">How it&apos;s going</h2>
          <div className="mt-4 grid gap-x-10 gap-y-6 lg:grid-cols-2">
            {kids.map((k, i) => (
              <div key={k.id}>
                <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 text-xl font-extrabold">{k.name}<Link href={`/lula/family?kid=${i + 1}&tab=learning`} className="text-base font-semibold underline underline-offset-4">See scores</Link></h3>
                <TracksNow k={k} />
              </div>
            ))}
          </div>
        </section>
      ) : <p className="mt-8 rounded-2xl bg-[var(--panel)] p-5 text-lg sm:p-8"><Link href="/lula/family" className="font-bold underline underline-offset-4">Add your kid</Link> first, then give them a track.</p>}
      <div id="pick" className="mt-10 scroll-mt-24">{picked && <p className="text-xl font-bold">Pick one for {picked.name}.</p>}</div>
      {levels.map((l) => {
        const who = fits(l.id);
        return (
          <section key={l.id} className="mb-10 mt-4" aria-labelledby={`g${l.id}`}>
            <h2 id={`g${l.id}`} className="text-3xl font-extrabold">{l.name}{who.length > 0 && <span className="ml-3 text-lg font-semibold text-[var(--soft)]">A good fit for {who.map((k) => k.name).join(" and ")}</span>}</h2>
            <ul className="mt-4 grid gap-4 md:grid-cols-3">
              {AREAS.map((a) => {
                const id: TrackId = `${a.id}-${l.id}`, Icon = ICON[a.id], on = kids.filter((k) => live(k.record.tracks[id]));
                return (
                  <li key={id}>
                    <Link href={`${PICK}/${id}${picked ? `?for=${picked.id}` : ""}`} className="trk-card flex h-full flex-col overflow-hidden">
                      <span className="flex items-center gap-3 px-5 py-4 text-[#101d38]" style={{ background: COLOR[a.id] }}><Icon className="h-8 w-8" strokeWidth={2.4} aria-hidden /><span className="text-2xl font-extrabold">{a.name}</span></span>
                      <span className="flex flex-1 flex-col p-5">
                        <span className="text-lg leading-snug">{LINE[l.id === "9" ? "high" : "low"][a.id]}</span>
                        <span className="mt-3 flex-1 text-[var(--soft)]">Starts with {weekName(id, 0)}. Ends with {weekName(id, WEEKS - 1)}.</span>
                        {on.length > 0 && <span className="mt-3 font-bold text-[var(--good)]">{on.map((k) => k.name).join(" and ")} {on.length === 1 ? "is" : "are"} on this one</span>}
                        <span className="mt-4 font-extrabold underline underline-offset-4">Open it</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
