import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { pageMetadata } from "@/lib/seo/pages";

// How 4everforward.net is made, in plain words. Only what's true of the code
// today: if a tool or practice changes, change this page with it.

export const metadata: Metadata = pageMetadata("/how-we-built-this");

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: "who",
    title: "Who built it",
    body: (
      <>
        <p>
          Forever Forward built this site itself, working with AI coding assistants. TJ decides what goes on it and
          checks it; the assistants write and test the code. Every change goes through the same checks before it goes
          live: the code is type-checked and built, and the pages are opened and tried in a browser, on a phone-sized
          screen too.
        </p>
        <p>
          It&apos;s the same way we work with the organizations we help: start from the real problem, use AI where it
          saves real hours, and keep a person responsible for what ships.
        </p>
      </>
    ),
  },
  {
    id: "stack",
    title: "What it runs on",
    body: (
      <ul>
        <li>
          <strong>Next.js and React</strong>{" "}for the pages, styled with Tailwind CSS.
        </li>
        <li>
          <strong>Supabase</strong>{" "}for the database and sign-in, including the Learning Network&apos;s courses and
          reports.
        </li>
        <li>
          <strong>Stripe</strong>{" "}for donations, so card details never touch our servers.
        </li>
        <li>
          <strong>Resend</strong>{" "}for emails like sign-up confirmations.
        </li>
        <li>
          <strong>Vercel</strong>{" "}hosts it: every change is built and checked, then goes live on its own.
        </li>
      </ul>
    ),
  },
  {
    id: "neighborhood",
    title: "The neighborhood on the home page",
    body: (
      <>
        <p>
          The painted block is one picture, made with an AI image tool (Higgsfield) from a layout we drew first, so the
          five places sit where the five things we do belong. We made a night version of the same picture that lines
          up with the day one, then blended the two into sunrise, golden hour and dusk.
        </p>
        <p>
          The page works out where the sun is over Los Angeles right now, using the same equations NOAA
          publishes, and shows the matching look. A small test checks those sunrise and sunset times against published
          ones through the year.
        </p>
        <p>
          The street life, the lights and the movie screen are separate drawings moved with plain CSS, so there&apos;s
          no 3D engine to download: a phone loads well under half a megabyte of pictures for it up front. With
          &quot;reduce motion&quot; turned on, everything holds still, and there&apos;s a Pause button for everyone
          else.
        </p>
      </>
    ),
  },
  {
    id: "pictures",
    title: "The pictures",
    body: (
      <>
        <p>
          Most pictures on the site are illustrations made with AI, in one documentary style: real rooms, people busy
          with what they&apos;re doing, equipment that exists. They show what our programs look like, not real
          participants or results, so they never stand in for proof. Every one is tagged inside the file as made by AI.
        </p>
        <p>
          We swap in real photos from our programs and events as we take them. The{" "}
          <Link href="/accountability">Accountability page</Link> says the same.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "Where the site uses AI",
    body: (
      <ul>
        <li>
          <strong>The program finder</strong>{" "}on the <Link href="/programs">Programs page</Link> sends what you type to
          Claude, an AI model by Anthropic, which picks from our list of real programs. Anything outside that list is
          dropped, nothing you type is saved, and if the AI isn&apos;t available a simple word match answers instead.
        </li>
        <li>
          <strong>Travis</strong>{" "}answers questions about Forever Forward in the corner of our public pages. It works from
          the same program list and calendar this site uses, and the chat isn&apos;t saved. It also helps our case managers
          and the adults in our programs.
        </li>
        <li>
          <strong>Sprig</strong>{" "}does the same for parents in LULA. That chat isn&apos;t saved either, and Sprig can&apos;t see any kid&apos;s
          account.
        </li>
        <li>
          <strong>Messages from our forms</strong>{" "}are sorted by AI so they reach the right person. Notes from people who want to work here go straight to a person.
        </li>
        <li>
          <strong>Marigold</strong>{" "}explains a child&apos;s IEP in plain language. It explains; it doesn&apos;t advise.
        </li>
        <li>
          <strong>The Learning Network&apos;s lessons</strong>{" "}are reworded by AI so they fit different learners.
        </li>
      </ul>
    ),
  },
  {
    id: "access",
    title: "Built for everyone",
    body: (
      <p>
        We aim for the WCAG 2.2 AA accessibility standard: everything works with a keyboard and a screen reader, form
        fields are labeled and errors are read out, colors are checked for contrast, and motion respects your
        device&apos;s settings. We test as we build, but we haven&apos;t had an outside audit yet. If something
        doesn&apos;t work for you, <Link href="/contact">tell us</Link>{" "}and we&apos;ll fix it.
      </p>
    ),
  },
  {
    id: "privacy",
    title: "Privacy",
    body: (
      <p>
        No ad trackers. We collect what we need to run our programs, and we don&apos;t sell personal information. The{" "}
        <Link href="/privacy">privacy policy</Link> has the details.
      </p>
    ),
  },
];

export default function HowWeBuiltThisPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[#0F1E45] ff-dark">
        <Image
          src="/images/block/v1/plate-dusk-2688.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F1E45] via-[#0F1E45]/70 to-[#0F1E45]/30" aria-hidden />
        <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-32 sm:px-6 sm:pb-20 sm:pt-40 lg:px-8">
          <h1 className="text-4xl font-extrabold leading-[1.02] tracking-tight text-[#F5F7FC] sm:text-6xl">
            How we built this site
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#D6DCEC]">
            A tech nonprofit should show its work. Here&apos;s what this site runs on, how the pictures were made, and
            where we use AI.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-14 sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-10 px-5 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-8">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 space-y-1 text-sm">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block rounded-lg px-3 py-2 font-semibold text-[#33405F] hover:bg-white hover:text-[#0F1E45]">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-5">
            {SECTIONS.map((s) => (
              <article
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-h`}
                className="scroll-mt-28 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-8 [&_a]:font-semibold [&_a]:text-[#0F1E45] [&_a]:underline [&_a]:decoration-[#F2A93B] [&_a]:decoration-2 [&_a]:underline-offset-4 [&_li]:mt-2 [&_p+p]:mt-4 [&_strong]:text-[#0F1E45] [&_ul]:list-disc [&_ul]:pl-5"
              >
                <h2 id={`${s.id}-h`} className="text-2xl font-bold tracking-tight text-[#0F1E45]">
                  {s.title}
                </h2>
                <div className="mt-4 text-[16px] leading-relaxed text-[#33405F]">{s.body}</div>
              </article>
            ))}
            <div className="flex flex-wrap gap-3 pt-4">
              <Link
                href="/programs/tech-for-organizations"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C]"
              >
                Want this for your organization?
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
