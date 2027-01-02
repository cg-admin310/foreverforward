"use client";

// The giving list (/giving/<key>): the general page staff send to anyone who
// asks what they can give toward. Same options and suggested gifts as a
// personal packet, with nobody's name on it. Sections: opening, the list,
// give to a program, where the money goes, straight answers, next step.

import { useMemo, useRef, useState } from "react";
import { FileText, Mail } from "lucide-react";
import { PacketBuilder, addsUpLine, totalLabel, type Picks } from "./packet-builder";
import { PRIMARY, PasteBlock, SECONDARY, SectionHead, SlimBar, StraightAnswers, WhoIsAsking, usePastElement } from "./parts";
import { CONTACT_INFO, DONATION_FUNDS } from "@/lib/constants";
import { PACKET_STATUS, WHERE_IT_GOES, answers, fundFor } from "@/lib/proposals/packet-copy";
import type { PacketAmounts } from "@/lib/proposals/types";

const STEPS = ["Pick anything on the list. Seats and laptops take a number.", "See what it adds up to.", "Reply to us, or give online right away."];

export function GivingPage({ amounts, url }: { amounts: PacketAmounts; url: string }) {
  const opening = useRef<HTMLElement>(null);
  const showBar = usePastElement(opening);
  const [picks, setPicks] = useState<Picks>({});
  const priced = Object.keys(amounts).length > 0;
  const total = totalLabel(picks, amounts);
  const lines = addsUpLine(picks);
  const pickIds = Object.keys(picks);
  const fund = fundFor(pickIds);
  const giveHref = `/get-involved/donate${fund ? `?fund=${fund}` : ""}`;
  const packetHref = `/get-involved/sponsor${pickIds[0] ? `?interest=${pickIds[0]}` : ""}`;

  // What they picked goes into the email, so nobody has to type it again.
  const mail = useMemo(() => {
    const body = lines.length ? `I'm looking at: ${lines.join("; ")}.${total ? `\nSuggested gift: ${total}.` : ""}\n\n` : "";
    return `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent("Giving to Forever Forward")}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
  }, [lines, total]);

  const paste = useMemo(
    () =>
      [
        "Forever Forward is a 501(c)(3) nonprofit in Los Angeles that teaches technology to fathers, teens and kids, free for the people in its classes.",
        lines.length ? `The gift we're considering: ${lines.join("; ")}.` : "",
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
      <SlimBar show={showBar} mail={mail} label={<>A giving list from <span className="font-semibold text-white">Forever Forward</span></>} />

      {/* 1. Opening */}
      <section ref={opening} className="relative overflow-hidden pb-16 pt-28 sm:pb-20 sm:pt-32" aria-labelledby="opening">
        <div className="absolute inset-0 bg-starfield opacity-30" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-8">
          <div>
            <p className="text-sm text-white/75">A giving list from Forever Forward. We sent you this link; it isn&apos;t a page on our site.</p>
            <h1 id="opening" className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Nobody in our classes pays. Here is what a gift can cover.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">
              Our classes, sessions and family nights are free for the people in them. Gifts are how that happens. This is everything you can give toward
              {priced ? ", with a suggested gift beside each one so you can see what things cost" : ""}. Any amount helps.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#build" className={PRIMARY}>
                See the list
              </a>
              <a href={giveHref} className={SECONDARY}>
                Give online now
              </a>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#13254F] ff-dark p-6">
            <p className="text-sm font-semibold text-white/70">How to use this list</p>
            <ol className="mt-3 space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className="flex gap-3 leading-relaxed text-white/90">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFC85C] text-sm font-bold text-[#0F1E45]" aria-hidden>
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
            <p className="mt-5 border-t border-white/10 pt-4 text-sm text-white/70">
              Forever Forward Foundation is a 501(c)(3) nonprofit, EIN {CONTACT_INFO.ein}. Every gift gets a receipt.
            </p>
          </div>
        </div>
      </section>

      {/* 2. The list */}
      <section className="scroll-mt-24 border-t border-white/10 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="build">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead
            id="build"
            kicker="The list"
            title="Pick what fits, and see what it adds up to."
            intro={priced ? "Every option, with its suggested gift. You don't have to give one of these amounts." : "Every option. Pick what you'd like to talk about and we'll work out the gift together."}
          />
          <div className="mt-10">
            <PacketBuilder picks={picks} onChange={setPicks} amounts={amounts} />
          </div>
        </div>
      </section>

      {/* 3. Give to a program */}
      <section className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="funds">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="funds" kicker="Or keep it simple" title="Give any amount to one part of the work." intro="Every dollar is tagged to the part you choose, and your receipt says which." />
          <ul className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {DONATION_FUNDS.map((f) => (
              <li key={f.id} className="flex flex-col rounded-2xl border border-white/15 bg-white/[0.03] p-5">
                <p className="font-semibold text-white">{f.label}</p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-white/70">{f.blurb}</p>
                <a href={f.id === "general" ? "/get-involved/donate" : `/get-involved/donate?fund=${f.id}`} className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[#FFC85C] underline underline-offset-4">
                  Give to this
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Where the money goes */}
      <section className="scroll-mt-24 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="money">
        <div className="mx-auto max-w-4xl px-5 sm:px-6 lg:px-8">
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
      </section>

      {/* 5. Straight answers, and who's asking */}
      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-20 text-[#0F1E45] sm:py-24" aria-labelledby="answers">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <StraightAnswers status={PACKET_STATUS} answers={answers(CONTACT_INFO.ein)} />
          <WhoIsAsking />
        </div>
      </section>

      {/* 6. Next step */}
      <section id="talk" className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="talk-title">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <SectionHead id="talk-title" kicker="Next step" title="Ready when you are." intro="Reply with a yes or a question, give online now, or ask for a packet with your name on it to take to whoever decides." />
            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
              <a href={mail} className={PRIMARY}>
                <Mail className="h-5 w-5" aria-hidden />
                Reply to TJ
              </a>
              <a href={giveHref} className={SECONDARY}>
                Give online now
              </a>
              <a href={packetHref} className={SECONDARY}>
                <FileText className="h-5 w-5" aria-hidden />
                Get my own packet
              </a>
            </div>
            <p className="mt-6 text-white/70">
              Or call or text {CONTACT_INFO.phone}. A person answers.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white/70">{lines.length ? "What you picked" : "Nothing picked yet"}</p>
            {lines.length ? (
              <>
                {total && <p className="mt-2 text-3xl font-semibold tracking-tight">{total}</p>}
                <ul className="mt-3 space-y-2">
                  {lines.map((l) => (
                    <li key={l} className="leading-relaxed text-white/85">
                      {l.charAt(0).toUpperCase() + l.slice(1)}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-white/75">
                <a href="#build" className="font-semibold text-[#FFC85C] underline underline-offset-4">
                  Pick from the list
                </a>{" "}
                and it shows up here, and in your email to us.
              </p>
            )}
            <div className="mt-8">
              <PasteBlock text={paste} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
