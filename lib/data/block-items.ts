// Things you can find on the block under two of the places:
// - Explore: tech to see and try (robots, the self-driving bus, scooters,
//   drones, satellites).
// - Tech help: equipment we set up and look after for organizations.
// `at` is where the item is on the painting (fractions of its width and
// height); for the small drawings it sits just above them so the marker
// doesn't cover them. `sprite` adds a drawing to the street for items the painting
// doesn't already have. `thumb` is the picture on its card.

export type BlockItemTab = "explore" | "help";

export interface BlockItem {
  id: string;
  tab: BlockItemTab;
  name: string;
  line: string;
  thumb: string;
  at: { x: number; y: number };
  /** A drawing added to the street: left edge, ground line, width (fractions of the painting). */
  sprite?: { x: number; bottom: number; w: number };
}

const s = (id: string) => `/images/block/v1/${id}.webp`;

export const BLOCK_ITEMS: BlockItem[] = [
  // Explore
  {
    id: "bus",
    tab: "explore",
    name: "Self-driving bus",
    line: "An electric bus that sees the road with cameras and radar, and a computer that decides when to stop and go. We explain how it works in plain words.",
    thumb: s("sprite-bus"),
    at: { x: 0.3, y: 0.86 },
  },
  {
    id: "robots",
    tab: "explore",
    name: "Robots",
    line: "Small wheeled robots that deliver, map and carry. In Future Tech Lab, teens 16 and up build and code their own.",
    thumb: s("sprite-robot"),
    at: { x: 0.461, y: 0.79 },
    sprite: { x: 0.456, bottom: 0.848, w: 0.01 },
  },
  {
    id: "scooter",
    tab: "explore",
    name: "Electric scooter",
    line: "A battery, a motor inside the wheel and a small controller that keeps them in check. See what makes it go.",
    thumb: s("item-scooter"),
    at: { x: 0.415, y: 0.79 },
    sprite: { x: 0.408, bottom: 0.852, w: 0.014 },
  },
  {
    id: "drone",
    tab: "explore",
    name: "Drones",
    line: "Flying cameras and delivery drones, how they stay steady in the air, and the rules for flying one safely.",
    thumb: s("sprite-drone"),
    at: { x: 0.48, y: 0.21 },
  },
  {
    id: "satellite",
    tab: "explore",
    name: "Satellites",
    line: "Hundreds of miles up and passing overhead every day, carrying internet, weather and GPS. The dish on the data center talks to them.",
    thumb: s("item-satellite"),
    at: { x: 0.7, y: 0.25 },
  },

  // Tech help
  {
    id: "wifi",
    tab: "help",
    name: "Wi-Fi access points",
    line: "The small discs on walls and ceilings that put a building on Wi-Fi. We help plan where they go, set them up and keep the network secure.",
    thumb: s("item-access-point"),
    at: { x: 0.781, y: 0.515 },
    sprite: { x: 0.775, bottom: 0.566, w: 0.012 },
  },
  {
    id: "camera",
    tab: "help",
    name: "Security cameras",
    line: "Cameras on doors and parking lots that record to a box you control. We help install, connect and keep them updated.",
    thumb: s("item-camera"),
    at: { x: 0.698, y: 0.54 },
    sprite: { x: 0.69, bottom: 0.582, w: 0.014 },
  },
  {
    id: "rack",
    tab: "help",
    name: "Network rack",
    line: "The cabinet where a building's internet, switches and servers live. We wire it neatly and label it, so anyone can find a problem.",
    thumb: s("item-server-rack"),
    at: { x: 0.5, y: 0.63 },
  },
  {
    id: "dish",
    tab: "help",
    name: "Satellite internet",
    line: "A small dish that brings internet where cables don't reach, or keeps you online when they go down. We help set it up and connect it.",
    thumb: s("item-satellite-dish"),
    at: { x: 0.586, y: 0.5 },
  },
  {
    id: "solar",
    tab: "help",
    name: "Solar panels",
    line: "Panels that make power from sunlight. We help connect their monitoring, so you see what they make and know when one needs service.",
    thumb: s("item-solar-panel"),
    at: { x: 0.12, y: 0.5 },
  },
  {
    id: "ev",
    tab: "help",
    name: "EV chargers",
    line: "Charging posts for electric cars and vans, online so they can be scheduled and tracked. We help get them connected and keep them working.",
    thumb: s("item-ev-charger"),
    at: { x: 0.661, y: 0.755 },
    sprite: { x: 0.658, bottom: 0.848, w: 0.0055 },
  },
];

/** Quick facts for the places without items. */
export const BLOCK_FACTS: Record<"learn" | "train" | "gather", { k: string; v: string }[]> = {
  learn: [
    { k: "Cost", v: "Free" },
    { k: "Ages", v: "13 and up" },
    { k: "Where", v: "A class near you, with an instructor" },
  ],
  train: [
    { k: "Length", v: "6 class sessions" },
    { k: "Plus", v: "Field trips and employer visits" },
    { k: "Cost", v: "Free when a cohort opens" },
  ],
  gather: [
    { k: "Cost", v: "Free" },
    { k: "What", v: "Dinner and a movie, outings, family days" },
    { k: "Who", v: "Families, grown folks and the whole block" },
  ],
};
