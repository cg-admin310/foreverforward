import { PICTURED } from "./post-pictures";
import "server-only";
// Made-up educators, three for each grade: six full ones here, the rest in by-grade.ts, so the pages can be seen full. Test mode only (see
// mode.ts). Every one is marked as a sample wherever it shows, and none of them
// claims a background check, a school or a review.
//
// Drop a portrait in public/images/lula/educators/<slug>.webp and it shows up.

import { existsSync } from "node:fs";
import path from "node:path";
import { inSide, schoolOf, type School, type Side } from "../school";
import { PATTERNS, TUTOR_BACKS, TUTOR_COLORS, type Slot } from "../tutor-style";
import type { Tutor, TutorFeedData, TutorPost } from "../tutors";
import { SHORT } from "./by-grade";
import { samplePosts } from "./store";

const id = (n: number) => `00000000-0000-4000-8000-${String(900 + n).padStart(12, "0")}`;
const at = (n: number) => new Date(Date.UTC(2026, 11, 29 - n)).toISOString();
const slot = (day: number, from: string, to: string, kind: Slot["kind"]): Slot => ({ day, from, to, kind });
const HERE = "Their real training and experience will be listed here";

type Made = Omit<Tutor, "member_id" | "photo_path" | "status" | "photo" | "schools" | "sample" | "credentials" | "grade"> & { grade: number; posts: Pick<TutorPost, "kind" | "title" | "body" | "answer">[] };
const MADE: Made[] = [
  {
    slug: "imani-cole", grade: 6, display_name: "Imani Cole", headline: "I'll show you where the math was hiding.", subjects: ["math"], color: "#FFC93C", color2: "#2B1E5C", pattern: "burst",
    bio: "I used to think I was bad at math. Turns out I was bad at sitting still for it. So we get up, we measure things, and we argue about the answer until it makes sense.",
    how_i_teach: "You explain it to me. If you get stuck, I ask a smaller question. We don't move on because the clock says so. We move on because you've got it.",
    interests: ["Roller skating", "Quilts", "Spades", "Bridges", "Hot sauce"], ask_me: "How to win at Spades more often with nothing but fractions",
    hours: [slot(1, "15:30", "18:00", "one"), slot(3, "15:30", "18:00", "one"), slot(6, "10:00", "11:30", "group")],
    posts: [
      { kind: "challenge", title: "The two-skate problem", body: "You and a friend skate around the same rink. You take 60 seconds a lap. They take 40. You start together. How long until you're side by side at the start again?", answer: "120 seconds. You've done 2 laps, they've done 3. It's the smallest number that 60 and 40 both go into." },
      { kind: "tip", title: "Check it with a dumb guess", body: "Before you work a problem out, guess. Really guess. If your answer comes out nowhere near it, one of them is wrong, and now you know to look.", answer: null },
    ],
  },
  {
    slug: "julian-bell", grade: 5, display_name: "Julian Bell", headline: "If it doesn't fall over once, we didn't learn anything.", subjects: ["science"], color: "#8FE3F2", color2: "#0F1E45", pattern: "orbit",
    bio: "I build things that fly, and a lot of things that don't. Bring me your weird question. The weird ones are usually the good ones.",
    how_i_teach: "Guess first, test second, talk third. Most of what we need is already in your kitchen. You run the experiment. I hold the tape.",
    interests: ["Model rockets", "Sourdough", "Jazz records", "Telescopes"], ask_me: "Why bread and rockets are both about gas getting out",
    hours: [slot(2, "16:00", "18:30", "one"), slot(4, "16:00", "18:30", "one"), slot(4, "18:30", "19:30", "group")],
    posts: [
      { kind: "challenge", title: "Which one lands first?", body: "Hold a flat sheet of paper and a crumpled one at the same height. Same paper, same weight. Drop them together. Say why before you look.", answer: "The crumpled one. Gravity pulls on both the same, but the flat sheet has to push a lot more air out of its way." },
      { kind: "behind", title: "My worst launch", body: "It went sideways, bounced off a trash can and landed in my own car. We wrote down everything we saw. The next one went 300 feet up.", answer: null },
    ],
  },
  {
    slug: "tess-nguyen", grade: 11, display_name: "Tess Nguyen", headline: "Your first draft is allowed to be ugly.", subjects: ["words"], color: "#FF6B4A", color2: "#0E3B3A", pattern: "grid",
    bio: "I write comics, and I've thrown away more pages than I've kept. Writing isn't one hard thing. It's six easy things, and I'll show you which one you're stuck on.",
    how_i_teach: "Talk first, then write down what you just said. That's a draft. Then we cut the boring parts out loud and laugh at them.",
    interests: ["Comics", "Night markets", "Bad movies", "Fountain pens"], ask_me: "How to end a story when you have no idea how it ends",
    hours: [slot(1, "17:00", "19:00", "one"), slot(5, "15:30", "17:00", "group")],
    posts: [
      { kind: "challenge", title: "Six words, whole story", body: "Tell a story in exactly six words. It needs somebody who wants something. Here's mine: Dog learned doors. We bought locks.", answer: "There isn't one answer. Read yours out loud. If somebody asks \"then what?\", you did it." },
      { kind: "tip", title: "Kill the first sentence", body: "Finish your page, then cover up the first sentence. Nine times out of ten it was just you warming up, and the second one is the real start.", answer: null },
    ],
  },
  {
    slug: "andre-fontaine", grade: 10, display_name: "Andre Fontaine", headline: "Quiet people have the best arguments. Let's hear yours.", subjects: ["talk", "words"], color: "#19C3A6", color2: "#3A1440", pattern: "waves",
    bio: "I was the kid who knew the answer and didn't raise my hand. I coach speaking for people like that. Loud isn't the goal. Clear is.",
    how_i_teach: "Start sitting down, just the two of us. Then standing up. Then with somebody in the room. One small step more than last time, and you say when.",
    interests: ["Chess", "Crosswords", "Gumbo", "Old radio shows"], ask_me: "What to do with your hands when everybody's looking at you",
    hours: [slot(2, "15:30", "17:30", "one"), slot(3, "17:30", "19:00", "group")],
    posts: [
      { kind: "challenge", title: "Argue the other side", body: "Pick something you're sure about, like the best pizza topping. Now talk for 30 seconds for the other side, and mean it. What was the strongest thing you said?", answer: "Whatever it was, that's the point your real argument has to answer. Now you're ready for it." },
      { kind: "tip", title: "Pause where the period is", body: "When you're nervous you'll talk fast. Don't try to slow down. Just stop for one breath at the end of every sentence. It feels long. It sounds great.", answer: null },
    ],
  },
  {
    slug: "priya-raman", grade: 3, display_name: "Priya Raman", headline: "Let's break a game and see how it works.", subjects: ["science", "math"], color: "#B79CFF", color2: "#1F2A2E", pattern: "grid",
    bio: "I make games. That means I spend all day fixing things I broke yesterday. Coding isn't about knowing it all. It's about being curious for one more minute.",
    how_i_teach: "You type, I watch. When it breaks, we read the error out loud like it's a clue, because it is. You leave with something that runs.",
    interests: ["Pinball", "Synths", "Pixel art", "Mangoes"], ask_me: "How enemies in games decide where to walk",
    hours: [slot(1, "16:00", "18:00", "one"), slot(4, "16:00", "18:00", "one"), slot(6, "12:00", "14:00", "group")],
    posts: [
      { kind: "challenge", title: "Find the bug", body: "In my game you get a point when you touch a coin. But if you stand on the coin, the points never stop! What did I forget?", answer: "To make the coin go away. Now the game says: if you touch it, get one point, then the coin is gone." },
      { kind: "behind", title: "My first game was just a square", body: "It was a square that moved left. That's all it did. I showed everybody. Start there. A square that moves is a game that isn't finished yet.", answer: null },
    ],
  },
  {
    slug: "luis-ortega", grade: 5, display_name: "Luis Ortega", headline: "Your brain is a muscle. Let's not pull it.", subjects: ["mind", "talk"], color: "#FF8FC0", color2: "#3B2147", pattern: "waves",
    bio: "I run trails and play drums, badly and happily. I help people study without melting down: how to start, how to stay with it, and when to stop and eat something.",
    how_i_teach: "First we look at your week, not your grades. Then we pick one thing that would make it easier, and try only that. Next week you tell me if it worked.",
    interests: ["Trail running", "Drums", "Naps", "Dominoes"], ask_me: "How to start something you really don't want to start",
    hours: [slot(3, "15:30", "17:30", "one"), slot(5, "16:00", "17:30", "one"), slot(0, "14:00", "15:00", "group")],
    posts: [
      { kind: "challenge", title: "The two-minute trick", body: "Pick the homework you're putting off. Set a timer for two minutes and do only that much. When it rings you're allowed to stop. What happened?", answer: "Most people keep going. Starting was the hard part, and you already did it. If you stopped, that's two minutes you didn't have before." },
      { kind: "tip", title: "Breathe out longer than in", body: "In for four, out for six. Do it five times before a test. The long breath out is what tells your body it can settle down.", answer: null },
    ],
  },
];
const SHORTER: Made[] = SHORT.map((s, i) => ({
  slug: s.name.toLowerCase().replace(" ", "-"), display_name: s.name, headline: s.headline, subjects: s.subjects, how_i_teach: s.how, interests: s.into, ask_me: s.ask, bio: "", grade: s.grade,
  color: TUTOR_COLORS[(i * 3) % 7], color2: TUTOR_BACKS[(i * 5 + 2) % 6], pattern: PATTERNS[(i * 3 + 1) % 4],
  hours: [slot(1 + (i % 5), "15:30", "17:30", "one"), slot(6, "10:00", "11:30", "group")],
  posts: [{ kind: "challenge", title: s.try[0], body: s.try[1], answer: s.try[2] }],
}));
const ALL = [...MADE, ...SHORTER].map((m, i) => ({ m, n: i + 1 })).sort((a, b) => a.m.grade - b.m.grade);

export function sampleFeed(slug?: string, school?: School | Side | null): TutorFeedData {
  const picked = ALL.filter(({ m }) => (!slug || m.slug === slug) && (!school || (school === "teen" || school === "little" ? inSide([schoolOf(m.grade)], school) : schoolOf(m.grade) === school)));
  return {
    tutors: picked.map(({ m: { posts: _posts, ...t }, n }) => {
      const photo = `/images/lula/educators/${t.slug}.webp`;
      return { ...t, member_id: id(n), credentials: [HERE], photo_path: null, status: "approved", schools: [schoolOf(t.grade)], sample: true, photo: existsSync(path.join(process.cwd(), "public", photo)) ? photo : undefined };
    }),
    posts: [...samplePosts().filter((p) => p.status === "approved" && picked.some(({ n }) => id(n) === p.tutor_id)), ...picked.flatMap(({ m, n }) => {
      const p = PICTURED[m.slug];
      return p ? [{ id: id(n * 10 + 9), tutor_id: id(n), bucket: m.subjects[0], status: "approved" as const, kind: p.kind, title: p.title, body: p.body, answer: p.answer, image: { src: `/images/lula/posts/${p.image.src}.webp`, alt: p.image.alt }, created_at: at(p.ago) }] : [];
    }), ...picked.flatMap(({ m, n }) => m.posts.map((p, k) => ({ ...p, id: id(n * 10 + k), tutor_id: id(n), bucket: m.subjects[0], status: "approved" as const, created_at: at(((n * 7) % 26) + k * 3) })))].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    videos: [],
  };
}
