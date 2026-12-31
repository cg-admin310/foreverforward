// Nari's Detective Club: the robots in town, the places they go, and ten kinds
// of case. Every case is made fresh, and the clues always point to one answer.
// Nobody is ever a bad guy. Somebody forgot to ask, or got mixed up.

import type { SkillId } from "./skills";

export const CLUB = { id: "detective-club", name: "Nari's Detective Club", href: "/lula/little/detective-club", bucket: "words", skill: "Reading clues, checking what's true and saying how you know" } as const;

/* ---------- who lives in town ---------- */

/** What the clues can show: how they get around, what they wear, what they snack on. */
export type Trait = "feet" | "scarf" | "snack";
export const TRAITS: Trait[] = ["feet", "scarf", "snack"];
export interface Pal { name: string; head: number; body: number; feet: number; scarf: number; snack: number }
/** Any two of them share one thing at most, so two clues always settle it. */
export const PALS: Pal[] = [
  { name: "Maple", head: 0, body: 0, feet: 0, scarf: 0, snack: 0 },
  { name: "Clover", head: 1, body: 1, feet: 1, scarf: 1, snack: 1 },
  { name: "Tango", head: 2, body: 2, feet: 2, scarf: 2, snack: 2 },
  { name: "Olive", head: 1, body: 0, feet: 0, scarf: 1, snack: 2 },
  { name: "Jingle", head: 2, body: 1, feet: 1, scarf: 2, snack: 0 },
  { name: "Moss", head: 0, body: 2, feet: 2, scarf: 0, snack: 1 },
];
const HAS: Record<Trait, string[]> = {
  feet: ["walks in shoes", "rolls on two tracks", "flies low on a little rocket"],
  scarf: ["wears a striped scarf", "wears a scarf with polka dots", "wears a scarf with stars"],
  snack: ["is snacking on popcorn", "is snacking on blueberries", "is snacking on cookies"],
};
const SAW: Record<Trait, string[]> = {
  feet: ["Shoe prints! Left, right, left, right.", "Two long lines of little bumps, side by side.", "The dust is blown into a big swirl."],
  scarf: ["A little piece of cloth with stripes.", "A little piece of cloth with polka dots.", "A little piece of cloth with stars."],
  snack: ["Popcorn, all over the ground.", "Somebody dropped some blueberries.", "Cookie crumbs, with chocolate chips."],
};
/** For the second try: what the clue is really telling them. */
const MEANS: Record<Trait, string[]> = {
  feet: ["Shoes leave prints like that", "Something with two tracks rolled by", "Something flew very low and blew the dust around"],
  scarf: ["The cloth has stripes", "The cloth has polka dots", "The cloth has stars"],
  snack: ["Somebody was eating popcorn", "Somebody was eating blueberries", "Somebody was eating cookies"],
};
const LOOK_AT: Record<Trait, string> = { feet: "Look at how they get around.", scarf: "Look at their scarf.", snack: "Look at their snack." };

/* ---------- where they go ---------- */

export type Rel = "on" | "under" | "in" | "behind" | "next to";
interface Prop { name: string; rels: Rel[]; riddles: string[]; clean: string }
export type PlaceId = "park" | "fair" | "library";
/** Three across the back, then two in front. The models are p0 to p14, in this order. */
export const PLACES: Record<PlaceId, { name: string; props: Prop[] }> = {
  park: { name: "the park", props: [
    { name: "the tree", rels: ["behind", "next to"], riddles: ["I have a trunk, but I'm not an elephant. Birds sit on my arms.", "I wear green in the summer. Then I drop my clothes on the ground!"], clean: "Just a tree. A squirrel says hi." },
    { name: "the fountain", rels: ["in", "next to"], riddles: ["I splash all day long, and I never get thirsty.", "People throw pennies at me and make a wish."], clean: "Splash! Just water here." },
    { name: "the mailbox", rels: ["on", "behind"], riddles: ["I eat letters all day, but I can't read one word.", "Lift my red flag, and somebody comes to see me."], clean: "Just mail in there. We don't read other people's mail." },
    { name: "the bench", rels: ["on", "under"], riddles: ["I have legs, but I never walk. Sit on me when you're tired.", "I wait in the park all day so you can rest your feet."], clean: "Just a bench. Nice and clean." },
    { name: "the picnic basket", rels: ["in", "next to"], riddles: ["Lunch rides inside me. Ants wish they could, too.", "Carry me by my handle. I hope you like sandwiches."], clean: "Only sandwiches. Those aren't clues." },
  ] },
  fair: { name: "the fair", props: [
    { name: "the tent", rels: ["in", "behind"], riddles: ["I'm a house made of cloth. You can walk in, but you can't knock.", "My roof is pointy, and my walls flap in the wind."], clean: "Nobody in the tent." },
    { name: "the stage", rels: ["on", "next to"], riddles: ["Stand on me and sing. Everybody claps!", "I have curtains, but I'm not a window."], clean: "The stage is empty. The show is later." },
    { name: "the ticket booth", rels: ["on", "behind"], riddles: ["Stop here first, or you can't get on the rides.", "You give me money. I give you a little piece of paper."], clean: "Just tickets here." },
    { name: "the popcorn cart", rels: ["on", "under"], riddles: ["Pop, pop, pop! I roll on wheels, and I smell like butter.", "I'm on wheels, but I'm not a car. I make a noisy snack."], clean: "It smells so good. No clue, though." },
    { name: "the barrel", rels: ["in", "next to"], riddles: ["I'm round and made of wood. Tip me over, and I roll away.", "I'm like a big wooden cup, but don't drink from me!"], clean: "Knock, knock. Just a barrel." },
  ] },
  library: { name: "the library", props: [
    { name: "the bookshelf", rels: ["on", "next to"], riddles: ["I hold a hundred stories, but I never tell one.", "My back is always to the wall, and my arms are full of books."], clean: "Lots of books. No clue." },
    { name: "the tall clock", rels: ["behind", "next to"], riddles: ["I have hands, but I can't clap. I have a face, but I can't smile.", "Tick, tock. I tell you something all day without talking."], clean: "Tick, tock. Nothing here." },
    { name: "the big plant", rels: ["behind", "next to"], riddles: ["I drink water, but I don't have a mouth. I love a sunny window.", "I live in a pot, but nobody cooks me."], clean: "Just leaves." },
    { name: "the desk", rels: ["on", "under"], riddles: ["Homework happens on top of me. Pencils hide in my drawers.", "I have four legs and a lamp, and I'm good at spelling tests."], clean: "Just a desk and a lamp." },
    { name: "the beanbag", rels: ["on", "behind"], riddles: ["I'm soft and squishy. Flop down on me with a good book.", "I'm a chair with no legs. I change shape when you sit."], clean: "So squishy. No clue, though." },
  ] },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

/** Something put down in the picture. `prop` is which of the five it's by. */
export interface Item { what: string; prop: number; rel: Rel | "by" }

/* ---------- what a case is made of ---------- */

export interface Clue {
  /** Which model, and which small picture. */
  pic: string;
  prop: number;
  see: string;
}
interface Base {
  skill: SkillId;
  /** What Nari says when this part starts. */
  text: string;
}
export type Step =
  | (Base & { do: "look"; clues: Clue[] })
  | (Base & { do: "ask"; lines: string[] })
  | (Base & { do: "find"; note: string; targets: Item[]; right: number; nope: [string, string][]; got: string })
  | (Base & { do: "order"; cards: string[]; mixed: number[] })
  | (Base & { do: "who"; right: number; nope: [string, string][] })
  | (Base & { do: "rule"; clue: Clue; out: number[]; keep: string; drop: string })
  | (Base & { do: "pick"; options: string[]; right: number; nope: [string, string][]; from?: number[] })
  | (Base & { do: "sort"; items: { text: string; fact: boolean; why: string }[] });

export type Grade = 1 | 2;
export interface Case {
  id: string;
  grade: Grade;
  place: PlaceId;
  /** Robots in this case, by their number in PALS. */
  pals: number[];
  /** Always in the picture. */
  items: Item[];
  /** What was missing, held up at the end. */
  prize?: string;
  /** The hour and minutes on the clock, when it matters. */
  clock?: [number, number];
  hello: string;
  steps: Step[];
  /** Who explains at the end, and what they say. */
  end: { who?: number; text: string };
  bye: string;
}

type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.min(b - a, Math.floor(r() * (b - a + 1)));
const one = <T,>(r: Rand, list: readonly T[]): T => list[int(r, 0, list.length - 1)];
export function mix<T>(r: Rand, list: readonly T[]): T[] {
  const from = [...list];
  return list.map(() => from.splice(int(r, 0, from.length - 1), 1)[0]);
}
const name = (p: number) => PALS[p].name;

/** Somebody did it, and `n - 1` others didn't. One of them shares the first clue. */
function crew(r: Rand, n: number, first: Trait): { pals: number[]; did: number } {
  const did = int(r, 0, 5);
  const twin = PALS.findIndex((p, i) => i !== did && p[first] === PALS[did][first]);
  const rest = mix(r, [0, 1, 2, 3, 4, 5].filter((i) => i !== did && i !== twin)).slice(0, n - 2);
  return { pals: mix(r, [did, twin, ...rest]), did };
}
const PIC: Record<Trait, number> = { feet: 0, scarf: 3, snack: 6 };
const clue = (t: Trait, p: number, prop: number): Clue => ({ pic: `c${PIC[t] + PALS[p][t]}`, prop, see: SAW[t][PALS[p][t]] });
/** Why it can't be the one they picked. It never says who it is. */
function notThem(picked: number, did: number, clues: Trait[]): [string, string] {
  const t = clues.find((c) => PALS[picked][c] !== PALS[did][c])!;
  return [`Look at the clues again. Do they all fit ${name(picked)}? ${LOOK_AT[t]}`, `${MEANS[t][PALS[did][t]]}. But ${name(picked)} ${HAS[t][PALS[picked][t]]}.`];
}
const who = (pals: number[], did: number, clues: Trait[], text: string, skill: SkillId = "infer"): Step => ({ do: "who", skill, text, right: pals.indexOf(did), nope: pals.map((p) => (p === did ? ["", ""] : notThem(p, did, clues))) });
/** Puts the right answer somewhere new each time. */
function pick(r: Rand, skill: SkillId, text: string, right: string, wrong: [string, string, string][]): Step {
  const all = mix(r, [[right, "", ""] as [string, string, string], ...wrong]);
  return { do: "pick", skill, text, options: all.map((o) => o[0]), right: all.findIndex((o) => o[0] === right), nope: all.map((o) => [o[1], o[2]]) };
}
const PROVES: Record<Trait, (p: Pal) => string> = {
  feet: (p) => ["The shoe prints match {n}'s shoes.", "The bumpy lines match {n}'s tracks.", "The swirl in the dust matches {n}'s rocket."][p.feet].replace("{n}", p.name),
  scarf: (p) => ["The striped cloth matches {n}'s scarf.", "The polka-dot cloth matches {n}'s scarf.", "The cloth with stars matches {n}'s scarf."][p.scarf].replace("{n}", p.name),
  snack: (p) => ["The popcorn matches {n}'s snack.", "The blueberries match {n}'s snack.", "The cookie crumbs match {n}'s snack."][p.snack].replace("{n}", p.name),
};
function why(r: Rand, did: number, t: Trait): Step {
  const n = name(did);
  const other = one(r, [0, 1, 2].filter((k) => k !== PALS[did][t]));
  const lie = PROVES[t]({ ...PALS[did], [t]: other });
  return pick(r, "evidence", `How do you know it was ${n}? Pick the best reason.`, PROVES[t](PALS[did]), [
    [one(r, [`${n} looks like the kind of robot who would do it.`, `I just have a feeling it was ${n}.`, `${n} was very quiet today.`]), "That's a guess. Which one can we check with a clue?", "A good reason has a clue in it. Look in your notebook."],
    [lie, `Is that what we found? Look in your notebook.`, `We didn't find that. ${SAW[t][PALS[did][t]]}`],
  ]);
}
const spots = (r: Rand, n: number) => mix(r, [0, 1, 2, 3, 4]).slice(0, n);

/* ---------- the ten cases ---------- */

export interface Plan {
  id: string;
  grade: Grade;
  title: string;
  about: string;
  /** What goes up on the shelf when it's solved. */
  prize: string;
  make: (r: Rand) => Omit<Case, "id" | "grade">;
}

/** Where a note could be, as five envelopes that are easy to mix up. */
function notes(r: Rand, place: PlaceId, last: number): { targets: Item[]; right: number; note: string; nope: [string, string][] } {
  const props = PLACES[place].props;
  const prop = one(r, [0, 1, 2, 3, 4].filter((p) => p !== last));
  const rel = one(r, props[prop].rels);
  const same: Item = { what: "letter", prop, rel: props[prop].rels.find((x) => x !== rel)! };
  const others = mix(r, [0, 1, 2, 3, 4].filter((p) => p !== prop)).slice(0, 3).map((p): Item => ({ what: "letter", prop: p, rel: props[p].rels.includes(rel) ? rel : one(r, props[p].rels) }));
  const targets = mix(r, [{ what: "letter", prop, rel }, same, ...others]);
  const at = (i: Item) => `${i.rel} ${props[i.prop].name}`;
  const right = targets.findIndex((t) => t.prop === prop && t.rel === rel);
  const HOW: Record<Rel, string> = { on: "On means it's sitting on top.", under: "Under means it's down below.", in: "In means it's inside.", behind: "Behind means it's in the back, peeking out.", "next to": "Next to means it's right beside it." };
  return { targets, right, note: `Look ${rel} ${props[prop].name}.`, nope: targets.map((t, i) => (i === right ? ["", ""] : [`That one is ${at(t)}. Read the note one more time.`, t.prop === prop ? `Right place, but that one is ${at(t)}. ${HOW[rel]}` : `That one is ${at(t)}. Find ${props[prop].name} first.`])) };
}

interface Tale { place: PlaceId; hello: string; clues: Clue[]; items: Item[]; cards: string[]; end: string }
const TALES = (n: string): Tale[] => [
  { place: "park", hello: `${n} slipped in a puddle, and nobody knows where the water came from. Let's find out!`, items: [],
    clues: [{ pic: "leaves", prop: 0, see: "Leaves are all over the ground. It must have been windy!" }, { pic: "bucket", prop: 1, see: "This bucket tipped over. It's empty now." }, { pic: "puddle", prop: 3, see: "Here's the puddle. Somebody slid right through it." }],
    cards: ["The wind blew hard.", "The bucket tipped over.", "The water made a puddle.", `${n} slipped in the puddle.`], end: "So nobody did it. It was the wind! I'm okay, and I'll walk around next time." },
  { place: "fair", hello: "The balloons are gone from the popcorn cart! Did somebody take them? Let's find out.", items: [],
    clues: [{ pic: "string", prop: 3, see: "A loose string. This is where the balloons were tied." }, { pic: "feather", prop: 4, see: "A blue feather. A bird was here!" }, { pic: "loose", prop: 0, see: "There they are! The balloons got stuck by the tent." }],
    cards: ["The balloons were tied to the cart.", "A bird pulled on the string.", "The string came loose.", "The balloons floated to the tent."], end: "Nobody took them. It was a bird! I'll tie a better knot this time." },
  { place: "library", hello: "There are books all over the library floor! Did somebody throw them? Let's find out.", items: [],
    clues: [{ pic: "letter", prop: 0, see: "A note on the shelf. It says: Please don't keep the ball up here!" }, { pic: "ball", prop: 3, see: "A ball! It rolled all the way over here." }, { pic: "books", prop: 4, see: "Here are the books. Something bumped them." }],
    cards: ["The ball sat up on the shelf.", "The ball rolled off the shelf.", "The ball bumped a stack of books.", "The books fell on the floor."], end: "Nobody threw them. The ball rolled! Let's find it a better spot to sit." },
];

const clockWords = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;

/** Things anybody could walk over and check, and one that isn't so. */
function facts(r: Rand, place: PlaceId): { items: Item[]; say: { true: string; false: string }[] } {
  const props = PLACES[place].props;
  const [a, b, c] = spots(r, 3);
  const n = int(r, 2, 5);
  const near = n === 2 ? 3 : n === 5 ? 4 : n + one(r, [-1, 1]);
  const put = (what: string, prop: number) => {
    const rel = one(r, props[prop].rels);
    const flip = props[prop].rels.find((x) => x !== rel)!;
    return { item: { what, prop, rel } as Item, true: `The ${what} is ${rel} ${props[prop].name}.`, false: `The ${what} is ${flip} ${props[prop].name}.` };
  };
  const [ball, kite] = [put("ball", b), put("kite", c)];
  return { items: [{ what: `b${n}x`, prop: a, rel: "by" }, ball.item, kite.item], say: [{ true: `There are ${n} balloons.`, false: `There are ${near} balloons.` }, ball, kite] };
}

export const PLANS: Plan[] = [
  { id: "drum", grade: 1, title: "The missing drum", about: "Look closely", prize: "drum", make: (r) => {
    const place = one(r, ["park", "fair"] as const);
    const { pals, did } = crew(r, 3, "feet");
    const [a, b] = spots(r, 2);
    return { place, pals, items: [], prize: "drum", hello: "The big drum is gone, and the parade is today! Let's look for clues.",
      steps: [
        { do: "look", skill: "details", text: "Move your magnifying glass around. Find 2 clues!", clues: [clue("feet", did, a), clue("scarf", did, b)] },
        who(pals, did, ["feet", "scarf"], "Now look at our friends. Who fits both clues?"),
      ],
      end: { who: did, text: "It was me! I wanted to practice for the parade. I should have asked first. Here you go!" }, bye: "You looked closely, and you found the drum!" };
  } },
  { id: "notes", grade: 1, title: "Follow the notes", about: "On, under, in and behind", prize: "letter", make: (r) => {
    const place = one(r, PLACE_IDS);
    let last = -1;
    const pal = int(r, 0, 5);
    const steps = [0, 1, 2].map((i): Step => {
      const { note, ...n } = notes(r, place, last);
      last = n.targets[n.right].prop;
      return { do: "find", skill: "where", text: note, note, ...n, got: i < 2 ? "You found it! It has another note inside." : "You found it! This one says: Surprise!" };
    });
    return { place, pals: [pal], items: [], prize: "cake", hello: `Somebody left us a note at ${PLACES[place].name}. It says where to find the next one!`, steps, end: { who: pal, text: "Surprise! I made a cake for my favorite detective. I hid all the notes myself!" }, bye: "You read every note and found the right spot!" };
  } },
  { id: "first", grade: 1, title: "What happened first?", about: "Put it in order", prize: "bucket", make: (r) => {
    const pal = int(r, 0, 5);
    const t = one(r, TALES(name(pal)));
    return { place: t.place, pals: [pal], items: t.items, hello: t.hello, steps: [
      { do: "look", skill: "details", text: "Find 3 clues, and think about what happened.", clues: t.clues },
      { do: "order", skill: "order", text: "Now tell the story. What happened first? Then what?", cards: t.cards, mixed: until(() => mix(r, [0, 1, 2, 3]), (m) => m.some((x, i) => x !== i) && m[0] !== 0, () => [2, 0, 3, 1]) },
    ], end: { who: pal, text: t.end }, bye: "First, next, then, last. You told the whole story!" };
  } },
  { id: "mixed", grade: 1, title: "Somebody's mixed up", about: "Check what they say", prize: "glass", make: (r) => {
    const place = one(r, PLACE_IDS);
    const pals = mix(r, [0, 1, 2, 3, 4, 5]).slice(0, 3);
    const f = facts(r, place);
    const order = mix(r, [0, 1, 2]);
    const wrong = int(r, 0, 2);
    const oops = f.say[order[wrong]];
    const said = order.map((k, i) => (i === wrong ? f.say[k].false : f.say[k].true));
    const n = name(pals[wrong]);
    return { place, pals, items: f.items, prize: "ball", hello: `Three friends told me about ${PLACES[place].name}, but one of them is mixed up. Let's check!`, steps: [
      { do: "pick", skill: "check", text: "Look at the picture. Which one is not true?", options: said, right: wrong, from: pals, nope: said.map((s, i) => (i === wrong ? ["", ""] : [`Look at the picture. That one is true! Check the next one.`, "That's true. Point to each thing in the picture as you read."])) },
      pick(r, "check", `${n} needs help. What should ${n} say?`, oops.true, [[oops.false, "That's what was mixed up. Look at the picture again.", "That's the part that isn't true. What do you see?"], ...f.say.filter((s) => s !== oops).slice(0, 1).map((s): [string, string, string] => [s.false, "Is that true? Check the picture.", "That's not in the picture either. Look one more time."])]),
    ], end: { who: pals[wrong], text: "Oops! I wasn't wearing my glasses. Thanks for checking, and for being nice about it!" }, bye: "You didn't just believe it. You checked!" };
  } },
  { id: "lights", grade: 1, title: "The festival lights", about: "Everything you know", prize: "lights", make: (r) => {
    const { pals, did } = crew(r, 3, "snack");
    const [a, b] = spots(r, 2);
    const alibi = mix(r, ["I was painting signs all day. I used up all the blue paint!", "I was blowing up balloons. Whew! So many balloons.", "I was teaching my dance to the little robots."]);
    return { place: "fair", pals, items: [], prize: "lights", hello: "Oh no! The lights for the school festival are gone. Who took them, and why?", steps: [
      { do: "look", skill: "details", text: "Find 2 clues with your magnifying glass.", clues: [clue("snack", did, a), clue("scarf", did, b)] },
      { do: "ask", skill: "infer", text: "Tap each friend, and listen to what they say.", lines: pals.map((p) => (p === did ? "I was fixing something. It's for all of us, but I can't tell you yet!" : alibi.pop()!)) },
      who(pals, did, ["snack", "scarf"], "Who took the lights? Use both clues."),
      why(r, did, one(r, ["snack", "scarf"])),
      say(r, name(did), "Some of the lights were broken, so I fixed them! I wanted it to be a surprise.", "Thank you for fixing them! Next time, will you tell us, so we don't worry?"),
    ], end: { who: did, text: "I will! I didn't know you were worried. Let's turn them on together!" }, bye: "You found the clues, and you were kind. That's a real detective." };
  } },

  { id: "rule", grade: 2, title: "It can't be...", about: "Rule them out", prize: "kite", make: (r) => {
    const place = one(r, ["park", "fair"] as const);
    const order = mix(r, TRAITS);
    const { pals, did } = crew(r, 4, order[0]);
    const at = spots(r, 2);
    const clues = [clue(order[0], did, at[0]), clue(order[1], did, at[1])];
    return { place, pals, items: [], prize: "kite", hello: "Somebody borrowed the red-tailed kite. Four friends were here. Let's rule out the ones it can't be!", steps: [
      { do: "look", skill: "details", text: "Find 2 clues first.", clues },
      ...rules(pals, did, [order[0], order[1]], clues),
      why(r, did, order[1]),
    ], end: { who: did, text: "You got me! It was so windy, and that's perfect kite weather. I'll ask next time. Want a turn?" }, bye: "You ruled out everybody it couldn't be. That's how detectives think!" };
  } },
  { id: "riddles", grade: 2, title: "Riddle notes", about: "Figure out what it means", prize: "books", make: (r) => {
    const place = one(r, PLACE_IDS);
    const props = PLACES[place].props;
    const pal = int(r, 0, 5);
    const stops = spots(r, 3);
    return { place, pals: [pal], items: [], prize: "books", hello: `These notes are riddles! They don't say where to look at ${PLACES[place].name}. You have to figure it out.`, steps: stops.map((p, i): Step => {
      const note = one(r, props[p].riddles);
      return { do: "find", skill: "infer", text: note, note, right: p, targets: props.map((_, k) => ({ what: "", prop: k, rel: "by" })), got: i < 2 ? `Yes, ${props[p].name}! And there's another riddle.` : `Yes, ${props[p].name}! That was the last one.`, nope: props.map((q, k) => (k === p ? ["", ""] : [`Does all of it fit ${q.name}? Read each part again.`, `Not ${q.name}. Listen for the biggest clue: "${note.split(/(?<=[.!]) /).at(-1)}"`])) };
    }), end: { who: pal, text: "You solved all my riddles! You win my favorite books. I wrote the riddles last night in bed." }, bye: "The notes never said where. You figured it out!" };
  } },
  { id: "time", grade: 2, title: "Where was everybody?", about: "Read the clock", prize: "cake", make: (r) => {
    const pals = mix(r, [0, 1, 2, 3, 4, 5]).slice(0, 3);
    const did = int(r, 0, 2);
    // On the half hour or the quarter, and never right at the edge of somebody's visit.
    const t = int(r, 2, 4) * 60 + one(r, [15, 30, 45]);
    const start = Math.floor(t / 60) * 60 + (t % 60 === 45 ? 30 : 0);
    const span: [number, number] = [start, start + 60];
    const early: [number, number] = [span[0] - 60, span[0]];
    const late: [number, number] = [span[1], span[1] + 60];
    const here = (x: readonly number[]) => `I was at the fair from ${clockWords(x[0])} to ${clockWords(x[1])}.`;
    const others = mix(r, [
      { say: here(one(r, [early, late])), nope: (n: string, x: string): [string, string] => [`What time does the clock say? Was ${n} at the fair then?`, x] },
      { say: `I was in the library from ${clockWords(span[0])} to ${clockWords(span[1])}.`, nope: (n: string, x: string): [string, string] => [`Read what ${n} said again. Where was ${n}?`, x] },
    ]);
    const lines: string[] = [];
    const nope: [string, string][] = [];
    pals.forEach((p, i) => {
      if (i === did) return void (lines.push(here(span)), nope.push(["", ""]));
      const o = others.pop()!;
      lines.push(o.say);
      nope.push(o.nope(name(p), o.say.includes("library") ? `${name(p)} was in the library, so ${name(p)} couldn't be at the fair.` : `The cake was gone at ${clockWords(t)}. ${name(p)} said: "${o.say}"`));
    });
    const n = name(pals[did]);
    return { place: "fair", pals, items: [], prize: "cake", clock: [Math.floor(t / 60), t % 60], hello: "The cake was on the stage. Then somebody bumped the clock, and it stopped right when the cake went missing!", steps: [
      pick(r, "time", "What time did the clock stop?", clockWords(t), [[clockWords(Math.floor(t / 60) * 60 + ((t % 60) + 15 === 60 ? 0 : (t % 60) + 15)), "Look at the long hand. It counts the minutes.", "Count by fives from the 12 to the long hand."], [clockWords(((Math.floor(t / 60) % 12) + 1) * 60 + (t % 60)), "Look at the short hand. Which number did it pass?", "The short hand hasn't gotten to that hour yet."]]),
      { do: "ask", skill: "check", text: "Where was everybody? Tap each friend to find out.", lines },
      { do: "who", skill: "time", text: `Who was at the fair at ${clockWords(t)}?`, right: did, nope },
      pick(r, "evidence", `How do you know it was ${n}?`, `${n} was at the fair when the clock stopped.`, [[`${n} loves cake more than anybody.`, "Maybe so! But can we check it?", "That's a guess. Which one uses the clock?"], [`${n} was in the library all day.`, `Is that what ${n} said?`, `${n} said: "${lines[did]}"`]]),
    ], end: { who: pals[did], text: "I moved the cake into the shade so it wouldn't melt! I didn't mean to scare anybody. Who wants a slice?" }, bye: "You read the clock and checked every story!" };
  } },
  { id: "facts", grade: 2, title: "Fact or guess?", about: "Can we check it?", prize: "feather", make: (r) => {
    const place = one(r, PLACE_IDS);
    const f = facts(r, place);
    const pals = mix(r, [0, 1, 2, 3, 4, 5]).slice(0, 2);
    const [a, b] = pals.map(name);
    const free = [0, 1, 2, 3, 4].find((p) => !f.items.some((i) => i.prop === p))!;
    const spot = PLACES[place].props[free].name;
    const guesses = mix(r, [`I bet ${a} took it.`, `I think ${b} is hiding something.`, "It's probably gone forever.", "Somebody must be mad at us.", `Maybe ${a} forgot about it.`]).slice(0, 3);
    const truths = f.say.map((s) => s.true);
    return { place, pals, items: f.items, prize: "drum", hello: "The drum is missing, and everybody is talking at once. A fact is something we can check. A guess isn't.", steps: [
      { do: "sort", skill: "fact", text: "Read each one. Can we look and check it? Then it's a fact!", items: mix(r, [...truths.map((text) => ({ text, fact: true, why: "Look at the picture. We can check that one right now, so it's a fact." })), ...guesses.map((text) => ({ text, fact: false, why: "Can we look and see that? Nobody knows for sure, so it's a guess." }))]) },
      pick(r, "evidence", "Which one helps us find the drum?", `There's a round mark in the dust, and it goes to ${spot}.`, [[`I bet ${b} has it at home.`, "That's a guess. Which one could we go and check?", "We need something we can see with our own eyes."], ["Drums are really loud.", "That's true! But does it tell us where to look?", "It's a fact, but it doesn't help. Which one tells us where to go?"]]),
      { do: "find", skill: "where", text: `The mark goes to ${spot}. Tap ${spot}!`, note: `Look by ${spot}.`, right: free, targets: [0, 1, 2, 3, 4].map((prop) => ({ what: "", prop, rel: "by" })), got: "There it is! The drum rolled here all by itself.", nope: PLACES[place].props.map((q, k) => (k === free ? ["", ""] : [`That's ${q.name}. We need ${spot}.`, `That's ${q.name}. We need ${spot}.`])) },
    ], end: { who: pals[0], text: "It rolled away all by itself! I'm glad nobody got blamed for a guess." }, bye: "You stuck to the facts, and nobody got blamed!" };
  } },
  { id: "banner", grade: 2, title: "The big festival case", about: "Everything you know", prize: "star", make: (r) => {
    const order = mix(r, TRAITS);
    const { pals, did } = crew(r, 4, order[0]);
    const at = spots(r, 3);
    const clues = order.map((t, i) => clue(t, did, at[i]));
    const alibi = mix(r, ["I was up on the stage, singing. Everybody heard me!", "I was in line for tickets. It was a very long line.", "I was looking for my lost ball. I still can't find it."]);
    return { place: "fair", pals, items: [], prize: "lights", hello: "Every decoration for the festival is gone, and it starts tonight! This is the biggest case we've ever had.", steps: [
      { do: "look", skill: "details", text: "Find all 3 clues.", clues },
      { do: "ask", skill: "check", text: "Tap each friend. What were they doing?", lines: pals.map((p) => (p === did ? "I saw dark clouds this morning. I had to move fast!" : alibi.pop()!)) },
      ...rules(pals, did, [order[0], order[1]], clues),
      pick(r, "infer", `${name(did)} said, "I saw dark clouds this morning. I had to move fast!" Why would ${name(did)} move the decorations?`, "To keep them dry in the rain.", [["To play a mean trick.", "Would dark clouds make you play a trick? What do dark clouds bring?", "Dark clouds mean something is coming. What is it?"], ["To make them darker.", "Hmm. What do dark clouds bring?", "Dark clouds mean something is coming. What is it?"]]),
      say(r, name(did), "I didn't want our decorations to get wet. I forgot to tell anybody!", "You were taking care of us! Next time, can you leave a note?"),
    ], end: { who: did, text: "A note! That's a good idea. Come on, the sun is out. Let's put everything back up!" }, bye: "You solved the biggest case in town. The club is lucky to have you." };
  } },
];
/** One round for each clue. Everybody who doesn't fit steps back. */
function rules(pals: number[], did: number, order: [Trait, Trait], clues: Clue[]): Step[] {
  let left = pals.map((_, i) => i);
  return order.map((t, i): Step => {
    const out = left.filter((k) => PALS[pals[k]][t] !== PALS[did][t]);
    left = left.filter((k) => !out.includes(k));
    return { do: "rule", skill: "rule", clue: clues[i], out, text: i ? "Here's the next clue. Who else can't it be?" : "Look at this clue. Tap everybody it can't be.", keep: `${MEANS[t][PALS[did][t]]}. ${LOOK_AT[t]}`, drop: LOOK_AT[t] };
  });
}
function say(r: Rand, n: string, reason: string, kind: string): Step {
  return pick(r, "kind", `${n} said, "${reason}" What would you say back?`, kind, [
    [one(r, ["You're in big trouble!", "You always mess things up!"]), `How would that make ${n} feel? Try a kinder one.`, `${n} was trying to help. What could you say that helps next time, too?`],
    [one(r, ["Whatever. I don't care.", "I'm telling everybody it was you!"]), `${n} was trying to help. What would you want to hear?`, `Say thank you, and say what would help next time.`],
  ]);
}
function until<T>(make: () => T, good: (t: T) => boolean, last: () => T): T {
  for (let i = 0; i < 60; i++) {
    const t = make();
    if (good(t)) return t;
  }
  return last();
}
export const plan = (id: string) => PLANS.find((p) => p.id === id);
export const caseKey = (p: Pick<Plan, "id">) => `case:${p.id}`;
export const makeCase = (p: Plan, r: Rand = Math.random): Case => ({ id: p.id, grade: p.grade, ...p.make(r) });
export const solved = (keys: string[]) => PLANS.filter((p) => keys.includes(caseKey(p)));
/** Who's still standing there after the rounds before this one. */
export const stillIn = (c: Case, at: number) => c.pals.map((_, i) => i).filter((i) => !c.steps.slice(0, at).some((s) => s.do === "rule" && s.out.includes(i)));
/** The clues they've found before this part. */
export const notebook = (c: Case, at: number) => c.steps.slice(0, at).flatMap((s) => (s.do === "look" ? s.clues : []));

/** `misses` holds the number of every part that went wrong at least once. */
export function learned(c: Case, misses: number[]): [SkillId, boolean][] {
  const out = new Map<SkillId, boolean>();
  c.steps.forEach((s, i) => out.set(s.skill, (out.get(s.skill) ?? true) && !misses.includes(i)));
  return [...out];
}

/* ---------- the clubhouse ---------- */

export const PAINTS = [["Blue", "#3f7fe0"], ["Gold", "#ffb92e"], ["Green", "#2fb59b"], ["Red", "#e5543f"], ["Purple", "#8a63d6"]] as const;
export const BADGES = ["Star", "Moon", "Paw", "Bolt"] as const;
export interface House { paint: number; badge: number }
export const NEW_HOUSE: House = { paint: 0, badge: 0 };
export const packHouse = (h: House) => `${h.paint}-${h.badge}`;
export function openHouse(v: unknown): House | null {
  if (typeof v !== "string" || !/^\d-\d$/.test(v)) return null;
  const [paint, badge] = v.split("-").map(Number);
  return paint < PAINTS.length && badge < BADGES.length ? { paint, badge } : null;
}
export const cleanHouse = (v: unknown) => (openHouse(v) ? (v as string) : "");
