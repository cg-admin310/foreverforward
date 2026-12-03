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
    blurb: "The first week of IT training starts here: what each part does, and what to check when it breaks.",
    config: { device: "laptop" },
    course: FFP,
  },
  "networking-live": {
    scene: "network-map",
    theme: "ember",
    label: "Map a home network",
    blurb: "Before you build a network, see how one fits together, from the modem to every device.",
    config: { layouts: ["home", "business"], start: "home" },
    course: FFP,
  },
  "father-forward": {
    scene: "message-journey",
    theme: "ember",
    label: "Follow a message across the internet",
    blurb: "Send a text from your kitchen and watch every stop it makes, and who can see what.",
    config: {},
    course: FFP,
  },
  "tech-for-organizations": {
    scene: "network-map",
    theme: "ember",
    label: "Map an office network",
    blurb: "Most of the help organizations need starts with knowing how their own network fits together.",
    config: { layouts: ["business"] },
  },
  "future-tech": {
    scene: "next-word",
    theme: "orbit",
    label: "See how a chatbot picks its next word",
    blurb: "AI chatbots don't look things up the way you'd think. See what they actually do.",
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
    blurb: "Programming is giving exact steps in the right order. Try it and see what happens when you don't.",
    config: {},
    course: TRY,
  },
  "future-tech-lab": {
    scene: "robot",
    theme: "orbit",
    label: "Program a robot",
    blurb: "Write the rules, press run, and watch what your robot does with them.",
    config: {},
    course: TRY,
  },
  "stories-from-my-future": {
    scene: "printer-3d",
    theme: "orbit",
    label: "Watch a 3D print build up",
    blurb: "Every hero in Stories from My Future gets 3D-printed. See how a printer builds one, layer by layer.",
    config: {},
  },
};
