// The Makers. Each one's invention works: components/lula/makers has the machine.
// Real people and dated facts, each one checkable; no made-up
// quotes and no made-up faces. A picture shows the thing, not the person.

import type { BucketId } from "./buckets";

export type MakerId = "lawson" | "west" | "johnson" | "brown" | "dean" | "thomas" | "morgan";
export interface Exhibit {
  id: MakerId;
  name: string;
  title: string;
  image?: string;
  /** Shown big when there's no picture. */
  year: string;
  color: string;
  story: string;
  think: string;
  bucket: BucketId;
  /** What you learn by running it. */
  skill: string;
  /** What to do with the machine. */
  goal: string;
  /** Said when it works. */
  won: string;
  /** What we changed to make it fit on a screen. */
  honest: string;
  source: { name: string; href: string };
}
export const EXHIBITS: Exhibit[] = [
  { id: "lawson", name: "Jerry Lawson", title: "Swap the game, keep the console", year: "1976", color: "#FF6B4A", story: "Jerry Lawson was an engineer who led the team behind the Fairchild Channel F, the first home console with games on cartridges you could change. Before that, a console mostly played what was built into it.", think: "What do you own that got better because you can swap a part?",
    bucket: "science", skill: "How a machine swaps its programs", goal: "Swap the cartridge and the game changes. Score 5 on both cartridges.", won: "Same machine, brand new game. In 1976 that was a big deal at home. His console even had a Hold button to freeze the action.", honest: "We made up these cartridge games. The real ones came on yellow cartridges, too, and tennis really was built in.", source: { name: "Fairchild Channel F, Wikipedia", href: "https://en.wikipedia.org/wiki/Fairchild_Channel_F" } },
  { id: "west", name: "Dr. Gladys West", title: "The math under the map", image: "/images/block/v1/item-satellite.webp", year: "GPS", color: "#8EC5FF", story: "Gladys West was a mathematician at a Navy base in Virginia. She programmed computers to work out the exact shape of the Earth from satellite data. GPS needs a model like that to know where you are.", think: "The Earth isn't a perfect ball. Why would that matter to a map?",
    bucket: "math", skill: "Finding a spot with circles, and the shape of the Earth", goal: "Turn on three satellites. Then fix the shape of the Earth until all three circles meet.", won: "Found it. From its center, the Earth reaches about 21 kilometers farther to the equator than to the poles. West's job was to get the shape right, bumps and dips included.", honest: "The real math has far more numbers than one slider, and we stretched the misses so you can see them.", source: { name: "Gladys West, Wikipedia", href: "https://en.wikipedia.org/wiki/Gladys_West" } },
  { id: "johnson", name: "Katherine Johnson", title: "Check the computer", year: "1962", color: "#FFC93C", story: "Before John Glenn orbited the Earth in 1962, he asked for Katherine Johnson to check the computer's numbers by hand. She had already worked out the path for the first American in space, in 1961.", think: "When would you want a person to double-check a computer?",
    bucket: "math", skill: "Rates, degrees and checking an answer", goal: "The computer picked a time to fire the rockets. Check its math, then bring the capsule down by the ship.", won: "Right by the ship. In real life she worked through the computer's equations by hand. Glenn wanted her to say the numbers were good before he'd go.", honest: "We put the mistake in and rounded the numbers. The real trip had a lot more to work out.", source: { name: "Katherine Johnson, NASA", href: "https://www.nasa.gov/centers-and-facilities/langley/katherine-johnson-biography/" } },
  { id: "brown", name: "Marie Van Brittan Brown", title: "Who's at the door?", image: "/images/block/v1/item-camera.webp", year: "1969", color: "#FF8FC0", story: "Marie Van Brittan Brown was a nurse in Queens, New York. She and her husband Albert designed a home security system with a camera, a monitor and a two-way microphone. They got the patent in 1969.", think: "She built it because she didn't feel safe at home. What problem near you needs somebody to fix it?",
    bucket: "science", skill: "How cameras, sound and a remote lock work together", goal: "It's 1966. It's night, and you're home alone. Move the camera to see who's there, talk to them, then decide.", won: "Nobody got in who shouldn't. She and her husband Albert put all of it in one patent: the camera that moves, the screen, the two-way talking, the lock and the alarm.", honest: "We made up the visitors. At your house, get a grown-up before you open the door.", source: { name: "Home security system, US patent 3,482,037", href: "https://patents.google.com/patent/US3482037A/en" } },
  { id: "dean", name: "Mark Dean", title: "Plug it in, and it works", image: "/images/block/v1/item-server-rack.webp", year: "PC", color: "#19C3A6", story: "Mark Dean is a computer engineer who worked on the first IBM PC. He helped invent the system that let you plug in things like printers and disk drives, and later led a team that built a one-gigahertz chip.", think: "What would a computer be like if nothing could plug into it?",
    bucket: "science", skill: "How the parts of a computer share one path", goal: "Plug in all three cards. Then get them to stop talking over each other.", won: "Everything works together. That shared path is called a bus. Dean built it with Dennis Moeller, and he has his name on three of the nine original IBM PC patents.", honest: "A real bus takes turns millions of times a second. We slowed it way down.", source: { name: "Mark Dean, Wikipedia", href: "https://en.wikipedia.org/wiki/Mark_Dean_(computer_scientist)" } },
  { id: "thomas", name: "Valerie Thomas", title: "Pictures you could reach for", image: "/images/block/v1/item-satellite-dish.webp", year: "1980", color: "#6F9BFF", story: "At NASA, Valerie Thomas worked on the picture data from Landsat, the first satellites built to photograph the Earth's land. In 1980 she patented the illusion transmitter, which uses curved mirrors to make an image look like it's floating in front of you.", think: "What would you use a floating picture for?",
    bucket: "science", skill: "How a curved mirror makes a picture", goal: "Slide the rocket until its picture floats right above the hand.", won: "There's nothing there but light. She used two curved mirrors with a camera and a projector between them, so the picture could show up somewhere else.", honest: "This is one mirror, seen from the side. The mirror math is real.", source: { name: "Illusion transmitter, US patent 4,229,761", href: "https://patents.google.com/patent/US4229761A/en" } },
  { id: "morgan", name: "Garrett Morgan", title: "The signal between stop and go", image: "/images/block/v1/sprite-car.webp", year: "1923", color: "#FFC93C", story: "Garrett Morgan patented a traffic signal in 1923 with a third position. It stopped everyone for a moment before traffic changed direction, a job the yellow light does today.", think: "Where else would a pause make things safer?",
    bucket: "science", skill: "Timing, and why a pause keeps people safe", goal: "Rush hour. Get 12 cars through from each road in 30 seconds, with no crash.", won: "Everybody made it. The stop in the middle feels slow, and it's what keeps the whole thing moving.", honest: "His signal had arms that moved, not lights. The cars and the clock are ours.", source: { name: "Traffic signal, US patent 1,475,024", href: "https://patents.google.com/patent/US1475024A/en" } },
];

export const maker = (id: string) => EXHIBITS.find((e) => e.id === id);
export const makerHref = (e: Exhibit) => `/lula/makers/${e.id}`;
/** The name it has in a save. */
export const makerKey = (id: string) => `mk:${id}`;
export const MAKER_POINTS = 40;

/** Things from before: what people carried and plugged in back in the 2020s. Every fact here is a real one. */
export interface Old {
  id: string;
  name: string;
  title: string;
  story: string;
  think: string;
}
export const BEFORE: Old[] = [
  { id: "phone", name: "Phone, 2026", title: "A computer in your pocket", story: "Almost everybody carried one of these. It was a phone, a camera, a map and a game machine in one flat box. It had far more computing power than the computer that guided the first people to the moon.", think: "If one thing did all that, what would you want the next one to do?" },
  { id: "controller", name: "Game controller, 2026", title: "Two sticks and a lot of switches", story: "Each button is a switch. Press it and it closes a circuit, and the game gets the message before you can blink. The sticks measure how far you push, so a little push means walk and a big push means run.", think: "Which would be harder to build: a button or a stick? Why?" },
  { id: "laptop", name: "Laptop, 2026", title: "It folded in half", story: "People typed on it with their fingers, one letter at a time. The layout of the letters came from typewriters in the 1870s, and people kept using it because they already knew it.", think: "What do you do a certain way only because everybody already does?" },
  { id: "router", name: "Wi-Fi router, 2026", title: "Internet with no wire", story: "A cable brought the internet to the house. This box turned it into radio waves, so every phone and laptop in the house could share it. Thick walls made the signal weaker, so where you put it mattered.", think: "Where would you put one at your place so it reaches every room?" },
  { id: "server", name: "Server, 2026", title: "Where the internet lived", story: "When you watched a video, a machine like this one sent it to you. Thousands of them stood in rows in buildings called data centers, and people worked day and night to keep them cool and running.", think: "Computers get hot when they work. How would you cool a whole room of them?" },
];
/** What the planet in the middle is doing, a step at a time. */
export const GROW = ["A new planet. Cold, dry and red.", "Warm it up. Ice melts into water.", "Plant it. Green things make air.", "Now people can move in."];
