// The Library: every story Sprig can read. Two of them come from the Story Time
// app; the short ones have been here since Story Nook.
// In asks, the right answer goes first. The page shuffles them.

import { READING_TOGETHER } from "./reading-together";
import { STORIES, type Story } from "./games";

/** What a finished story counts as. The old name of the place, so nobody loses a flower. */
export const STORY_GAME = "story-nook";
export type Shelf = "first" | "second" | "sync" | "big" | "k2" | "g35";
export interface Book extends Story {
  shelf: Shelf;
  practice?: string;
  /** What it's about, for the cover and for choosing. */
  about: string;
  cover: string;
  color: string;
  /** One picture for each page. */
  art: string[];
  /** The same story in shorter or longer words. `pages` is the middle one. */
  easy?: string[];
  long?: string[];
}
export const SHELVES: { id: Shelf; name: string; line: string }[] = [
  { id: "sync", name: "Full Sync quick reads", line: "First grade • Read with TJ and Mango. Try it again for a smoother read!" },
  { id: "first", name: "Reading together · Grade 1", line: "Try a short story. Read it again with a friend." },
  { id: "second", name: "Reading together · Grade 2", line: "Try a longer story. Give each person a voice." },
  { id: "big", name: "Sprig's big adventures", line: "Longer stories. Take your time." },
  { id: "k2", name: "Quick stories", line: "Short and easy to follow." },
];

const short = (id: string, more: Omit<Book, keyof Story | "shelf">): Book => {
  const s = STORIES.find((x) => x.id === id)!;
  return { ...s, ...more, shelf: s.band === 1 ? "k2" : "g35" };
};

function quick(id: string, title: string, color: string, about: string, practice: string, pages: string[], asks: Book["asks"]): Book {
  return { id, title, color, about, practice, pages, asks, shelf: "sync", band: 1, pic: "book",
    cover: "read|" + id + "|1", art: (id === "tap" ? [1, 3, 2, 4, 5, 6] : id === "sock" ? [1, 4, 2, 3, 5, 6] : [1, 2, 3, 4, 5, 6]).map(n => "read|" + id + "|" + n) };
}

export const LIBRARY: Book[] = [
  quick("tap", "Tap, Tap, Zip!", "#274ca5", "Can Mango keep the beat?", "Read it again. Tap the beat as you say the words.", [
    "TJ has a drum.",
    "Tap, tap! TJ can tap.",
    "Can Mango tap, too?",
    "Mango dips. Mango spins.",
    "Zip, zip! Up it goes!",
    "TJ grins. Tap, tap, zip!",
  ], [
    { say: "What does TJ tap?", options: ["A drum", "A pot", "A box"], why: "TJ taps the drum." },
    { say: "What sound does Mango add?", options: ["Zip, zip!", "Pop, pop!", "Ding, ding!"], why: "Mango zips up to the beat." },
  ]),
  quick("sock", "One Red Sock", "#a53246", "TJ needs a pair. Can you spot the other sock?", "Read it again. Make your voice go up when TJ asks a question.", [
    "TJ has one red sock.",
    "He needs two. Where is the other one?",
    "Is it in the bin? No.",
    "Is it on the rug? No.",
    "Mango tips to one side. A red toe flops down.",
    "TJ laughs. “That is my sock, not a hat!”",
  ], [
    { say: "What is TJ looking for?", options: ["A red sock", "A red hat", "A red rug"], why: "He has one sock and needs two." },
    { say: "Where is the other sock?", options: ["On Mango", "In the bin", "On the rug"], why: "Mango has it on like a hat!" },
  ]),
  quick("boat", "Go, Little Boat!", "#006b68", "A paper boat needs a little push.", "Read it again. Pause at each dot. Make the splash sound big!", [
    "TJ folds a bit of paper. Now it is a boat.",
    "He sets it in the tub. It sits still.",
    "TJ blows. The boat goes a little way.",
    "“Your turn, Mango!” The fans spin fast.",
    "Whoosh! The boat zips all the way back.",
    "TJ gets a big splash. “Just a puff next time!”",
  ], [
    { say: "What does TJ use to make the boat?", options: ["Paper", "A cup", "A sock"], why: "TJ folds a bit of paper." },
    { say: "Why does TJ get wet?", options: ["The fans blow too hard", "It starts to rain", "He jumps in"], why: "The fans send the boat back fast. Splash!" },
  ]),
  ...READING_TOGETHER,
  {
    id: "cloud-whale", title: "Maya and the Cloud Whale", pic: "whale", band: 1, shelf: "big", color: "#7a3fd0",
    about: "There's a whale in the clouds, and she needs help.",
    cover: "clouds|whale,90,30,220|feather,300,120,56,20",
    pages: [
      "Maya tied on her purple bonnet. It was time for bed.", "Then she heard a big, low hum.", "Maya and Grandma ran out to the garden.", "A whale was in the clouds!",
      "\"Help!\" sang the whale. \"My baby is lost.\"", "\"We can help,\" said Maya.", "They sat on the whale. Up, up, up they went!", "The clouds were soft and pink.",
      "They looked left. They looked right. No baby whale.", "Maya found one red feather.", "Then the wind got loud. The sky got dark.", "A small cry came from the storm.",
      "The baby whale was stuck in a ring of wind.", "She swam and swam. The wind was too strong.", "Maya let the red feather go. It spun around and around. Then it flew out!", "\"Swim with the wind!\" said Maya.",
      "The baby whale went around and around. Then she popped out!", "The storm went by and the stars came out.", "The whales sang all the way home.", "\"Good night, whales,\" said Maya.",
    ],
    easy: [
      "Maya put on her bonnet. Time for bed!", "She heard a big hum.", "Maya and Grandma ran out.", "A big whale was up there!",
      "\"Help! My baby is lost,\" sang the whale.", "\"We can help,\" said Maya.", "They sat on the whale. Up they went!", "The clouds were pink.",
      "They looked and looked. No baby whale.", "Maya got a red feather.", "The wind got loud.", "They heard a small cry.",
      "The baby whale was stuck!", "She swam and swam.", "Maya let the red feather go. It spun out!", "\"Swim with the wind!\" said Maya.",
      "The baby went around and popped out!", "The stars came out.", "The whales sang a song.", "\"Good night, whales,\" said Maya.",
    ],
    long: [
      "Maya tied on her soft purple bonnet, because it was almost time for bed.", "Suddenly, she heard a deep, gentle hum outside her window.", "Maya and Grandma hurried out to the garden to look.", "An enormous whale was floating in the evening clouds!",
      "\"Please help me!\" sang the whale. \"My baby is lost.\"", "\"We can help you find her,\" said Maya.", "They climbed onto the giant whale. Up, up, up they floated!", "The clouds were as soft and pink as cotton candy.",
      "They searched to the left and to the right, but they found no baby whale.", "Then Maya discovered one bright red feather.", "The wind began to roar, and the sky turned dark.", "A tiny cry came from the middle of the storm.",
      "The baby whale was trapped inside a spinning ring of wind.", "She swam as hard as she could, but the wind was too strong.", "Maya let go of the red feather. It spun around in a circle, and then it flew out!", "\"Don't fight the wind. Swim with it!\" called Maya.",
      "The baby whale circled faster and faster, until she popped right out!", "The storm drifted away, and the stars began to glow.", "The happy whales sang together all the way home.", "\"Good night, whales,\" whispered Maya.",
    ],
    art: [
      "sunset|house,60,70,120|tree,250,90,100", "sunset|house,60,70,120|moon,300,20,60", "sunset|flower,60,130,70|flower,130,150,60|tree,280,80,120", "sunset|whale,110,20,190|flower,40,150,60",
      "sunset|whale,60,30,260", "sunset|whale,140,20,200|flower,40,140,70|flower,90,160,56", "clouds|whale,100,60,200,-14", "clouds|whale,60,60,130|bird,280,40,60",
      "clouds|whale,130,50,150|cloud,20,40,80|cloud,300,60,90", "clouds|feather,140,50,130,10", "windy|cloud,140,90,120|feather,300,130,50,40", "windy|storm,140,50,140",
      "windy|whale,160,90,90|storm,20,20,80|storm,300,20,80", "windy|whale,170,70,90,-20|storm,290,30,90", "windy|feather,250,40,90,60|whale,60,100,90", "windy|whale,140,70,110,10",
      "clouds|whale,220,40,110,-24|star,120,60,50", "stars|moon,290,16,80|whale,60,80,130", "stars|whale,40,40,200|whale,240,120,90", "night|house,60,80,110|whale,220,20,130|moon,20,10,56",
    ],
    asks: [
      { say: "What did the whale lose?", options: ["Her baby", "Her hat", "Her song"], why: "\"My baby is lost,\" sang the whale." },
      { say: "How did the baby whale get out?", options: ["She swam with the wind", "Maya pulled her out", "The wind went to sleep"], why: "Around and around she went, and out she popped!" },
      { say: "What came first in the story?", options: ["Maya heard a big hum", "Maya found a feather", "The stars came out"], why: "It was time for bed. Then Maya heard a hum." },
      { say: "How did the whales feel at the end?", options: ["Happy", "Mad", "Lost"], why: "The baby was safe, and the whales sang." },
    ],
  },
  {
    id: "gold-shell", title: "The Shark and the Gold Shell", pic: "shark", band: 1, shelf: "big", color: "#1f6f9e",
    about: "A shark took it. But why does he look so sad?",
    cover: "deep|shark,60,40,240|shell,300,130,70",
    pages: [
      "This story is about you! You are a diver. Splash! Down you go, into the warm blue sea.", "A green turtle swims up to you. She has something in the sand.", "It is a gold shell, with a soft light inside. \"Somebody must miss this,\" says the turtle.", "Three little crabs run right at your toes. You jump over them!",
      "Then it gets dark. It's a big shark! He sees the gold shell, and he is very upset.", "You swim into a rock tunnel. The shark is too big to fit.", "You hide in the blue coral. The shark swims by. He does not look mean. He looks sad.", "One little bubble goes pop! Snap! The shark takes the shell, and away he goes.",
      "\"Wait!\" you say. \"I want to help you!\" You turn on your light and go after him.", "The light hits his tail. There is a rope on it, and it is so tight! That is why he is upset.", "\"I can help,\" you say. Pop! The rope comes off. The shark does a happy flip.", "\"I am Gus,\" says the shark. \"The gold shell is a night light. It is for my little sister, Dot. She is all alone in the dark.\"",
      "\"I am sorry I took it from you,\" says Gus. \"Let's take it to her!\" you say.", "The night light goes in an old chest by her bed. It begins to glow. A little shark peeks out. It's Dot!", "The light fills the whole sea. Dot goes to sleep, right by her big brother.", "You were brave. And you made two new friends.",
    ],
    art: [
      "sea|fish,40,60,60|fish,110,110,46|coral,300,120,100", "sea|turtle,120,80,150|coral,20,130,90", "sea|shell,140,60,130|turtle,290,130,80,f", "sea|crab,40,130,80|crab,160,140,80|crab,280,130,80",
      "deep|shark,60,30,280", "deep|coral,20,90,120|coral,280,90,120|shark,130,40,120", "deep|coral,10,110,120|coral,100,130,100|shark,180,20,190", "deep|shark,50,50,200|shell,20,120,56",
      "deep|sun,30,50,80|shark,220,60,140,f", "deep|shark,60,40,270|star,300,30,50", "sea|shark,100,30,190,-30|star,40,50,50|star,320,130,44", "sea|shark,40,50,190|shell,280,110,80",
      "sea|shark,70,50,170,f|turtle,280,120,80", "glow|chest,130,90,130|shell,160,30,70|shark,300,120,70", "glow|shark,40,50,210|shark,250,140,80", "glow|star,60,50,60|shark,130,50,140|turtle,290,120,90|star,330,40,50",
    ],
    asks: [
      { say: "What did you find in the sand?", options: ["A gold shell", "A red hat", "A big key"], why: "It was a gold shell, with a soft light inside." },
      { say: "Why was the shark so upset?", options: ["A rope hurt his tail", "He wanted to eat", "He was cold"], why: "The rope on his tail was so tight." },
      { say: "Who was the gold shell for?", options: ["Dot, his little sister", "The turtle", "The three crabs"], why: "It's a night light for Dot." },
      { say: "What came first in the story?", options: ["The turtle showed you the shell", "The rope came off", "Dot went to sleep"], why: "First, you met the turtle, and she had the shell." },
    ],
  },
  short("hat", { about: "Whoosh! There goes the hat.", color: "#d9503f", cover: "day|tree,220,70,140|hat,90,60,110,-14", art: ["day|hat,130,70,140", "day|hat,240,30,90,30|cloud,30,30,100", "day|tree,130,50,170|hat,170,40,70,-10", "day|bird,60,80,90|tree,220,50,160|hat,265,40,60", "day|bird,150,20,90|hat,150,110,100", "day|bird,60,90,90|cookie,200,110,70|hat,290,90,90"] }),
  short("seed", { about: "What is it doing down there?", color: "#5e9e4a", cover: "room|sprout,140,50,150|sun,40,40,70", art: ["room|seed,150,60,130", "room|water,60,60,80|seed,190,90,90", "room|moon,50,46,56|seed,200,110,80", "room|sun,50,46,56|seed,200,110,80", "room|sun,46,40,64|water,270,60,80|seed,170,110,80", "room|sun,46,40,64|sprout,180,50,150"] }),
  short("bus", { about: "One seat. Two tired people.", color: "#f2b93b", cover: "street|bus,80,40,220", art: ["street|bus,70,30,230", "street|bus,150,50,190|hat,40,120,70", "street|bus,40,20,300", "street|bus,40,20,300|star,300,20,50", "street|bus,60,40,220|sun,320,10,60", "sunset|house,280,80,100|bus,40,80,160"] }),
  short("bridge", { about: "The first one broke. Good.", color: "#8a5a3b", cover: "day|bridge,80,60,230", art: ["day|water,40,100,80|water,150,120,80|water,270,100,80|house,300,40,70", "room|bridge,130,50,190|bus,190,30,50", "room|bridge,60,90,110,-14|bridge,220,100,110,18", "room|bridge,90,40,230|bus,110,40,44|bus,170,40,44|bus,230,40,44", "room|bridge,40,90,110,-10|bridge,190,60,180", "day|bridge,70,60,260|flower,20,150,60|tree,320,70,90"] }),
  short("night", { about: "Why are the flowers shut?", color: "#24315e", cover: "night|flower,60,90,110|moth,190,40,90|moon,310,14,70", art: ["day|flower,60,100,100|flower,170,120,90|flower,270,100,100", "day|sun,300,20,80|flower,120,90,120", "night|moon,300,14,80|flower,50,100,110|flower,160,120,90|flower,250,110,100", "night|moth,60,40,80|moth,190,70,70,14|moth,300,30,64,-12|flower,120,140,90", "night|moth,150,30,110|flower,60,120,100|flower,240,120,100", "night|moon,40,16,80|moth,240,60,80|flower,150,120,100"] }),
  short("record", { about: "The race was over. Dre was still walking.", color: "#2f9e8a", cover: "street|turtle,110,80,150|star,300,30,60", art: ["street|star,160,40,110", "street|turtle,140,100,120", "street|turtle,40,110,100|sun,300,20,70", "street|key,50,70,100|mitten,220,70,100", "street|star,150,40,120|book,280,110,80", "street|key,40,120,70|mitten,130,130,70|turtle,230,100,110|star,340,20,44"] }),
];
export const book = (id: string) => LIBRARY.find((b) => b.id === id);
