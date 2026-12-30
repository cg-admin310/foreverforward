import Link from "next/link";
import { Hand, HeartHandshake } from "lucide-react";
import { ClassCards } from "@/components/lula/little/class-cards";
import { PlayCards } from "@/components/lula/little/hill";
import { Pic } from "@/components/lula/little/pics";
import { SayButton } from "@/components/lula/little/say-button";
import { TogetherCards } from "@/components/lula/little/together-cards";
import { NextSession } from "@/components/lula/next-session";
import { loadKidTutoring } from "@/lib/actions/lula-tutoring-family";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { COLORING, COLOR_SECTIONS, colorArt, SHEETS, WHO, WHOLE, type Who } from "@/lib/lula/little/activities";
import type { PicId } from "@/lib/lula/little/pics";
import { orgOf } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/activities");

const JUMP: { id: string; t: string; pic: PicId; color: string }[] = [
  { id: "play", t: "Play", pic: "frog", color: "#a9dcf0" },
  { id: "color", t: "Color", pic: "rainbow", color: "#ffd9a0" },
  { id: "workbook", t: "Workbook", pic: "star", color: "#d9c8f7" },
  { id: "learn", t: "Learn and do", pic: "sprout", color: "#bfe8a6" },
  { id: "together", t: "With a grown-up", pic: "house", color: "#f7c1b4" },
];
const wide = "mx-auto max-w-7xl px-4 sm:px-6";

function WhoTag({ who }: { who: Who }) {
  const Icon = who === "me" ? Hand : HeartHandshake;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101d38] px-3.5 py-1.5 text-base font-bold !text-white">
      <Icon className="h-4 w-4" aria-hidden /> {WHO[who]}
    </span>
  );
}
function Head({ id, t, line, who }: { id: string; t: string; line: string; who: Who[] }) {
  return (
    <div className="mb-8">
      <h2 id={`${id}-t`} className="text-4xl sm:text-6xl">{t}</h2>
      <p className="mt-3 flex max-w-2xl items-center gap-4 text-xl">
        {line} <SayButton text={`${t}. ${line}`} label="Read this to me" />
      </p>
      <p className="mt-3 flex flex-wrap gap-2">{who.map((w) => <WhoTag key={w} who={w} />)}</p>
    </div>
  );
}

export default async function ActivitiesPage() {
  const [directory, player, tutoring] = await Promise.all([getNetworkDirectory(), getLulaPlayer(), loadKidTutoring()]);
  const org = orgOf("elementary");
  const taught = directory.courses.filter((c) => c.orgSlug === org);
  return (
    <>
      <section className="day-sky">
        <div className={`${wide} pb-12 pt-10 sm:pb-16 sm:pt-14`}>
          <h1 className="text-5xl sm:text-7xl">What do you want to do?</h1>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-5">
            {JUMP.map((j, i) => (
              <li key={j.id} className={i === JUMP.length - 1 ? "max-lg:col-span-2" : undefined}>
                <a href={`#${j.id}`} className="little-lift flex h-full flex-col items-center justify-end gap-3 rounded-[2rem] p-5 text-center" style={{ background: j.color }}>
                  <Pic id={j.pic} className="h-24 w-24 sm:h-32 sm:w-32" />
                  <span className="font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{j.t}</span>
                </a>
              </li>
            ))}
          </ul>
          {tutoring && <div className="mt-8"><NextSession {...tutoring} /></div>}
        </div>
      </section>

      <section id="play" aria-labelledby="play-t" className="scroll-mt-16 bg-[#c6e9f5] py-14 sm:py-20">
        <div className={wide}>
          <Head id="play" t="Play a game" line="They read out loud, and nobody's timing you." who={["me"]} />
          <PlayCards />
        </div>
      </section>

      <section id="color" aria-labelledby="color-t" className="scroll-mt-16 bg-[#ffe7bf] py-14 sm:py-20">
        <div className={wide}>
          <Head id="color" t="Color something" line={`Pick from ${COLORING.length} pictures. Tap to color or print one for your crayons.`} who={["me"]} />
          <nav aria-label="Coloring pages" className="flex flex-wrap gap-2">
            {COLOR_SECTIONS.map(({ id, title }) => (
              <a key={id} href={`#color-${id}`} className="little-btn little-btn-plain">{title}</a>
            ))}
          </nav>
          {COLOR_SECTIONS.map(({ id, title }) => (
            <div key={id} id={`color-${id}`} className="mt-10 scroll-mt-28">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-3xl sm:text-4xl">{title}</h3>
                <a href="#color" className="shrink-0 py-3 font-bold underline">All pictures</a>
              </div>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
                {COLORING.filter((c) => c.group === id).map((c) => (
                  <li key={c.id}>
                    <Link href={`/lula/little/activities/color/${c.id}`} prefetch={false} className="little-card color-card flex h-full flex-col p-3 text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={colorArt(c.id)} alt="" width={1200} height={1550} loading="lazy" className="h-auto w-full rounded-2xl" />
                      <span className="mt-auto px-1 pb-1 pt-3 text-xl font-bold leading-tight">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="workbook" aria-labelledby="workbook-t" className="scroll-mt-16 bg-[#e7dcfb] py-14 sm:py-20">
        <div className={wide}>
          <Head id="workbook" t="The workbook" line="Print a page. Finished? Make a brand new one!" who={["me", "us"]} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SHEETS.map((s) => (
              <li key={s.id}>
                <Link href={`/lula/little/activities/workbook/${s.id}`} className="little-card flex h-full items-center gap-4 p-4">
                  <Pic id={s.pic} className="h-20 w-20 shrink-0" />
                  <span>
                    <span className="block font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight">{s.name}</span>
                    <span className="mt-1 block text-lg leading-snug">{s.line}</span>
                    {(s.who === "us" || s.bands.length === 1) && <span className="mt-1.5 block text-base font-bold">{s.who === "us" ? WHO.us : s.bands[0] === "k2" ? "Kindergarten to 2nd" : "3rd to 5th"}</span>}
                  </span>
                </Link>
              </li>
            ))}
            <li className="sm:col-span-2">
              <Link href={`/lula/little/activities/workbook/${WHOLE}`} className="little-lift flex h-full items-center gap-5 rounded-[1.5rem] bg-[#7a3fd0] p-5 !text-white sm:p-6">
                <Pic id="book" className="h-24 w-24 shrink-0" />
                <span>
                  <span className="block font-[family-name:var(--font-pop)] text-3xl font-bold leading-tight">Print the whole workbook</span>
                  <span className="mt-1 block text-lg">Every page for your grade, all at once. Good for car rides.</span>
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <section id="learn" aria-labelledby="learn-t" className="scroll-mt-16 py-14 sm:py-20">
        <div className={wide}>
          <Head id="learn" t="Learn it. Then go do it." line="Turn a few pages, answer one question, then try it for real." who={["me"]} />
          <ClassCards />
        </div>
      </section>

      <section id="together" aria-labelledby="together-t" className="scroll-mt-16 bg-[#fbd8cd] py-14 sm:py-20">
        <div className={wide}>
          <Head id="together" t="Do it together" line="Get your grown-up. You probably have everything at home already." who={["us"]} />
          <TogetherCards />
        </div>
      </section>

      <section className={`${wide} py-14 sm:py-20`} aria-labelledby="live">
        <h2 id="live" className="text-3xl sm:text-5xl">With a teacher</h2>
        {taught.length > 0 ? (
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {taught.map((c) => (
              <li key={c.offeringId}>
                <Link href={player?.inClasses ? `/network/${org}/courses` : "/lula/family"} className="little-card flex h-full flex-col p-6">
                  <span className="font-[family-name:var(--font-pop)] text-2xl font-bold">{c.title}</span>
                  {c.summary && <span className="mt-2 text-lg">{c.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 max-w-2xl text-xl">
            Some kids learn with a real teacher here too. A grown-up sets that up.{" "}
            <Link href="/lula/little/teachers" className="font-bold underline underline-offset-4">
              Meet the teachers
            </Link>
          </p>
        )}
        {player?.inClasses && (
          <Link href={`/network/${org}/home`} className="little-btn mt-6">
            Go to my classes
          </Link>
        )}
      </section>
    </>
  );
}
