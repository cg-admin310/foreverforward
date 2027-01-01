import "server-only";
// What's open in LULA right now, for Travis and Sprig. Read fresh for each
// question, so they never promise something that's closed today.

import { getOpen } from "@/lib/lula/open";
import { getTutorFeed } from "@/lib/lula/tutors";

export async function lulaToday(): Promise<string> {
  const count = (side: "teen" | "elementary") => getTutorFeed(undefined, side).then((f) => f.tutors.length, () => null);
  const [open, teen, little] = await Promise.all([getOpen(), count("teen"), count("elementary")]);
  const is = (on: boolean) => (on ? "open" : "closed for everyone right now");
  const teachers = (n: number | null, who: string, page: string) =>
    n === null ? null : n ? `${n} ${n === 1 ? "educator is" : "educators are"} listed for ${who} at ${page}.` : `No educators are listed for ${who} yet. We're choosing the first ones now, each with a background check first. Say so when someone asks for a tutor.`;
  return [
    `Today in LULA (this beats anything a page or your instructions say): asking for real rewards is ${is(open.prizes)}; typing between friends is ${is(open.messages)}; voice between friends is ${is(open.voice)}; rooms for 3rd to 5th grade are ${is(open.deck)}. When something is closed, say so plainly. A parent's switch can't open it, and you don't know when it will open.`,
    teachers(teen, "6th to 12th grade", "/lula/educators"),
    teachers(little, "kindergarten to 5th grade", "/lula/little/teachers"),
  ]
    .filter(Boolean)
    .join("\n");
}
