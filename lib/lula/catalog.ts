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
  /** Just for fun: runs on charge, and pays no points. */
  fun?: boolean;
  /** Friends can play it at the same time, on the same layout. */
  together?: boolean;
}

export const GAMES: GameInfo[] = [
  { id: "grid-race", name: "Grid Race", bucket: "math", line: "Steer through the right answer. Hit it and you boost.", skill: "Fractions, percents, integers and one-step equations", minutes: "1 min", together: true },
  { id: "loop-lab", name: "Loop Lab", bucket: "math", line: "Build a beat that adds up to exactly one bar.", skill: "Adding and comparing fractions", minutes: "5 min" },
  { id: "signal-split", name: "Signal Split", bucket: "words", line: "Catch every noun, verb or adjective before the signal drops.", skill: "Parts of speech in real sentences", minutes: "3 min" },
  { id: "on-beat", name: "On Beat", bucket: "words", line: "Read the verse, tap the beat, then break down what it means.", skill: "Reading fluency and comprehension", minutes: "4 min" },
  { id: "launch-window", name: "Launch Window", bucket: "science", line: "Land a supply pod on worlds where gravity is different.", skill: "Gravity, angle and force", minutes: "5 min" },
  { id: "say-it-straight", name: "Say It Straight", bucket: "talk", line: "The group chat is heating up. What do you send?", skill: "Assertive messages, listening and repair", minutes: "5 min" },
  { id: "reset", name: "Reset", bucket: "mind", line: "Two minutes to slow down and name what's going on.", skill: "Breathing and naming feelings", minutes: "2 min" },
  { id: "hover-dash", name: "Hover Dash", bucket: "mind", line: "Jump, duck and don't stop. It only gets faster.", skill: "Just for fun", minutes: "As long as you last", fun: true, together: true },
  { id: "stack-up", name: "Stack Up", bucket: "math", line: "Drop each floor right on top. Miss, and the tower gets thinner.", skill: "Just for fun", minutes: "2 min", fun: true, together: true },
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

/** Real-life projects. Nothing to buy, and nothing that needs a camera or an account. */
export const PROJECTS: Project[] = [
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

/** Outfits and looks in the mall. Some open up as you level. */
export interface Look {
  skin: number;
  hair: number;
  top: number;
  bottom: number;
  shoes: number;
  extra: number;
}
export const START_LOOK: Look = { skin: 3, hair: 0, top: 0, bottom: 0, shoes: 0, extra: 0 };

export const SKIN = ["#F0C9A4", "#D9A06B", "#B97A48", "#94582F", "#6E3F22", "#4A2A18"];
export const HAIR = ["Short fade", "Afro", "Two puffs", "Locs", "Long braids", "High top", "Hijab", "Straight"] as const;
export const TOPS = [
  { name: "Gold tee", color: "#F2A93B", level: 1 },
  { name: "Coral hoodie", color: "#FF6B4A", level: 1 },
  { name: "Teal jersey", color: "#19C3A6", level: 1 },
  { name: "Navy jacket", color: "#24407F", level: 2 },
  { name: "Flight suit", color: "#F3F5FA", level: 3 },
  { name: "Pink bomber", color: "#FF8FC0", level: 4 },
  { name: "Field jacket", color: "#5E8C4A", level: 5 },
  { name: "Violet suit", color: "#9474D8", level: 7 },
];
export const BOTTOMS = [
  { name: "Dark jeans", color: "#263A6B", level: 1 },
  { name: "Tan cargos", color: "#C2A06B", level: 1 },
  { name: "Black joggers", color: "#20242F", level: 1 },
  { name: "Lab whites", color: "#E7ECF7", level: 3 },
];
export const SHOES = [
  { name: "White", color: "#FFFFFF", level: 1 },
  { name: "Red", color: "#E2432F", level: 1 },
  { name: "Volt", color: "#C9F23C", level: 2 },
  { name: "Gold", color: "#F2A93B", level: 4 },
];
export const EXTRAS = [
  { name: "Nothing extra", level: 1 },
  { name: "Glasses", level: 1 },
  { name: "Headphones", level: 2 },
  { name: "Backpack", level: 2 },
  { name: "Jetpack", level: 5 },
  { name: "Helmet", level: 1 },
];

/** Names are picked from these two lists, so nobody types a real one. */
export const NAME_A = ["Bold", "Bright", "Calm", "Clever", "Cosmic", "Daring", "Electric", "Fearless", "Golden", "Kind", "Lucky", "Mighty", "Quick", "Quiet", "Solar", "Steady"];
export const NAME_B = ["Comet", "Falcon", "Builder", "Pilot", "Panther", "Sparrow", "Coder", "Drummer", "Otter", "Rocket", "Ranger", "Painter", "Orbit", "Sprinter", "Lynx", "Maker"];
export const playerName = (n: readonly [number, number]) => `${NAME_A[n[0]] ?? NAME_A[0]} ${NAME_B[n[1]] ?? NAME_B[0]}`;

/** The only things players can say to each other. Sent by number, never as text. */
export const PHRASES = ["Hey!", "Follow me", "Race me", "Meet at the theater", "Good game", "Nice fit", "One more?", "Be right back", "Gotta go", "Thanks", "Wait for me", "That was close", "Need help", "I'm on it", "Watch out", "Behind you", "Nice fix", "Let's go"];
