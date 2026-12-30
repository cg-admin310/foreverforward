// Light the Block: a rule in plain words, and a circuit that has to follow it.

export type Gate = "AND" | "OR" | "ONE" | "NOT" | "WIRE";
export const GATES: Record<Gate, { name: string; says: string }> = {
  AND: { name: "AND", says: "On when both are on." },
  OR: { name: "OR", says: "On when at least one is on." },
  ONE: { name: "ONLY ONE", says: "On when one is on, but not both." },
  NOT: { name: "NOT", says: "Flips it. On becomes off." },
  WIRE: { name: "WIRE", says: "Passes it along." },
};
export const TWO: Gate[] = ["AND", "OR", "ONE"];
export const ONE_IN: Gate[] = ["WIRE", "NOT"];

export interface Circuit {
  name: string;
  rule: string;
  inputs: string[];
  /** Each gate takes switches ("0", "1", "2") or earlier gates ("g0"). The last one runs the light. */
  gates: { in: string[]; x: number; y: number }[];
  /** What's being switched on. */
  out: string;
  want: (s: boolean[]) => boolean;
  hint: string;
}
export const CIRCUITS: Circuit[] = [
  { name: "The front door", rule: "The door opens only when the badge is good and somebody pushes the button.", inputs: ["Good badge", "Button pushed"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }], out: "Door", want: ([a, b]) => a && b, hint: "Does it need both, or is one enough?" },
  { name: "The porch bell", rule: "The bell rings if somebody presses the front button or the back button.", inputs: ["Front button", "Back button"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }], out: "Bell", want: ([a, b]) => a || b, hint: "One button is plenty." },
  { name: "The street light", rule: "The street light comes on when the sun is not up.", inputs: ["Sun is up"], gates: [{ in: ["0"], x: 1, y: 0 }], out: "Street light", want: ([a]) => !a, hint: "The light does the opposite of the sun." },
  { name: "The hallway", rule: "There's a switch at each end of the hall. Flip either one and the light changes.", inputs: ["Switch by the stairs", "Switch by the door"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }], out: "Hall light", want: ([a, b]) => a !== b, hint: "If both switches are up, the light is off again." },
  { name: "The porch light", rule: "The porch light comes on when the sun is not up and somebody walks by.", inputs: ["Sun is up", "Somebody walks by"], gates: [{ in: ["0"], x: 1, y: 0 }, { in: ["g0", "1"], x: 2, y: 0.5 }], out: "Porch light", want: ([a, b]) => !a && b, hint: "Flip the sun first." },
  { name: "The computer fan", rule: "The fan runs when the computer is hot or a game is on, but never when the case is open.", inputs: ["Computer is hot", "Game is on", "Case is open"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }, { in: ["2"], x: 1, y: 2 }, { in: ["g0", "g1"], x: 2, y: 1.2 }], out: "Fan", want: ([a, b, c]) => (a || b) && !c, hint: "\"But never when\" means you need a NOT, then an AND." },
  { name: "The farm pump", rule: "The pump runs when the soil is not wet and the tank has water.", inputs: ["Soil is wet", "Tank has water"], gates: [{ in: ["0"], x: 1, y: 0 }, { in: ["1"], x: 1, y: 1 }, { in: ["g0", "g1"], x: 2, y: 0.5 }], out: "Pump", want: ([a, b]) => !a && b, hint: "One of these two only needs a plain wire." },
  { name: "The quiet library", rule: "The shush light comes on when it's loud and the library is open, or when somebody pushes the test button.", inputs: ["It's loud", "Library is open", "Test button"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }, { in: ["g0", "2"], x: 2, y: 1.2 }], out: "Shush light", want: ([a, b, c]) => (a && b) || c, hint: "Find the \"and\" first. Then find the \"or\"." },
  { name: "The sky tram", rule: "The tram leaves when just one track is clear to use and the doors are not open.", inputs: ["Track A is clear", "Track B is clear", "Doors are open"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }, { in: ["2"], x: 1, y: 2 }, { in: ["g0", "g1"], x: 2, y: 1.2 }], out: "Tram", want: ([a, b, c]) => a !== b && !c, hint: "\"Just one\" has its own gate." },
  { name: "The night guard", rule: "The alarm sounds if a window or a door opens, but only when the guard has switched it on and nobody has pressed cancel.", inputs: ["Window opens", "Door opens", "Alarm is switched on", "Cancel is pressed"], gates: [{ in: ["0", "1"], x: 1, y: 0.5 }, { in: ["3"], x: 1, y: 3 }, { in: ["2", "g1"], x: 2, y: 2.5 }, { in: ["g0", "g2"], x: 3, y: 1.5 }], out: "Alarm", want: ([a, b, c, d]) => (a || b) && c && !d, hint: "Do one part at a time: a way in, the cancel button, then join them." },
];

export const firstGates = (c: Circuit): Gate[] => c.gates.map((g) => (g.in.length === 1 ? "WIRE" : c.gates.length === 1 && c.name === "The front door" ? "OR" : "AND"));
/** What every gate puts out, for one way the switches are set. */
export function flow(c: Circuit, gates: Gate[], s: boolean[]): boolean[] {
  const out: boolean[] = [];
  c.gates.forEach((g, i) => {
    const [a, b] = g.in.map((k) => (k[0] === "g" ? out[Number(k.slice(1))] : s[Number(k)]));
    out.push(gates[i] === "AND" ? a && b : gates[i] === "OR" ? a || b : gates[i] === "ONE" ? a !== b : gates[i] === "NOT" ? !a : a);
  });
  return out;
}
/** Every way the switches could be set. */
export const settings = (n: number) => Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_, i) => !!(k & (1 << (n - 1 - i)))));
export function testAll(c: Circuit, gates: Gate[]) {
  return settings(c.inputs.length).map((s) => {
    const got = flow(c, gates, s).at(-1)!;
    const want = c.want(s);
    return { s, got, want, ok: got === want };
  });
}
