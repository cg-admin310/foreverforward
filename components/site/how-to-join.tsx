import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * "How to join": what actually happens after someone says they're
 * interested, as numbered steps, with one button whose label says what it
 * does. Cohort programs, drop-in sessions and youth programs differ.
 */

type Kind = "cohort" | "session" | "youth" | "kids";

const KIND: Record<string, Kind> = {
  "it-foundations": "cohort",
  "father-forward": "cohort",
  "security-path": "cohort",
  "networking-live": "session",
  "future-tech-sessions": "session",
  "future-tech-lab": "youth",
  "stories-from-my-future": "kids",
};

const STEPS: Record<Kind, { title: string; body: string }[]> = {
  cohort: [
    { title: "Tell us you're interested", body: "A short form: your name, how to reach you, and a few questions about where you're starting. About five minutes." },
    { title: "Get a call from a real person", body: "Someone from Forever Forward calls you within a week to answer your questions. Seats are free, and we'll tell you when the next cohort opens." },
    { title: "Get your start date", body: "We tell you when and where the next group starts, and what to bring. No experience needed." },
    { title: "Show up for day one", body: "Come to the first session. If something comes up, tell us and we'll find the next start date." },
  ],
  session: [
    { title: "Save your spot", body: "Your name, email and ZIP code. That's it. About two minutes." },
    { title: "Get the date and place", body: "We email you the next session near you, with the time and address." },
    { title: "Come as you are", body: "No experience, no laptop needed. Bring a friend, a kid or a grandparent." },
  ],
  youth: [
    { title: "A parent or guardian fills in the form", body: "Or you fill it in together. It's for ages 16 and up, and it takes about five minutes." },
    { title: "Get a call from a real person", body: "Someone from Forever Forward calls within a week to answer questions and share the next start date and place." },
    { title: "Start building", body: "Robots, AI and 3D printing, in person, after school and on Saturdays." },
  ],
  kids: [
    { title: "A parent or guardian fills in the form", body: "For kids 6 to 12. It takes about five minutes." },
    { title: "Pick a workshop", body: "We contact you within a week with upcoming workshop dates, at community events or as a private session." },
    { title: "Write it, print it, take it home", body: "Your kid writes a story with a mentor and an AI partner, then takes home a 3D-printed hero." },
  ],
};

const BUTTON: Record<Kind, string> = {
  cohort: "Tell us you're interested",
  session: "Save my spot",
  youth: "Start the form",
  kids: "Start the form",
};

export function HowToJoin({ slug, name }: { slug: string; name: string }) {
  const kind = KIND[slug];
  if (!kind) return null;
  const steps = STEPS[kind];
  return (
    <section aria-labelledby="how-to-join" className="bg-white ff-light py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <h2 id="how-to-join" className="text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">
          How to join {name}
        </h2>
        <ol className={`mt-10 grid gap-8 ${steps.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {steps.map((s, i) => (
            <li key={s.title} className="border-t-2 border-[#0F1E45] pt-5">
              <span className="font-mono text-sm text-[#4A5677]">Step {i + 1}</span>
              <h3 className="mt-2 text-lg font-extrabold text-[#0F1E45]">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-[#4A5677]">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10">
          <Link
            href={`/get-involved/enroll?program=${slug}`}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C]"
          >
            {BUTTON[kind]} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
