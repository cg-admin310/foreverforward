// One hands-on lab from the courses for each program page, so a visitor can
// learn something in a minute before they're asked for anything. Scenes come
// from the Learning Network's library (components/network/scenes); the
// timed challenge is off. `course` links to the free course the lab is from.

import type { StageTheme } from "@/lib/network/types";

export interface ProgramLab {
  scene: string;
  theme: StageTheme;
  /** What you do, in a few words. */
  label: string;
  /** One sentence: why this lab is on this page. */
  blurb: string;
  config: Record<string, unknown>;
  course?: { slug: string; name: string };
}

const FFP = { slug: "father-forward-project", name: "The Father Forward Project" };
const TRY = { slug: "tech-ready-youth", name: "Tech Ready Youth" };

export const LABS: Record<string, ProgramLab> = {
  "career-forward": {
    scene: "data-center",
    theme: "ember",
    label: "Run a data center for a shift",
    blurb: "Data centers are where a lot of IT careers start. Take a shift on the floor and keep everything running.",
    config: {},
    course: FFP,
  },
  "it-foundations": {
    scene: "exploded-computer",
    theme: "ember",
    label: "Take apart a laptop",
    blurb: "The first week of IT training starts here. Pull a laptop apart, find the part that thinks, the part that remembers and the part that keeps your files, and learn what to check when it slows down.",
    config: { device: "laptop" },
    course: FFP,
  },
  "networking-live": {
    scene: "network-map",
    theme: "ember",
    label: "Find what's down on a network",
    blurb: "Cut a cable and see what goes dark, then trace a dead device back to the break. It's how a network tech thinks through every outage, at home or at work.",
    config: { layouts: ["home", "business"], start: "home" },
    course: FFP,
  },
  "father-forward": {
    scene: "message-journey",
    theme: "ember",
    label: "Follow a request across the internet",
    blurb: "Send a request from your phone and watch every stop it makes. Then try it on café Wi-Fi, and find out who can see where you're going and how to hide it.",
    config: {},
    course: FFP,
  },
  "tech-for-organizations": {
    scene: "network-map",
    theme: "ember",
    label: "Map an office network",
    blurb: "Most of the help organizations need starts with knowing how their own network fits together: from the network closet to every desk, and which cable takes which part of the building down.",
    config: { layouts: ["business"] },
  },
  "future-tech": {
    scene: "next-word",
    theme: "orbit",
    label: "See how a chatbot picks its next word",
    blurb: "AI chatbots don't look things up the way you'd think. Build an answer one word at a time, the way they do, then catch one sounding sure and being wrong.",
    config: {},
    course: TRY,
  },
  "future-tech-sessions": {
    scene: "orbit",
    theme: "orbit",
    label: "Connect customers from space",
    blurb: "The internet runs through satellites now. Connect a farm, a ship and a TV channel, and pick the right orbit for each.",
    config: {},
    course: TRY,
  },
  "tech-ready-youth": {
    scene: "code-steps",
    theme: "orbit",
    label: "Put the code in order",
    blurb: "Programming is giving exact steps in the right order. Line them up, run them, watch where it goes wrong, and fix the bug.",
    config: {},
    course: TRY,
  },
  "future-tech-lab": {
    scene: "robot",
    theme: "orbit",
    label: "Program a robot",
    blurb: "Write the rules, press run, and watch what your robot does with them. Get it to stop before the wall, follow a line and find the light.",
    config: {},
    course: TRY,
  },
  "stories-from-my-future": {
    scene: "printer-3d",
    theme: "orbit",
    label: "Print it layer by layer",
    blurb: "Every hero in Stories from My Future gets 3D-printed. Slice a design into layers, watch it build on the printer, and find out why an arch sags and how to stop it.",
    config: {},
  },
};
