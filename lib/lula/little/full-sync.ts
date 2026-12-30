// Full Sync inside LULA Littles: the crew, and whatever has dropped so far.
// Only list what's open. Nothing here says what comes next, on purpose.

/** Keep It Cool. A whole game in its own folder, shown in a frame. */
export const COOL = { id: "keep-it-cool", name: "Keep It Cool", src: "/games/keep-it-cool/index.html", href: "/lula/little/full-sync/keep-it-cool", points: 20, skill: "How air keeps computers cool" } as const;
/** The way out of the game looks the same wherever it opens. */
export const COOL_BACK = "flex min-h-11 shrink-0 items-center rounded-full bg-[#fffdf5] px-5 font-bold text-[#101d38]";

export interface Drop {
  name: string;
  line: string;
  href: string;
  go: string;
  art: string;
}
/** Newest first. Add one here when it's ready to play, and it shows up on the page. */
export const DROPS: Drop[] = [
  { name: COOL.name, line: "Uh-oh! Little machines called Seekers are blocking the fans. The computers are getting hot. Fly your SOLO and tag them all!", href: COOL.href, go: "Play", art: "keep-it-cool" },
];

export type CrewId = "zai" | "nari" | "omarian" | "kairon";
/** Each kid in the crew, what they're into, and the grown-up job it turns into. */
export const CREW: { id: CrewId; name: string; does: string; says: string; job: string; tall: number }[] = [
  { id: "zai", name: "Zai", does: "Keeps the whole city connected.", says: "I'm Zai. When the signal drops, I'm the one who runs toward it.", job: "network engineers", tall: 0.945 },
  { id: "nari", name: "Nari", does: "Spots a trick before anybody else.", says: "I'm Nari. If something looks fake, I'll find out.", job: "security analysts", tall: 0.94 },
  { id: "kairon", name: "Kairon", does: "Flies the highest and knows the cloud.", says: "Kairon here. Look up. No, higher.", job: "cloud engineers", tall: 1 },
  { id: "omarian", name: "Omarian", does: "Builds robots, then builds them better.", says: "Omarian. I built it. Then I broke it. Then I built it better.", job: "robotics engineers", tall: 0.99 },
];

/** The ten computer parts hiding on the page, in the order they snap together. */
export const PC_PARTS = [
  { id: "case", name: "the case", does: "It holds everything and keeps it safe." },
  { id: "board", name: "the motherboard", does: "Every part plugs into it so they can talk." },
  { id: "cpu", name: "the processor", does: "It's the part that does the thinking." },
  { id: "ram", name: "the memory", does: "It holds what you're doing right now." },
  { id: "cooler", name: "the cooler", does: "It keeps the processor from getting too hot." },
  { id: "ssd", name: "the storage", does: "It keeps your stuff, even when the power's off." },
  { id: "gpu", name: "the graphics card", does: "It draws everything you see." },
  { id: "psu", name: "the power supply", does: "It feeds electricity to all the other parts." },
  { id: "screen", name: "the screen", does: "It shows you what the computer is doing." },
  { id: "keys", name: "the keyboard and mouse", does: "They're how you tell the computer what to do." },
] as const;
