// Your drone pal: how it looks, and which parts open as you finish jobs.

export interface DroneLook {
  body: number;
  color: number;
  glow: number;
  prop: number;
  topper: number;
  name: number;
}
export const START_DRONE: DroneLook = { body: 0, color: 0, glow: 0, prop: 0, topper: 0, name: 0 };

/** `needs` is how many different jobs you've finished. */
export const DRONE_BODIES = [{ name: "Orb", needs: 0 }, { name: "Box", needs: 0 }, { name: "Ray", needs: 1 }, { name: "Beetle", needs: 3 }, { name: "Star", needs: 6 }];
export const DRONE_COLORS = [
  { name: "White", color: "#F3F6FF", needs: 0 },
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
export const DRONE_PROPS = [{ name: "Four rotors", needs: 0 }, { name: "Two fans", needs: 1 }, { name: "Hover ring", needs: 4 }, { name: "Wings", needs: 8 }];
export const DRONE_TOPPERS = [{ name: "Nothing", needs: 0 }, { name: "Antenna", needs: 0 }, { name: "Bow", needs: 0 }, { name: "Cap", needs: 1 }, { name: "Crown", needs: 10 }];
/** Picked from a list, like player names. Nobody types one. */
export const DRONE_NAMES = ["Pixel", "Biscuit", "Zuri", "Echo", "Domino", "Kofi", "Peanut", "Nova", "Tank", "Juno", "Static", "Mango", "Ziggy", "Onyx", "Socks", "Beacon"];
export const droneName = (d: DroneLook) => DRONE_NAMES[d.name] ?? DRONE_NAMES[0];
