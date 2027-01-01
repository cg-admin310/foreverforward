"use client";

// The SOLO a younger kid picked to go around with. It reads things out loud and
// waits on every page. In the same order as DRONE_BODIES.

import { restyle, useLula } from "../progress";

export type SoloId = "pip" | "echo" | "skim" | "sprig";
export const SOLOS: { id: SoloId; name: string; is: string; hello: string; color: string }[] = [
  { id: "pip", name: "Pip", is: "Hears trouble first", hello: "Hi! I'm Pip. These ears hear everything. Where are we going first?", color: "#FFE49A" },
  { id: "echo", name: "Echo", is: "Copies what you need", hello: "Hey, I'm Echo. If you need two of something, ask me. Where are we going first?", color: "#FFC3A6" },
  { id: "skim", name: "Skim", is: "Reaches high places", hello: "I'm Skim. If it's up high, I can reach it. Where are we going first?", color: "#B5E2FF" },
  { id: "sprig", name: "Sprig", is: "Finds hidden things", hello: "Hello, I'm Sprig. I look under everything. Where are we going first?", color: "#BFF0A8" },
];
/** The same SOLO they picked with their player, so it's on their account and every page agrees. */
export const pickSolo = (id: SoloId) => restyle((s) => ({ drone: { ...s.drone, body: SOLOS.findIndex((x) => x.id === id) } }));
export const useSolo = () => SOLOS[useLula().drone.body] ?? SOLOS[0];
