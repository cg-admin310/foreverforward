// Everything there is to play, in one list. Pages, the arcade and the sitemap read it.

import type { BucketId } from "./buckets";

export interface GameInfo {
  id: string;
  name: string;
  bucket: BucketId;
  /** What you do, in one line. */
  line: string;
  /** What it practices, for grown-ups and tutors. */
  skill: string;
  minutes: string;
  /** How to play, in three short steps. */
  how: [string, string, string];
  /** Just for fun: costs points to play, and pays none. */
  fun?: boolean;
  /** What one play costs. */
  price?: number;
  /** Friends can play it at the same time, on the same layout. */
  together?: boolean;
  /** You play for time. Scores are kept as skyline.ts keeps them. */
  timed?: boolean;
  /** It starts on the plaza, not at a cabinet in the game room. */
  outside?: boolean;
}

export const GAMES: GameInfo[] = [
  { id: "grid-race", name: "Grid Race", bucket: "math", line: "Steer through the right answer. Hit it and you boost.", skill: "Fractions, percents, integers and one-step equations", minutes: "1 min", how: ["Read the question at the top.", "Steer into the lane with the right answer: arrow keys, or the two buttons.", "Right answers boost you. Go as far as you can in a minute."], together: true },
  { id: "loop-lab", name: "Loop Lab", bucket: "math", line: "Build a beat that adds up to exactly one bar.", skill: "Adding and comparing fractions", minutes: "5 min", how: ["Tap blocks to add notes. Each one is a fraction of the bar.", "Fill the bar to exactly 1, and match the job.", "Drop it to hear your loop play."] },
  { id: "signal-split", name: "Signal Split", bucket: "words", line: "Catch every noun, verb or adjective before the signal drops.", skill: "Parts of speech in real sentences", minutes: "3 min", how: ["You get a sentence and one kind of word to find.", "Tap every one before the signal runs out.", "A wrong tap costs you two seconds."] },
  { id: "on-beat", name: "On Beat", bucket: "words", line: "Read the verse, tap the beat, then break down what it means.", skill: "Reading fluency and comprehension", minutes: "4 min", how: ["Read the verse out loud once.", "Tap the pad, or the space bar, on every gold word.", "Then answer what the verse really means."] },
  { id: "launch-window", name: "Launch Window", bucket: "science", line: "Land a supply pod on worlds where gravity is different.", skill: "Gravity, angle and force", minutes: "5 min", how: ["Set the angle and the speed.", "Launch. You get four pods for each world.", "Use each miss to fix the next launch."] },
  { id: "say-it-straight", name: "Say It Straight", bucket: "talk", line: "The group chat is heating up. What do you send?", skill: "Assertive messages, listening and repair", minutes: "5 min", how: ["Read the chat.", "Pick what you'd send, and see how it lands.", "You can always go back and try another reply."] },
  { id: "reset", name: "Reset", bucket: "mind", line: "Two minutes to slow down and name what's going on.", skill: "Breathing and naming feelings", minutes: "2 min", how: ["Breathe with the circle.", "Name how you feel. Nobody sees it, and it isn't saved.", "Get one thing to try."] },
  { id: "hover-dash", name: "Hover Dash", bucket: "mind", line: "Jump, duck and don't stop. It only gets faster.", skill: "Just for fun", minutes: "As long as you last", how: ["Jump rocks and duck under robots: up and down arrows, or the buttons.", "Grab gems. Every ten in a row gives you a shield.", "Three hits and it's over."], fun: true, price: 20, together: true },
  { id: "stack-up", name: "Stack Up", bucket: "math", line: "Drop each floor right on top. Miss, and the tower gets thinner.", skill: "Just for fun", minutes: "2 min", how: ["Tap or press space to drop each floor.", "Whatever hangs over gets cut off.", "Land it dead on and the tower grows back a little."], fun: true, price: 15, together: true },
  { id: "skyline-run", name: "Skyline Run", bucket: "mind", line: "Vault across the rooftops, then fly over the city. Or fly first, and land running.", skill: "Just for fun", minutes: "About a minute", how: ["On the roofs: steer with the arrows, Space to vault, down arrow to slide.", "In the air: the arrows fly you every way. Go through the rings to speed up.", "Gold chips fill your boost. Hold Shift to use it."], fun: true, together: true, timed: true, outside: true },
  // Rooms send games by their place in this list, so new ones go at the end.
  { id: "street-dash", name: "Street Dash", bucket: "mind", line: "A race on foot all over Eastbank: long streets, tight alleys, the plaza, and the river boardwalk.", skill: "Just for fun", minutes: "About a minute", how: ["Steer with the arrows. Space vaults, down arrow slides.", "In the alleys, jump toward a lit wall to run along it. Space kicks off.", "The track never changes, so learn it and race your own best."], fun: true, together: true, timed: true, outside: true },
  { id: "sky-dash", name: "Sky Dash", bucket: "mind", line: "A big lap in the air: over to Downtown, low across the river, and out over the red ground.", skill: "Just for fun", minutes: "About a minute", how: ["The arrows fly you every way. Rings speed you up.", "Delivery drones cross the lane. Press Space to barrel roll past them.", "Gold chips fill your boost. Hold Shift to use it."], fun: true, together: true, timed: true, outside: true },
];
/** Games friends can play together. Rooms send a game by its place in this list, so only add to the end. */
export const TOGETHER = GAMES.filter((g) => g.together).map((g) => g.id);

export const game = (id: string) => GAMES.find((g) => g.id === id);

export interface Project {
  id: string;
  name: string;
  bucket: BucketId;
  time: string;
  need: string;
  why: string;
  steps: string[];
  show: string;
}

/** Real-life projects. The jar comes first and takes a few supplies; the rest use what's already at home. None needs a camera or an account. */
export const PROJECTS: Project[] = [
  { id: "jar-garden", name: "Grow your own dinner", bucket: "science", time: "20 minutes to set up, about five weeks to eat", need: "a wide-mouth jar, a net cup that sits in the top, lettuce seeds, a grow plug, plant food made for hydroponics, some foil and a sunny window. Some of it costs money, so ask a grown-up first", why: "The roots drink from a jar instead of digging through dirt. It's called hydroponics, and you can eat what you grow.", steps: ["Wash the jar. Wrap the outside in foil, because light in the water grows green slime.", "Soak the plug. Tuck in two or three lettuce seeds and set the plug in the net cup.", "With a grown-up, mix the plant food into clean water, just how the label says. It's food for plants, not people, so wash your hands after.", "Fill the jar until the water touches the bottom of the cup. Set the cup in the top.", "Put it in your sunniest window. When the seeds come up, keep the strongest one and snip the others.", "Check it every few days. The water will drop. That's good: the top roots need air. If it gets really low, fill it halfway, never to the top.", "At about five weeks, snip the outside leaves, rinse them and eat. Leave the middle, and it keeps growing."], show: "What did it taste like, next to the kind in a bag?" },
  { id: "bridge", name: "Paper bridge", bucket: "science", time: "45 min", need: "4 sheets of paper, tape, two stacks of books, coins", why: "Engineers test, break and fix. You're about to do all three.", steps: ["Set two stacks of books a hand and a half apart.", "Lay one flat sheet across. Add coins until it drops. Write down the number.", "Fold a sheet like an accordion and test again.", "Design a third bridge your way: tubes, triangles, layers. Two sheets at most.", "Test it three times and write down the average number of coins."], show: "Which shape won, and why do you think it did?" },
  { id: "wifi-map", name: "Map your signal", bucket: "science", time: "30 min", need: "Paper, a pencil, a phone or computer on your home Wi-Fi", why: "It's how network crews decide where equipment goes.", steps: ["Sketch the rooms where you live. It doesn't have to be neat.", "Mark where the router sits.", "Stand in each room and count the Wi-Fi bars. Write the number on your map.", "Circle the weakest spot. List what's between it and the router: walls, a fridge, a mirror.", "Pick one change you'd test, and say what you expect to happen."], show: "What blocks your signal the most?" },
  { id: "budget", name: "Price a day out", bucket: "math", time: "40 min", need: "Paper, a way to look up prices with a grown-up", why: "Planning beats wishing. This is planning.", steps: ["Pick a day out for four people and a limit, like $100.", "List every cost: getting there, tickets, food, one surprise.", "Look up real prices. Add them, then add 10% for what you forgot.", "Cut or swap until you're under the limit.", "Work out the cost per person."], show: "What did you cut first, and what would you never cut?" },
  { id: "scale-room", name: "Your room, to scale", bucket: "math", time: "60 min", need: "Grid paper (or draw your own), something to measure with", why: "Architects, set designers and game builders all start here.", steps: ["Measure your room, or a space you share.", "Pick a scale, like 1 square = 1 foot.", "Draw the walls, the door and the window.", "Measure the big things and draw them to scale on another sheet. Cut them out.", "Move them around until you find a layout you like better."], show: "What was your scale, and what did you move?" },
  { id: "interview", name: "Ask somebody's story", bucket: "talk", time: "60 min", need: "An older person you know well, paper", why: "Good questions are a skill. So is being quiet long enough to hear the answer.", steps: ["Choose someone older in your family or your building that your family knows.", "Write six questions that can't be answered yes or no.", "Ask if they have 20 minutes. Tell them why you picked them.", "Listen more than you talk. Ask one follow-up you didn't plan.", "Write one page: the best story they told, and what surprised you.", "Read it to them, and fix anything you got wrong."], show: "What's one thing you didn't know before?" },
  { id: "review", name: "Write a real review", bucket: "words", time: "40 min", need: "A game, show, album or book you have an opinion about", why: "An opinion gets interesting when you can back it up.", steps: ["Pick something you finished.", "Write one sentence that says what you think of it.", "List three specific moments that prove your point.", "Write it in three short paragraphs. Cut every \"very\" and \"really\".", "Read it out loud. Fix whatever trips you up."], show: "What's your strongest sentence?" },
  { id: "teach-it", name: "Teach it in five", bucket: "talk", time: "45 min", need: "Something you're good at, one person to teach", why: "You find out how well you know something when you explain it.", steps: ["Pick one small thing: a move, a trick, a recipe, a shortcut.", "Break it into three to five steps.", "Teach someone without doing it for them.", "Ask where they got lost.", "Fix that step, then teach it again."], show: "Which step did you have to change?" },
  { id: "week-log", name: "A week of sleep", bucket: "mind", time: "5 min a day, 7 days", need: "Paper", why: "Your brain does a lot of its filing while you're out.", steps: ["Draw a chart with seven days.", "Each morning, write when you fell asleep and woke up, about.", "Each afternoon, rate your energy from 1 to 5.", "Try one change halfway through, like putting your phone across the room.", "At the end, look for a pattern."], show: "Did your sleep and your energy line up?" },
];
export const PROJECT_POINTS = 80;

/** What a player wears. Saves and rooms send these by number, so only ever add to the end of a list. */
export interface Look {
  skin: number;
  hair: number;
  top: number;
  bottom: number;
  shoes: number;
  extra: number;
  jet: number;
  /** Which 3D teen they are, counting from 1 in PLAYERS. 0 is the figure they build themselves. */
  teen: number;
}
export const START_LOOK: Look = { skin: 3, hair: 0, top: 0, bottom: 0, shoes: 0, extra: 0, jet: 0, teen: 0 };
/** The parts the mall sells. */
export type Slot = "top" | "bottom" | "shoes" | "extra" | "jet";

export const SKIN = ["#F0C9A4", "#D9A06B", "#B97A48", "#94582F", "#6E3F22", "#4A2A18"];
export const HAIR = ["Short fade", "Afro", "Two puffs", "Locs", "Long braids", "High top", "Hijab", "Straight"] as const;

/** What's drawn on a top. */
export type Print = "stripe" | "zip" | "star" | "ff" | "lula" | "split" | "number" | "letter";
export interface Wear {
  name: string;
  color: string;
  /** Points. 0 is yours from the start. */
  price: number;
  print?: Print;
  /** The print's color. */
  ink?: string;
  hood?: boolean;
  /** Sleeves in another color. */
  sleeve?: string;
  /** Big pockets on the legs. */
  pocket?: boolean;
}
export const TOPS: Wear[] = [
  { name: "Gold tee", color: "#F2A93B", price: 0 },
  { name: "Coral hoodie", color: "#FF6B4A", price: 0, hood: true },
  { name: "Teal jersey", color: "#19C3A6", price: 0, print: "number", ink: "#FFFFFF" },
  { name: "Navy jacket", color: "#24407F", price: 80, print: "zip", ink: "#FFC93C" },
  { name: "Flight suit", color: "#F3F5FA", price: 150, print: "zip", ink: "#FF6B4A" },
  { name: "Pink bomber", color: "#FF8FC0", price: 150, print: "zip", ink: "#0F1E45" },
  { name: "Field jacket", color: "#5E8C4A", price: 180, print: "zip", ink: "#F3D39A" },
  { name: "Violet suit", color: "#9474D8", price: 300, print: "split", ink: "#C9F23C" },
  { name: "LULA tee", color: "#0F1E45", price: 120, print: "lula", ink: "#FFC93C" },
  { name: "Forever Forward hoodie", color: "#20242F", price: 250, print: "ff", ink: "#FFC93C", hood: true },
  { name: "Star tee", color: "#FFFFFF", price: 100, print: "star", ink: "#FF6B4A" },
  { name: "Striped rugby", color: "#19A78E", price: 140, print: "stripe", ink: "#FFF6DC" },
  { name: "LULA heavyweight hoodie", color: "#1B2A55", price: 280, print: "lula", ink: "#F2A93B", hood: true },
  { name: "LULA varsity jacket", color: "#1F4A38", price: 350, print: "letter", ink: "#F2A93B", sleeve: "#F3E9D2" },
];
export const BOTTOMS: Wear[] = [
  { name: "Dark jeans", color: "#263A6B", price: 0 },
  { name: "Tan cargos", color: "#C2A06B", price: 0 },
  { name: "Black joggers", color: "#20242F", price: 0 },
  { name: "Lab whites", color: "#E7ECF7", price: 100 },
  { name: "Coral shorts", color: "#FF6B4A", price: 80 },
  { name: "Violet track pants", color: "#7D5CC6", price: 120 },
  { name: "Cargo joggers", color: "#B8945F", price: 160, pocket: true },
];
export const SHOES: Wear[] = [
  { name: "White", color: "#FFFFFF", price: 0 },
  { name: "Red", color: "#E2432F", price: 0 },
  { name: "Volt", color: "#C9F23C", price: 90 },
  { name: "Gold", color: "#F2A93B", price: 160 },
  { name: "Sky", color: "#6F9BFF", price: 90 },
  { name: "Midnight", color: "#161B2E", price: 120 },
  { name: "Red high-tops", color: "#C8202F", price: 220 },
  { name: "Silver runners", color: "#BFC7D2", price: 200 },
  { name: "Lavender platforms", color: "#B9A2E8", price: 200 },
];
export const EXTRAS: { name: string; price: number }[] = [
  { name: "Nothing extra", price: 0 },
  { name: "Glasses", price: 0 },
  { name: "Headphones", price: 90 },
  { name: "Chain", price: 140 },
  { name: "Halo", price: 400 },
  { name: "Helmet", price: 0 },
  { name: "Shades", price: 110 },
  { name: "Scarf", price: 80 },
  { name: "Navy snapback", price: 130 },
  { name: "Rust beanie", price: 110 },
  { name: "Explorer backpack", price: 180 },
];
/** What comes out of your armor's boots when you fly. They were jet packs once, so the slot is still "jet". */
export const JETS: Wear[] = [
  { name: "Silver", color: "#C4CEE8", price: 0 },
  { name: "Coral", color: "#FF6B4A", price: 120 },
  { name: "Teal", color: "#19C3A6", price: 120 },
  { name: "Gold", color: "#FFB52E", price: 250 },
  { name: "Midnight", color: "#6F7BFF", price: 250 },
];
export const WARDROBE: Record<Slot, { name: string; price: number; color?: string }[]> = { top: TOPS, bottom: BOTTOMS, shoes: SHOES, extra: EXTRAS, jet: JETS };
/** Theirs if it's free, bought, or already on. */
export const owns = (s: { owned: string[]; look: Look }, slot: Slot, i: number) => WARDROBE[slot][i].price === 0 || s.look[slot] === i || s.owned.includes(`${slot}:${i}`);

/** Names are picked from these two lists, so nobody types a real one. */
export const NAME_A = ["Bold", "Bright", "Calm", "Clever", "Cosmic", "Daring", "Electric", "Fearless", "Golden", "Kind", "Lucky", "Mighty", "Quick", "Quiet", "Solar", "Steady"];
export const NAME_B = ["Comet", "Falcon", "Builder", "Pilot", "Panther", "Sparrow", "Coder", "Drummer", "Otter", "Rocket", "Ranger", "Painter", "Orbit", "Sprinter", "Lynx", "Maker"];
export const playerName = (n: readonly [number, number]) => `${NAME_A[n[0]] ?? NAME_A[0]} ${NAME_B[n[1]] ?? NAME_B[0]}`;

/** The only things players can say to each other. Sent by number, never as text. */
export const PHRASES = ["Hey!", "Follow me", "Race me", "Meet at the theater", "Good game", "Nice fit", "One more?", "Be right back", "Gotta go", "Thanks", "Wait for me", "That was close", "Need help", "I'm on it", "Watch out", "Behind you", "Nice fix", "Let's go", "Meet at the arcade", "Save me a seat", "Look up here", "Check out this piece"];
