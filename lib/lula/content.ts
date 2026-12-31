// What the word, talk, rhythm and verse games are made of. All original.

/* Signal Split: n noun, v verb, a adjective, d adverb, . everything else. */
export type Tag = "n" | "v" | "a" | "d" | ".";
export const HUNTS: { tag: Exclude<Tag, ".">; name: string; plural: string; tip: string }[] = [
  { tag: "n", name: "noun", plural: "nouns", tip: "a person, place, thing or idea" },
  { tag: "v", name: "verb", plural: "verbs", tip: "what someone or something does" },
  { tag: "a", name: "adjective", plural: "adjectives", tip: "a word that describes a noun" },
  { tag: "d", name: "adverb", plural: "adverbs", tip: "how, when or how often something happens" },
];
/** "word/tag" pairs. Untagged words are never a right answer. */
const LINES = [
  "The drone/n climbs/v quickly/d above the quiet/a field/n",
  "Maya/n fixed/v the broken/a sensor/n yesterday/d",
  "Our team/n carefully/d packed/v the tiny/a camera/n",
  "The old/a bus/n rattles/v loudly/d past the library/n",
  "Devon/n writes/v sharp/a lyrics/n and performs/v them fearlessly/d",
  "A bright/a comet/n slowly/d crossed/v the sky/n",
  "The coach/n calmly/d explained/v the new/a play/n",
  "Imani/n painted/v a huge/a mural/n downtown/d",
  "The heavy/a rocket/n finally/d leaves/v the ground/n",
  "My cousin/n often/d builds/v strange/a machines/n",
  "The robot/n turned/v left/d and dropped/v the red/a block/n",
  "Salty/a waves/n constantly/d shape/v the rocky/a coast/n",
  "The editor/n quietly/d cut/v the boring/a scene/n",
  "Amari/n solved/v the hard/a puzzle/n first/d",
  "The shy/a singer/n suddenly/d found/v her courage/n",
  "Strong/a magnets/n lift/v the train/n smoothly/d",
];
export const SENTENCES: { word: string; tag: Tag }[][] = LINES.map((l) =>
  l.split(" ").map((w) => {
    const [word, tag] = w.split("/");
    return { word, tag: (tag ?? ".") as Tag };
  })
);

/* On Beat: each line is four beats. *Stars* mark the word that lands on one. */
export interface Verse {
  id: string;
  title: string;
  bpm: number;
  lines: string[];
  questions: { q: string; options: string[]; right: number; why: string }[];
}
export const VERSES: Verse[] = [
  {
    id: "first-draft",
    title: "First Draft",
    bpm: 76,
    lines: [
      "My *first* try *fell* like a *bridge* made of *string*",
      "So I *looked* at the *knots* and I *changed* every*thing*",
      "The *next* one *held* for a *minute* or *two*",
      "Now I *know* what to *fix* and I *know* what to *do*",
    ],
    questions: [
      { q: "What is \"like a bridge made of string\" doing?", options: ["Comparing the first try to something weak", "Telling you they built a real bridge", "Rhyming with nothing"], right: 0, why: "It's a simile: it uses \"like\" to show how easily the first try fell apart." },
      { q: "\"The next one held for a minute or two.\" Why does that line matter?", options: ["It shows they gave up", "It tells you what time it was", "It shows the second try was better, but not done"], right: 2, why: "Better isn't finished. It held longer, so the fix was working, and there was still more to fix." },
      { q: "What's the big idea?", options: ["Bridges are hard to build", "Failing showed them what to fix", "You should get it right the first time"], right: 1, why: "Each try taught them something. The last line says what they know now." },
    ],
  },
  {
    id: "night-shift",
    title: "Night Shift",
    bpm: 84,
    lines: [
      "The *city* hums *low* while the *satellites* *pass*",
      "And the *moon* leaves a *stripe* on a *wide* sheet of *glass*",
      "My *aunt* clocks *in* when the *streetlights* come *on*",
      "She *carries* the *night* till she *hands* it to *dawn*",
    ],
    questions: [
      { q: "What does \"she carries the night\" mean here?", options: ["She works through the whole night", "She has a heavy bag", "She is afraid of the dark"], right: 0, why: "Nobody can pick up a night. It's a metaphor for working until morning." },
      { q: "How does the speaker seem to feel about their aunt?", options: ["Annoyed", "Proud", "Confused"], right: 1, why: "They make her job sound strong and important, like she's handing over something big." },
      { q: "Which words rhyme at the ends of the last two lines?", options: ["\"on\" and \"dawn\"", "\"pass\" and \"glass\"", "\"night\" and \"dawn\""], right: 0, why: "\"On\" and \"dawn\" end lines three and four. \"Pass\" and \"glass\" rhyme too, but they end the first two lines." },
    ],
  },
  {
    id: "loud-quiet",
    title: "Loud Quiet",
    bpm: 92,
    lines: [
      "I *don't* say *much* when the *room* gets *loud*",
      "But I'm *hearing* the *things* that get *lost* in a *crowd*",
      "So *when* I *speak* and the *chatter* goes *still*",
      "It's *not* that I'm *new* here it's *just* that I *will*",
    ],
    questions: [
      { q: "Why is the speaker quiet?", options: ["They have nothing to say", "They're listening closely", "They're new"], right: 1, why: "Line two says it: they hear what gets lost in a crowd." },
      { q: "\"The chatter goes still\" means…", options: ["People stop and listen", "The room gets cold", "Everyone leaves"], right: 0, why: "When the speaker finally talks, people pay attention." },
      { q: "What does the last line tell you about the speaker?", options: ["They're too scared to talk", "They speak when they decide to", "They just moved here"], right: 1, why: "\"It's just that I will\" means talking is their choice. Being quiet isn't the same as being afraid." },
    ],
  },
];

/* Say It Straight */
export interface Chat {
  id: string;
  title: string;
  setup: string;
  thread: { from: string; text: string }[];
  options: { text: string; kind: "straight" | "sharp" | "silent"; after: string; why: string }[];
}
export const CHATS: Chat[] = [
  {
    id: "group-project",
    title: "The group project",
    setup: "It's due Friday. You've done two of the four slides.",
    thread: [{ from: "Kei", text: "are we good for friday??" }, { from: "Jo", text: "lol i thought somebody else was doing it" }, { from: "Kei", text: "same 😭" }],
    options: [
      { text: "I've finished slides 1 and 2. Kei, can you take 3? Jo, can you take 4? Send them by Thursday so we can run through it.", kind: "straight", after: "Kei: ok I got 3. Jo: 4 is me, tomorrow after practice", why: "You said what's done, asked each person for one thing, and gave a time. Nobody had to guess." },
      { text: "wow. so I do everything like always. cool.", kind: "sharp", after: "Jo: chill. Kei: nobody even asked you to", why: "You might be right to be annoyed. But now you're talking about tone, and the slides still aren't done." },
      { text: "all good, I'll just do it", kind: "silent", after: "Jo: goat 🐐", why: "It's fast tonight, and next time you'll get all four slides again. Asking isn't being difficult." },
    ],
  },
  {
    id: "screenshot",
    title: "The screenshot",
    setup: "A friend posted a private message of yours in the group.",
    thread: [{ from: "Dre", text: "[your message to Dre]" }, { from: "Dre", text: "HELP why did they say this 💀" }, { from: "Sam", text: "💀💀" }],
    options: [
      { text: "Dre, I sent that just to you. Please delete it. Can we talk after school?", kind: "straight", after: "Dre deleted a message. Dre: my bad fr. yeah let's talk", why: "You named what happened, asked for one clear thing, and moved the rest out of the group." },
      { text: "ok then I'll post what YOU said about Sam", kind: "sharp", after: "Sam: wait what did Dre say about me??", why: "Now three people are hurt, and you did the same thing that was done to you." },
      { text: "lol", kind: "silent", after: "Sam: 😂 what else you got", why: "Laughing it off tells them it's fine. If it isn't, you get to say so." },
    ],
  },
  {
    id: "left-out",
    title: "Saturday",
    setup: "You find out everyone's going to the skating rink. Nobody told you.",
    thread: [{ from: "Ty", text: "what time saturday" }, { from: "Mo", text: "2! rink then food" }],
    options: [
      { text: "Hey, I didn't hear about Saturday. I'd like to come. Is there room?", kind: "straight", after: "Mo: omg I thought Ty told you. yes come!", why: "You said how it is without blaming anyone. It might be a mix-up. If the answer's no, at least you know." },
      { text: "so y'all just don't like me. got it", kind: "sharp", after: "Ty: huh?? nobody said that", why: "You filled in the reason before you asked. Ask first, then decide." },
      { text: "(say nothing and mute the chat)", kind: "silent", after: "Mo: is everybody in?", why: "Taking a minute is fine. But they may not know you feel left out." },
    ],
  },
  {
    id: "your-mistake",
    title: "You messed up",
    setup: "You told someone's secret. They found out.",
    thread: [{ from: "Ari", text: "I told you that because I trusted you" }],
    options: [
      { text: "You're right. I told Jo, and I shouldn't have. I'm sorry. I'll tell Jo to keep it quiet. What would help?", kind: "straight", after: "Ari: thank you for saying it. I need some time", why: "You owned it, named it, and offered to fix what you can. You can't make someone forgive you on your schedule." },
      { text: "ok but you tell people my stuff too", kind: "sharp", after: "Ari: this is why I'm mad", why: "Even if it's true, it dodges the thing they're telling you about." },
      { text: "sorry you feel that way", kind: "silent", after: "Ari: that's not an apology", why: "It says sorry about their feelings, not about what you did." },
    ],
  },
  {
    id: "teacher",
    title: "The grade",
    setup: "You think your essay was graded wrong. You're emailing your teacher.",
    thread: [{ from: "Subject", text: "My essay grade" }],
    options: [
      { text: "Hi Ms. Reyes, I got a 72 on my essay. The rubric says evidence is worth 20 points, and I used three quotes. Could we look at it together this week?", kind: "straight", after: "Ms. Reyes: Thanks for pointing to the rubric. Come by Wednesday at lunch.", why: "You gave the facts, showed you read the rubric, and asked for something easy to say yes to." },
      { text: "This grade is unfair and I want it changed.", kind: "sharp", after: "Ms. Reyes: What part do you disagree with?", why: "It might be unfair. But you gave them nothing to look at, so you'll have to start over." },
      { text: "(don't send it)", kind: "silent", after: "The 72 stays a 72.", why: "Teachers miss things. Asking politely costs you a two-minute email." },
    ],
  },
  {
    id: "heavy",
    title: "A heavy message",
    setup: "It's late. A friend sends this.",
    thread: [{ from: "Nia", text: "I don't want to be here anymore. don't tell anybody" }],
    options: [
      { text: "I'm really glad you told me. I care about you, so I'm getting a grown-up to help right now. You can also call or text 988. I'm still here.", kind: "straight", after: "Nia: ok. please stay on", why: "This is one secret you don't keep. Stay with them, and get an adult you trust right away, even if they're mad at you for a while. 988 is free, any time." },
      { text: "don't talk like that 🙄 you're fine", kind: "sharp", after: "Nia: forget I said anything", why: "It shuts the door. Take it seriously every time." },
      { text: "ok I won't tell", kind: "silent", after: "Nia: thanks", why: "It feels loyal, but it leaves both of you alone with something too big. Tell a grown-up you trust tonight, or call or text 988." },
    ],
  },
];

/* Loop Lab: blocks are counted in sixteenths of a bar. */
export const BLOCKS = [
  { size: 8, label: "1/2", sound: "bass" },
  { size: 4, label: "1/4", sound: "kick" },
  { size: 2, label: "1/8", sound: "snare" },
  { size: 1, label: "1/16", sound: "hat" },
] as const;
export type BlockSize = (typeof BLOCKS)[number]["size"];
export interface LoopJob {
  ask: string;
  start: BlockSize[];
  hint: string;
  check: (bar: BlockSize[]) => boolean;
}
const count = (bar: BlockSize[], s: BlockSize) => bar.filter((b) => b === s).length;
export const LOOPS: LoopJob[] = [
  { ask: "Fill the bar using only quarters.", start: [], hint: "How many 1/4s make 1 whole?", check: (b) => b.every((x) => x === 4) },
  { ask: "This bar is 5/8 full. Finish it.", start: [8, 2], hint: "8/8 is a full bar. 8/8 take away 5/8 is…", check: () => true },
  { ask: "Use exactly 5 blocks.", start: [], hint: "Start with four 1/4s, then trade one for two smaller blocks.", check: (b) => b.length === 5 },
  { ask: "Make half the bar out of eighths. Use no eighths in the other half.", start: [], hint: "1/2 is the same as how many 1/8s?", check: (b) => count(b, 2) === 4 },
  { ask: "Use at least one of every block.", start: [], hint: "1/2 + 1/4 + 1/8 + 1/16 is 15/16. What's missing?", check: (b) => [8, 4, 2, 1].every((s) => count(b, s as BlockSize) > 0) },
  { ask: "This bar is 7/16 full. Finish it with exactly 3 blocks.", start: [4, 2, 1], hint: "You need 9/16. Which three blocks make 9/16?", check: (b) => b.length === 6 },
];
