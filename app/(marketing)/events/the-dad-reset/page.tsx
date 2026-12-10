import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Accessibility,
  Baby,
  CalendarCheck,
  HeartHandshake,
  MessageCircle,
  Music,
  Phone,
  Smartphone,
  Sparkles,
  HeartPulse,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import { NotifyForm } from "@/components/marketing/notify-form";
import { CONTACT_INFO } from "@/lib/constants";

// The Dad Reset: a Making Moments day for fathers' mental wellbeing, proposed
// for Take Action LA (May is Mental Health Month 2027). UNLISTED until the
// grant is awarded: noindex, not in the sitemap, nav or /events hub.
//
// When CalMHSA awards the grant (notice Dec 15, 2026), set AWARDED to true.
// That names Take Action LA as the primary sponsor (an RFP requirement) and
// lets search engines index the page. The contract also requires the current
// Take Action LA logo and the Proposition 63 logo (from CalMHSA's style guide,
// never a past year's) on all event promotion: add them to the hero then.
// Attendee photos on this page need signed photo releases. Then also add "/events/the-dad-reset"
// to lib/seo/pages.ts and app/sitemap.ts, and create the event in
// /events-admin so people can RSVP and check in at the gate.
//
// Only confirmed facts go here (docs/SITE.md): add a partner to PARTNERS,
// and the date and place to WHEN_WHERE, only once they're confirmed.
const AWARDED = false;

const WHEN_WHERE: { date: string; time: string; place: string } | null = null;

/** Confirmed partners only, each with their agreed role. */
// Confirmed by TJ, Dec 7 2026. The fitness partner isn't locked yet, so the
// page says "fitness leaders" without a name until it is.
const PARTNERS: { name: string; role: string; href?: string }[] = [
  {
    name: "Terra Vista Counseling",
    role: "Licensed therapists leading the Real Talk sessions with dads",
    href: "https://www.terravistacounseling.com/",
  },
];

export const metadata: Metadata = {
  title: "The Dad Reset | Making Moments",
  description:
    "A free family day for fathers and the people who love them: real talk with licensed therapists, getting your screen time back, movement, a kids' zone, food, music and prizes.",
  robots: AWARDED
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

const TRACKS = [
  {
    take: "for yourself",
    icon: MessageCircle,
    title: "Real talk, real tools",
    points: [
      "Real Talk sessions: licensed therapists and dads who've been there speak on pressure, anger, grief, co-parenting and money stress, then take your questions.",
      "Tools you can use tomorrow: how to calm down fast, how to spot the warning signs, how to ask for help.",
      "Unplug and Upgrade: get your screen time back, then build your own task, calendar or habit app with free AI.",
    ],
  },
  {
    take: "for others",
    icon: HeartHandshake,
    title: "Time with your kids",
    points: [
      "A family zone with games, crafts, active play and a reading corner, run by trained volunteers.",
      "Father–kid challenges throughout the day, with prizes.",
      "Leave with one thing you'll do this week for someone in your family.",
    ],
  },
  {
    take: "for your community",
    icon: Users,
    title: "Brothers, neighbors, partners",
    points: [
      "Real Talk on your health: fitness leaders and other dads on how moving, sleeping and eating right keep your mind right.",
      "Local partners sharing free help: fitness, parenting, jobs, family services.",
      "Free food, a DJ and the people from your neighborhood.",
    ],
  },
];

const DAY = [
  { icon: MessageCircle, title: "Real Talk sessions", text: "Every hour. Short talks from licensed therapists and dads, then open Q&A. Just listen, or ask." },
  { icon: Smartphone, title: "Unplug and Upgrade", text: "Less scrolling, then an AI class to make the screen time you keep work for you." },
  { icon: HeartPulse, title: "Real Talk: your health", text: "Fitness leaders and dads on moving more, sleeping better, and how your body and mind work together." },
  { icon: Baby, title: "Family zone", text: "Games, crafts and play all day, right next to where parents sit." },
  { icon: UtensilsCrossed, title: "Free food", text: "Meals from local food trucks, on us. Water and snacks all day." },
  { icon: Music, title: "Music and prizes", text: "A DJ, father–kid challenges and prize drawings for families." },
];

const TAKEAWAYS = [
  "A breathing and grounding routine you can do in two minutes",
  "The early warning signs to watch for, in you and in your kids",
  "Your phone set up to scroll less and stress less",
  "Your own task list, calendar or habit tracker, built with AI, on your phone",
  "A card with free, local places to get help, and 988",
  "A few new brothers in your corner",
];

export default function TheDadResetPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-20 pt-32 sm:pb-28 sm:pt-40">
        <div className="absolute inset-0">
          <Image
            src="/images/future/pillar-moments.jpg"
            alt="Families on blankets and lawn chairs in a park at dusk, under string lights, with a food truck serving on the side"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1533] via-[#0A1533]/85 to-[#0A1533]/40" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0A1533] to-transparent" />
        </div>
        <div className="absolute inset-0 bg-starfield opacity-30" aria-hidden />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Making Moments
          </Link>

          <p className="mt-8 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#FFC85C] px-3.5 py-1.5 text-sm font-bold text-[#0F1E45]">Free</span>
            <span className="rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-bold text-white">
              {WHEN_WHERE ? WHEN_WHERE.date : "May 2027 · Date coming soon"}
            </span>
            <span className="rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-bold text-white">The whole family</span>
          </p>

          <h1 className="mt-6 max-w-4xl font-bold leading-[0.95] tracking-tight">
            <span className="block text-[14vw] text-white sm:text-7xl lg:text-[6.5rem]">The Dad</span>
            <span className="block bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] bg-clip-text pb-2 text-[14vw] text-transparent sm:text-7xl lg:text-[6.5rem]">
              Reset.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-xl font-semibold text-white sm:text-2xl">
            A day off for dads, granddads, uncles and father figures, and the kids who keep them going.
          </p>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/75">
            Talk honestly about what&apos;s on your mind with licensed therapists and other men who get it. Pick up tools
            for the stress. Then eat, play and spend real time with your family. Come for an hour or stay all day.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href="#get-the-date"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
            >
              Get the date first <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href="#take-part"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 font-semibold text-white hover:border-white/60"
            >
              Vendors and volunteers
            </a>
          </div>

          {AWARDED && (
            <p className="mt-10 text-sm font-semibold uppercase tracking-[0.2em] text-white/70">
              Presented by Take Action LA for Mental Health · LA County Department of Mental Health
            </p>
          )}
        </div>
      </section>

      {/* Three ways to take action */}
      <section aria-labelledby="tracks" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--ff-accent)]">Take action</p>
          <h2 id="tracks" className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
            Strong dads check in on themselves too.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#4A5677]">
            Being a dad means carrying a lot, often in silence. This day is built around three ways to put some of it
            down.
          </p>

          <ul className="mt-12 grid gap-5 lg:grid-cols-3">
            {TRACKS.map((t) => (
              <li key={t.take} className="flex flex-col rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-7 sm:p-8">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F1E45] ff-dark text-[#FFC85C]">
                  <t.icon className="h-6 w-6" aria-hidden />
                </span>
                <p className="mt-6 text-sm font-bold uppercase tracking-[0.18em] text-[#2B4C9B]">Take action {t.take}</p>
                <h3 className="mt-2 text-2xl font-semibold text-[#0F1E45]">{t.title}</h3>
                <ul className="mt-4 space-y-3">
                  {t.points.map((p) => (
                    <li key={p} className="flex gap-3 leading-relaxed text-[#4A5677]">
                      <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A93B]" />
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The day */}
      <section aria-labelledby="the-day" className="bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#FFC85C]">How the day works</p>
              <h2 id="the-day" className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Morning to evening. Come and go.
              </h2>
            </div>
            <p className="text-lg leading-relaxed text-[#B8C2DC]">
              Everything runs all day, so you can come when it suits your family. Most people stay two or three hours.
              Nothing to sign up for once you&apos;re in, and nobody puts you on the spot.
            </p>
          </div>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DAY.map((d) => (
              <li key={d.title} className="rounded-3xl border border-[#33447A] p-7">
                <d.icon className="h-7 w-7 text-[#FFC85C]" aria-hidden />
                <h3 className="mt-5 text-xl font-semibold text-white">{d.title}</h3>
                <p className="mt-2 leading-relaxed text-[#B8C2DC]">{d.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* What you leave with */}
      <section aria-labelledby="leave-with" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--ff-accent)]">Take it home</p>
            <h2 id="leave-with" className="mt-4 text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
              You leave with more than a full plate.
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[#4A5677]">
              Practical things you can use the next morning, not a stack of pamphlets.
            </p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {TAKEAWAYS.map((t, i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5">
                <span className="text-2xl font-bold text-[#2B4C9B]" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="leading-relaxed text-[#0F1E45]">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Not therapy, and where to get help */}
      <section aria-labelledby="help" className="bg-white ff-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-[2rem] bg-[#0F1E45] ff-dark p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <h2 id="help" className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Need to talk to someone today? Don&apos;t wait for the event.
              </h2>
              <p className="mt-4 max-w-xl leading-relaxed text-[#B8C2DC]">
                The Dad Reset is a community day, not a clinic. Therapists give talks and teach tools; they don&apos;t counsel,
                diagnose or treat anyone at the event. Everyone leaves with free, local places to get support.
              </p>
            </div>
            <ul className="space-y-3">
              <li>
                <a
                  href="tel:988"
                  className="flex min-h-14 items-center gap-3 rounded-2xl bg-[#FFC85C] px-5 font-semibold text-[#0F1E45] hover:bg-[#F2A93B]"
                >
                  <Phone className="h-5 w-5" aria-hidden /> Call or text 988, any time
                </a>
              </li>
              <li>
                <a
                  href="tel:18008547771"
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-[#33447A] px-5 font-semibold text-white hover:border-white/60"
                >
                  <Phone className="h-5 w-5" aria-hidden /> LA County Help Line: (800) 854-7771
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Partners: confirmed only */}
      {PARTNERS.length > 0 && (
        <section aria-labelledby="partners" className="bg-white ff-light pb-16 sm:pb-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
            <h2 id="partners" className="text-2xl font-bold tracking-tight text-[#0F1E45] sm:text-4xl">
              Who&apos;s there
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PARTNERS.map((p) => (
                <li key={p.name} className="rounded-2xl border border-[#D5DBEA] p-6">
                  <h3 className="text-lg font-semibold text-[#0F1E45]">
                    {p.href ? (
                      <a href={p.href} className="underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                        {p.name}
                      </a>
                    ) : (
                      p.name
                    )}
                  </h3>
                  <p className="mt-1 text-[#4A5677]">{p.role}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Get the date */}
      <section id="get-the-date" aria-labelledby="date" className="scroll-mt-24 bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div>
            <CalendarCheck className="h-9 w-9 text-[#2B4C9B]" aria-hidden />
            <h2 id="date" className="mt-5 text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
              {WHEN_WHERE ? "Save the date." : "Be the first to know."}
            </h2>
            {WHEN_WHERE ? (
              <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">
                {WHEN_WHERE.date}, {WHEN_WHERE.time}. {WHEN_WHERE.place}. Free, and open to everyone.
              </p>
            ) : (
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#4A5677]">
                Leave your email and we&apos;ll send you the date and place as soon as they&apos;re set. It&apos;s free,
                and the whole family is welcome.
              </p>
            )}
            <div className="mt-6 max-w-md">
              <NotifyForm source="the-dad-reset" label="Your email" button="Notify me" />
            </div>
            {AWARDED && (
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#4A5677]">
                At the event, fill out the short Take Action LA survey to enter the family prize drawings.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-8">
            <Accessibility className="h-8 w-8 text-[#2B4C9B]" aria-hidden />
            <h3 className="mt-4 text-xl font-semibold text-[#0F1E45]">Everyone can take part</h3>
            <p className="mt-2 leading-relaxed text-[#4A5677]">
              The venue is accessible for wheelchairs and walkers, with accessible parking and restrooms, seating and
              shade throughout, and a quiet space for anyone who needs a break.
            </p>
            <p className="mt-4 leading-relaxed text-[#4A5677]">
              <strong className="font-semibold text-[#0F1E45]">Need an accommodation?</strong> Spanish, ASL,
              mobility help or anything else: email{" "}
              <a
                href={`mailto:${CONTACT_INFO.email}?subject=The%20Dad%20Reset%20accommodation`}
                className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                {CONTACT_INFO.email}
              </a>{" "}
              or call{" "}
              <a
                href={`tel:${CONTACT_INFO.phone.replace(/[^0-9]/g, "")}`}
                className="whitespace-nowrap font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                {CONTACT_INFO.phone}
              </a>{" "}
              at least two weeks before the event.
            </p>
          </div>
        </div>
      </section>

      {/* Take part */}
      <section id="take-part" aria-labelledby="take-part-h" className="scroll-mt-24 bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <Sparkles className="h-8 w-8 text-[#FFC85C]" aria-hidden />
          <h2 id="take-part-h" className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Help make the day.
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <Link
              href="/get-involved/partner"
              className="group rounded-3xl bg-[#FFC85C] p-8 text-[#0F1E45] transition-colors hover:bg-[#F2A93B] sm:p-10"
            >
              <h3 className="text-2xl font-bold sm:text-3xl">Vendors and partners</h3>
              <p className="mt-3 text-lg leading-relaxed">
                Food trucks, wellness and fitness groups, therapists, family services. Tell us what you&apos;d bring.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-semibold">
                Partner with us <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
            <Link
              href="/get-involved/volunteer"
              className="group rounded-3xl border border-[#33447A] p-8 transition-colors hover:border-white/60 sm:p-10"
            >
              <h3 className="text-2xl font-bold text-white sm:text-3xl">Volunteers</h3>
              <p className="mt-3 text-lg leading-relaxed text-[#B8C2DC]">
                Run a game in the family zone, welcome people at the gate, or help the day run smoothly.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-semibold text-white">
                Volunteer <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
