// What's open to everyone, and what takes a grown-up.

import { getOpen } from "@/lib/lula/open";

const LEVELS = [
  { name: "Try it", color: "#FBF1E3", how: "No account. Five minutes a day to play.", what: ["LULA Littles, for kindergarten to 5th grade", "The Center and the arcade, for middle and high school", "Our own courses, and every project", "Educators' videos"] },
  { name: "With your account", color: "#FFB92E", how: "You make yours and confirm your email. Then you make your kid's, and they can start.", what: ["Play, read and learn as long as you let them", "Their own player, points and SOLO (a robot buddy), on any device", "Following educators", "Sending games in to the arcade, ages 13 to 17", "You see what they play, learn and make"] },
  { name: "After we talk", color: "#FBF1E3", how: "One short conversation, so we know it's really you.", what: ["Classes with educators from their own school", "Tutoring and real-life prizes", "Meeting friends in rooms, ages 13 to 17"] },
];

export async function Levels() {
  const open = await getOpen();
  const talk = [open.messages && "typing", open.voice && "talking"].filter(Boolean).join(" and ");
  return (
    <ol className="mt-10 grid gap-5 md:grid-cols-3">
      {LEVELS.map((l) => (
        <li key={l.name} className="rounded-2xl p-6 text-[var(--ink)]" style={{ background: l.color }}>
          <h2 className="lula-shout text-2xl">{l.name}</h2>
          <p className="mt-2 font-medium leading-snug">{l.how}</p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 font-semibold leading-snug">
            {l.what.map((w) => (
              <li key={w}>{w}</li>
            ))}
            {l === LEVELS[2] && open.deck && <li>Rooms for 3rd to 5th graders, with each other only</li>}
            {l === LEVELS[2] && talk && <li>{talk[0].toUpperCase() + talk.slice(1)} with friends, ages 13 to 17</li>}
          </ul>
        </li>
      ))}
    </ol>
  );
}
