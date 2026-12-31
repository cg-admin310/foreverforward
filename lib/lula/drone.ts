// Your SOLO: which of the four it is, its colors, and which colors open as you
// finish jobs. Saves call it "drone", from before the SOLOs moved in.

export interface DroneLook {
  body: number;
  color: number;
  glow: number;
  name: number;
}
export const START_DRONE: DroneLook = { body: 0, color: 0, glow: 0, name: 0 };

/** `needs` is how many different jobs you've finished. */
export const DRONE_BODIES = [
  { id: "pip", name: "Pip", color: "#F3B630", needs: 0 },
  { id: "echo", name: "Echo", color: "#E7652C", needs: 0 },
  { id: "skim", name: "Skim", color: "#309BCE", needs: 0 },
  { id: "sprig", name: "Sprig", color: "#59AD4B", needs: 0 },
] as const;
/** The first one means the color it came in. */
export const DRONE_COLORS = [
  { name: "Its own", color: "#F3F6FF", needs: 0 },
  { name: "Gold", color: "#FFC93C", needs: 0 },
  { name: "Coral", color: "#FF6B4A", needs: 0 },
  { name: "Teal", color: "#19C3A6", needs: 0 },
  { name: "Midnight", color: "#24345F", needs: 1 },
  { name: "Pink", color: "#FF8FC0", needs: 2 },
  { name: "Violet", color: "#9474D8", needs: 4 },
  { name: "Volt", color: "#C9F23C", needs: 7 },
];
export const DRONE_GLOWS = [
  { name: "Ice", color: "#8FF5E2", needs: 0 },
  { name: "Sun", color: "#FFE08A", needs: 0 },
  { name: "Rose", color: "#FF9ECF", needs: 1 },
  { name: "Lime", color: "#D6FF5C", needs: 3 },
  { name: "Ember", color: "#FF7A4A", needs: 5 },
];
/** Picked from a list, like player names. Nobody types one. */
export const DRONE_NAMES = ["Pixel", "Biscuit", "Kiwi", "Echo", "Domino", "Kofi", "Peanut", "Nova", "Tank", "Juno", "Sparky", "Mango", "Ziggy", "Onyx", "Socks", "Beacon"];
export const droneName = (d: DroneLook) => DRONE_NAMES[d.name] ?? DRONE_NAMES[0];
export const droneColor = (d: DroneLook) => (d.color ? DRONE_COLORS[d.color] : DRONE_BODIES[d.body]).color;
