"use client";

// A personal sponsorship packet (/packet/<key>), made when someone asks for it
// on /get-involved/sponsor and sent by TJ. Tuned by who they are; opens on
// what they picked. Sections in the order that converts: their opening, build
// your sponsorship, try a lab, what you get back, for you specifically, where
// the money goes, straight answers, who's asking, next step.

import { useMemo, useRef, useState } from "react";
import { Check, FileDown, Mail } from "lucide-react";
import { PacketBuilder, addsUpLine, totalLabel, type Picks } from "./packet-builder";
import { PacketReplyForm } from "./packet-reply-form";
import { PRIMARY, PasteBlock, SECONDARY, SectionHead, SlimBar, StraightAnswers, WhoIsAsking, usePastElement, useRealOpen } from "./parts";
import { TryALab } from "./try-a-lab";
import { CONTACT_INFO } from "@/lib/constants";
import { SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { PACKET_STATUS, WHERE_IT_GOES, fundFor, roleCopy } from "@/lib/proposals/packet-copy";
import type { PacketAmounts, PacketRequest } from "@/lib/proposals/types";

const RECOGNITION = [
  { title: "Your brand in the labs", body: "Present a chapter and, for a year, its 3D labs carry your logo, colors and font. You just saw a preview." },
  { title: "A page in the course", body: "Learners meet you inside the course: your message, a link, and a captioned video of up to about 90 seconds." },
  { title: "Our sponsors page", body: "Your logo, message and video on our public sponsors page." },
  { title: "Your name on a class", body: "Sponsor a class and it can carry your name, with a visit to a session if you'd like." },
  { title: "The report", body: "When a class ends: attendance, hours, the skill gain from the first check to the last, and who finished." },
  { title: "Credit your way", body: "Your name in public, a quiet thank-you, or no mention at all." },
];

function answers(ein: string): { q: string; a: string }[] {
  return [
    { q: "Is my gift tax-deductible?", a: `Forever Forward Foundation is a 501(c)(3) nonprofit, EIN ${ein}. Every gift gets a receipt, deductible to the extent the law allows. Paying for your own child's or family member's seat is generally not a deductible gift; ask your tax adviser.` },
    { q: "Do I have to give one of these amounts?", a: "No. They're suggested gifts, so you can see what things cost. Any amount helps, and you can give online right now." },
    { q: "Has a funded class run yet?", a: PACKET_STATUS },
    { q: "Who works with young people?", a: "Our staff and trained mentors, always supervised. Everyone who works with anyone under 18 completes a Live Scan background check and mandated-reporter training first." },
    { q: "What do you share about the learners?", a: "Only numbers, with no names. Journals in the course are private, and nothing that identifies a learner is shared without their OK, or a parent's for teens." },
    { q: "What if a class doesn't fill?", a: "We hold your gift for the next class of the same kind, or put it where you choose. You'll hear from us either way." },
  ];
}

export function PacketPage({ packet: k, amounts, url, preview }: { packet: PacketRequest; amounts: PacketAmounts; url: string; preview: boolean }) {
  const copy = roleCopy(k.role);
  const opening = useRef<HTMLElement>(null);
  const showBar = usePastElement(opening);
  useRealOpen(k.key, preview);

  // Their picks from the form, or the role's suggestions when they picked nothing.
  const [picks, setPicks] = useState<Picks>(() => {
    const ids = (k.interests.length ? k.interests : copy.defaults).filter((id) => SPONSOR_OPTIONS.some((o) => o.id === id));
    return Object.fromEntries(ids.map((id) => [id, 1]));
  });
  const total = totalLabel(picks, amounts);
  const lines = addsUpLine(picks);
  const pickIds = Object.keys(picks);
  const fund = fundFor(pickIds);
  const giveHref = `/get-involved/donate${fund ? `?fund=${fund}` : ""}`;
  const mail = `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(`Sponsorship: ${k.name}${k.organization ? `, ${k.organization}` : ""}`)}`;
  const picksQuery = Object.entries(picks)
    .map(([id, q]) => `${id}:${q}`)
    .join(",");
  const who = k.organization ? `${k.firstName} and ${k.organization}` : k.firstName;

  const paste = useMemo(
    () =>
      [
        "Forever Forward is a 501(c)(3) nonprofit in South Los Angeles that teaches technology to fathers, teens and kids, free for the people in its classes.",
        lines.length ? `The sponsorship we're considering: ${lines.join("; ")}.` : "",
        total ? `Suggested gift: ${total}.` : "",
        PACKET_STATUS,
        `Details: ${url}`,
      ]
        .filter(Boolean)
        .join(" "),
    [lines, total, url]
  );

  return (
    <div className="bg-[#0A1533] ff-dark text-white">
      <SlimBar
        show={showBar}
        mail={mail}
        label={
          <>
            A sponsorship packet for <span className="font-semibold text-white">{who}</span>
          </>
        }
      />

      {/* 1. Opening */}
      <section ref={opening} className="relative overflow-hidden pb-16 pt-28 sm:pb-20 sm:pt-32" aria-labelledby="opening">
        <div className="absolute inset-0 bg-starfield opacity-30" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-8">
          <div>
            <p className="text-sm text-white/75">
              A sponsorship packet for <span className="font-semibold text-white">{who}</span>, from Forever Forward
            </p>
            <h1 id="opening" className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              {copy.headline(k.firstName, k.organization)}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{copy.sub}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href={mail} className={PRIMARY}>
                <Mail className="h-5 w-5" aria-hidden />
                Reply to TJ
              </a>
              <a href={giveHref} className={SECONDARY}>
                Give online now
              </a>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#13254F] ff-dark p-6">
            <p className="text-sm font-semibold text-white/70">{k.interests.length ? "What you asked about" : "A place to start"}</p>
            {lines.length ? (
              <ul className="mt-3 space-y-2">
                {lines.map((l) => (
                  <li key={l} className="flex gap-3 leading-relaxed text-white/90">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#FFC85C]" aria-hidden />
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-white/80">Pick anything below to see what it adds up to.</p>
            )}
            {total && (
              <p className="mt-5 border-t border-white/10 pt-4">
                <span className="block text-sm text-white/60">Suggested gift</span>
                <span className="text-3xl font-semibold tracking-tight">{total}</span>
              </p>
            )}
            {k.deadline && <p className="mt-4 text-sm text-white/70">Your deadline: {k.deadline}. We&apos;ll have whatever you need before it.</p>}
            <a href="#build" className="mt-5 inline-block text-sm font-semibold text-[#FFC85C] underline underline-offset-4">
              Change it below
            </a>
          </div>
        </div>
      </section>

      {/* 2. Build your sponsorship */}
      <section className="scroll-mt-24 border-t border-white/10 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="build">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="build" kicker="Build your sponsorship" title="Pick what fits, and see what it adds up to." intro="Every option, with its suggested gift. Seats and laptops take a number. Any amount helps." />
          <div className="mt-10">
            <PacketBuilder picks={picks} onChange={setPicks} amounts={amounts} />
          </div>
        </div>
      </section>

      {/* 3. Try a lab */}
      <section className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="lab-title">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead
            id="lab-title"
            kicker="Try a lab"
            title="See your name in our course."
            intro="These are real labs from our free courses. Type your name, pick a color, and watch them wear it."
          />
          <div className="mt-10">
            <TryALab initialName={k.organization || k.name} />
          </div>
        </div>
      </section>

      {/* 4. What you get back */}
      <section className="scroll-mt-24 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="back">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="back" kicker="What you get back" title="See what you made happen." />
          <ul className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {RECOGNITION.map((g) => (
              <li key={g.title} className="border-t border-white/15 pt-5">
                <p className="font-semibold text-white">{g.title}</p>
                <p className="mt-2 leading-relaxed text-white/75">{g.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. For you, specifically, and 6. where the money goes */}
      <section className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="for-you">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <SectionHead id="for-you" kicker="For you, specifically" title={copy.block.title} />
            <ul className="mt-8 space-y-6">
              {copy.block.items.map((it) => (
                <li key={it.title}>
                  <p className="font-semibold text-white">{it.title}</p>
                  <p className="mt-1 leading-relaxed text-white/75">{it.body}</p>
                  {it.href && (
                    <a href={it.href} className="mt-2 inline-block text-sm font-semibold text-[#FFC85C] underline underline-offset-4">
                      {it.link}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHead id="money" kicker="Where the money goes" title="A class, in plain parts." />
            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {WHERE_IT_GOES.map((w) => (
                <li key={w.title} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr]">
                  <p className="font-semibold text-white">{w.title}</p>
                  <p className="leading-relaxed text-white/75">{w.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 rounded-xl border-l-4 border-[#F2A93B] bg-white/[0.04] px-5 py-4 font-semibold">{PACKET_STATUS}</p>
          </div>
        </div>
      </section>

      {/* 7. Straight answers, and 8. who's asking */}
      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-20 text-[#0F1E45] sm:py-24" aria-labelledby="answers">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <StraightAnswers status={PACKET_STATUS} answers={answers(CONTACT_INFO.ein)} />
          <WhoIsAsking />
        </div>
      </section>

      {/* 9. Next step */}
      <section id="talk" className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="talk-title">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <SectionHead id="talk-title" kicker="Next step" title="Ready when you are." intro="Reply with a yes or a question, give online now, or take the summary to whoever decides." />
            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
              <a href={mail} className={PRIMARY}>
                <Mail className="h-5 w-5" aria-hidden />
                Reply to TJ
              </a>
              <a href={giveHref} className={SECONDARY}>
                Give online now
              </a>
              <a href={`/api/proposals/${k.key}/summary${picksQuery ? `?picks=${encodeURIComponent(picksQuery)}` : ""}`} className={SECONDARY}>
                <FileDown className="h-5 w-5" aria-hidden />
                Summary (PDF)
              </a>
            </div>
            <div className="mt-10">
              <PasteBlock text={paste} />
            </div>
          </div>
          <PacketReplyForm packetKey={k.key} picks={picks} total={total} lines={lines} />
        </div>
      </section>
    </div>
  );
}
