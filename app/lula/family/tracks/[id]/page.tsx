import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Assign } from "@/components/lula/family/assign";
import { StopTrack } from "@/components/lula/family/tracks";
import { TrackReport } from "@/components/lula/tracks/report";
import { weekName } from "@/lib/lula/tracks/plan";
import { WEEKS, weekHelp } from "@/lib/lula/tracks/help";
import { areaOf, helpHref, isTrackId, levelOf, levelsFor, live, PICK, STAGE, STAGES, trackName, WEEK, weekNow, type Area } from "@/lib/lula/tracks/track";
import { generateSiteMetadata } from "@/lib/seo/metadata";
import { grownUp } from "../gate";
import "../../../tracks.css";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ for?: string }> };
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return isTrackId(id) ? generateSiteMetadata({ title: `${trackName(id)}, for parents`, description: "Give this track to your kid, and see how to help.", path: `${PICK}/${id}`, noIndex: true }) : {};
}
/** How to sit with them, whatever the week is. */
const SIT: Record<Area, string[]> = {
  reading: ["Let them try the whole word before you step in. Count to five in your head.", "Don't say the word for them right away. Ask for the first part, then the next.", "When they get it, have them read the whole sentence again."],
  spelling: ["Say the word, then use it in a sentence. They say it back.", "Have them tap a finger for each sound, then write it and check.", "Fix only the part they missed. The rest was right, so tell them so."],
  math: ["Ask them to tell you what the problem is asking before they start.", "If they're stuck, draw it or use real things. Then go back to the numbers.", "Right or wrong, ask, \"How did you get that?\" They often catch it themselves."],
};
const STEP = STAGE / WEEK;

export default async function FamilyTrackPage({ params, searchParams }: Props) {
  const [{ id }, { for: one }] = await Promise.all([params, searchParams]);
  if (!isTrackId(id)) notFound();
  const family = await grownUp();
  if (!family) redirect(PICK);
  const level = levelOf(id), area = areaOf(id);
  const fits = family.kids.filter((k) => k.role !== "see" && levelsFor(k.grade, k.school).includes(level.id));
  const had = family.kids.filter((k) => k.record.tracks[id]);
  const at = new Map<number, string[]>();
  for (const k of had) { const w = weekNow(k.record.tracks[id]); if (w !== null) at.set(w, [...(at.get(w) ?? []), k.name]); }
  const { days } = weekHelp(id, 0);
  return (
    <div className="trk mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={PICK} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">All tracks</Link>
      <h1 className="lula-shout mt-1 text-4xl sm:text-6xl">{trackName(id)}</h1>
      {had.length > 0 && (
        <section className="mt-8 rounded-2xl bg-[var(--panel)] p-5 sm:p-8" aria-labelledby="going">
          <h2 id="going" className="text-2xl font-extrabold">How it&apos;s going</h2>
          {had.map((k) => {
            const t = k.record.tracks[id]!, week = weekNow(t);
            return (
              <div key={k.id} className="mt-4">
                <h3 className="mb-2 text-xl font-bold">{k.name}</h3>
                <TrackReport tracks={{ [id]: t }} name={k.name} help tools={() => <div className="flex flex-wrap items-start gap-x-6">{week !== null && <Link href={helpHref(id, week)} className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">How to help this week</Link>}{k.role !== "see" && live(t) && <div><StopTrack kid={k.id} name={k.name} id={id} /></div>}</div>} />
              </div>
            );
          })}
        </section>
      )}
      <section className="mt-6 rounded-2xl bg-[var(--panel)] p-5 sm:p-8" aria-labelledby="give">
        <h2 id="give" className="mb-3 text-2xl font-extrabold">Give this track</h2>
        {fits.length ? <Assign id={id} picked={one} kids={fits.map((k) => ({ id: k.id, name: k.name, on: live(k.record.tracks[id]) }))} /> : <p className="text-lg text-[var(--soft)]">{family.kids.length ? `This one fits ${level.id === "9" ? "high school" : "kindergarten to 3rd grade"}. Nobody on your page is there right now.` : "Add your kid on your family page first."}</p>}
      </section>
      <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
        <section aria-labelledby="week">
          <h2 id="week" className="text-2xl font-extrabold">How a week goes</h2>
          <ol className="mt-3 space-y-2 text-lg leading-snug">{days.map((d, i) => <li key={d} className="grid grid-cols-[4rem_1fr]"><strong>Day {i + 1}</strong><span>{d}</span></li>)}</ol>
        </section>
        <section aria-labelledby="sit">
          <h2 id="sit" className="text-2xl font-extrabold">When you sit with them</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-snug marker:text-[var(--gold)]">{SIT[area.id].map((s) => <li key={s}>{s}</li>)}</ul>
        </section>
      </div>
      <section className="mt-12" aria-labelledby="all">
        <h2 id="all" className="text-3xl font-extrabold">Every week, with help for you</h2>
        <p className="mt-2 max-w-3xl text-lg text-[var(--soft)]">Open any week for a refresher, what to say when they get stuck, and a few to try yourself. A 30-day track covers one of these six parts.</p>
        <div className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {Array.from({ length: STAGES }, (_, s) => (
            <div key={s}>
              <h3 className="text-xl font-extrabold">Part {s + 1}</h3>
              <ul className="mt-1 divide-y divide-[var(--line)]">
                {Array.from({ length: Math.min(STEP, WEEKS) }, (_, i) => s * STEP + i).map((w) => (
                  <li key={w}><Link href={helpHref(id, w)} className="flex min-h-12 items-center justify-between gap-4 py-2 text-lg underline-offset-4 hover:underline"><span className="first-letter:uppercase">{weekName(id, w)}</span>{at.has(w) && <span className="shrink-0 font-bold text-[var(--good)]">{at.get(w)!.join(" and ")}, now</span>}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
