import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HearWords } from "@/components/lula/family/hear";
import { MathModel } from "@/components/lula/tracks/models";
import { dueName, weekName } from "@/lib/lula/tracks/plan";
import { WEEKS, weekHelp } from "@/lib/lula/tracks/help";
import type { Problem } from "@/lib/lula/tracks/math-kit";
import { areaOf, helpHref, isTrackId, live, PICK, trackName, weekNow } from "@/lib/lula/tracks/track";
import { generateSiteMetadata } from "@/lib/seo/metadata";
import { grownUp } from "../../gate";
import "../../../../tracks.css";

type Props = { params: Promise<{ id: string; week: string }> };
const at = (week: string) => (/^\d{1,2}$/.test(week) && Number(week) >= 1 && Number(week) <= WEEKS ? Number(week) - 1 : null);
export async function generateMetadata({ params }: Props) {
  const { id, week } = await params, w = at(week);
  return isTrackId(id) && w !== null ? generateSiteMetadata({ title: `How to help with ${weekName(id, w)}`, description: "A quick refresher for parents.", path: helpHref(id, w), noIndex: true }) : {};
}
const h2 = "text-2xl font-extrabold";
const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-8";
const shown = (s: string) => s.replace("_", "___");

function Sum({ p, open = false }: { p: Problem; /** Shown worked out. */ open?: boolean }) {
  const steps = <><ol className="mt-2 space-y-1 text-lg">{p.why.map((w) => <li key={w}>{w}</li>)}</ol><p className="mt-2 text-lg font-extrabold">Answer: {p.answer}</p></>;
  return (
    <div>
      <p className="text-xl font-bold leading-snug">{shown(p.ask)}</p>
      {p.model && <div className="my-4 max-w-sm"><MathModel m={p.model} /></div>}
      {open ? steps : <details className="mt-1"><summary className="min-h-11 cursor-pointer content-center font-semibold underline underline-offset-4">Show how</summary>{steps}</details>}
    </div>
  );
}

export default async function WeekHelpPage({ params }: Props) {
  const { id, week } = await params;
  const w = at(week);
  if (!isTrackId(id) || w === null) notFound();
  const family = await grownUp();
  if (!family) redirect(PICK);
  const h = weekHelp(id, w), area = areaOf(id).id;
  const kids = family.kids.flatMap((k) => {
    const t = k.record.tracks[id];
    if (!t) return [];
    const score = t.weeks[w], now = weekNow(t) === w;
    const missed = live(t) ? [...new Set(Object.keys(t.due).filter((key) => Number.parseInt(key, 10) === w).map((key) => dueName(id, key)).filter(Boolean))] : [];
    return score || now || missed.length ? [{ name: k.name, now, score, day: (t.days.length % 5) + 1, missed: area === "math" ? [] : missed }] : [];
  });
  return (
    <div className="trk mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={`${PICK}/${id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"><span className="first-letter:uppercase">{trackName(id)}</span></Link>
      <h1 className="lula-shout mt-1 text-4xl sm:text-6xl">{h.skill}</h1>
      {kids.map((k) => (
        <p key={k.name} className="mt-4 rounded-2xl border-2 border-[var(--good)] p-4 text-lg">
          <strong>{k.name}</strong> {k.now ? `is here now, on day ${k.day} of 5.` : "did this week."}{k.score && ` Got ${k.score[0]} of ${k.score[1]} on the check.`}{k.missed.length > 0 && <> Worth practicing: <strong>{k.missed.join(", ")}</strong>.</>}
        </p>
      ))}
      <section className="mt-8" aria-labelledby="idea">
        <h2 id="idea" className={h2}>A quick refresher</h2>
        <p className="mt-2 max-w-[65ch] text-xl leading-relaxed">{h.idea}</p>
        <p className="mt-4 max-w-[65ch] text-lg text-[var(--soft)]">In the lesson, we tell them: &ldquo;{h.teach.trim()}&rdquo;</p>
      </section>
      {h.worked && h.worked.length > 0 && (
        <section className={`${card} mt-8`} aria-labelledby="worked">
          <h2 id="worked" className={h2}>See one worked out</h2>
          <div className="mt-4 grid gap-8 md:grid-cols-2">{h.worked.map((p, i) => <Sum key={i} p={p} open />)}</div>
        </section>
      )}
      {h.words && (
        <section className={`${card} mt-8`} aria-labelledby="words">
          <h2 id="words" className={h2}>This week&apos;s words</h2>
          <p className="mb-4 mt-1 text-[var(--soft)]">Tap one to hear it.</p>
          <HearWords words={h.words} />
          {h.know && <><h3 className="mb-3 mt-6 text-lg font-bold">Just learn these. They don&apos;t follow the rule.</h3><HearWords words={h.know.map((word) => ({ word }))} /></>}
        </section>
      )}
      {h.vocab && (
        <section className={`${card} mt-8`} aria-labelledby="vocab">
          <h2 id="vocab" className={h2}>This week&apos;s words</h2>
          <dl className="mt-3 divide-y divide-[var(--line)]">{h.vocab.map((v) => <div key={v.word} className="grid gap-x-6 py-3 text-lg sm:grid-cols-[14rem_1fr]"><dt className="text-xl font-bold">{v.word}</dt><dd>{v.means}</dd></div>)}</dl>
        </section>
      )}
      <section className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
        <div>
          <h2 className={h2}>If they get stuck</h2>
          <p className="mt-2 text-lg leading-relaxed">{h.stuck}</p>
        </div>
        <div>
          <h2 className={h2}>Five minutes, no screen</h2>
          <p className="mt-2 text-lg leading-relaxed">{h.home}</p>
        </div>
      </section>
      {h.tries && h.tries.length > 0 && (
        <section className={`${card} mt-8`} aria-labelledby="tries">
          <h2 id="tries" className={h2}>Try these together</h2>
          <p className="mt-1 text-[var(--soft)]">Extra problems, just for the two of you.</p>
          <div className="mt-5 grid gap-8 md:grid-cols-2">{h.tries.map((p, i) => <Sum key={i} p={p} />)}</div>
        </section>
      )}
      {h.story && (
        <section className={`${card} mt-8`} aria-labelledby="story">
          <h2 id="story" className={h2}>{h.story.title}</h2>
          <div className="mt-3 max-w-[65ch] space-y-4 text-lg leading-relaxed">{h.story.text.split("\n\n").map((p) => <p key={p}>{p}</p>)}</div>
          <h3 className="mt-6 text-lg font-bold">Questions they&apos;ll get</h3>
          <ul className="mt-1 divide-y divide-[var(--line)]">{h.story.asks.map((a) => <li key={a.q} className="py-2"><p className="text-lg">{a.q}</p><details><summary className="min-h-11 cursor-pointer content-center font-semibold underline underline-offset-4">Show the answer</summary><p className="pb-2 text-lg font-bold">{a.right}</p></details></li>)}</ul>
        </section>
      )}
      <section className="mt-8" aria-labelledby="days">
        <h2 id="days" className={h2}>What they do each day</h2>
        <ol className="mt-3 space-y-2 text-lg leading-snug">{h.days.map((d, i) => <li key={d} className="grid grid-cols-[4rem_1fr]"><strong>Day {i + 1}</strong><span>{d}</span></li>)}</ol>
      </section>
      <nav aria-label="Other weeks" className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-[var(--line)] pt-5 font-semibold">
        {w > 0 ? <Link href={helpHref(id, w - 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">Before: {weekName(id, w - 1)}</Link> : <span />}
        {w < WEEKS - 1 && <Link href={helpHref(id, w + 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">Next: {weekName(id, w + 1)}</Link>}
      </nav>
    </div>
  );
}
