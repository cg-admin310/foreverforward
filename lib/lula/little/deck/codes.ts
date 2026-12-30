// Secret Codes: three ways to hide a message.

export type Cipher = "wheel" | "lamps" | "shapes";
export interface Mission { cipher: Cipher; from: string; text: string; shift?: number; hint: string }
export const CIPHERS: Record<Cipher, { name: string; line: string }> = {
  wheel: { name: "The wheel", line: "Every letter slides the same number of places. People have used this one for 2,000 years." },
  lamps: { name: "The lamps", line: "Five lamps make one letter. On counts, off doesn't. Computers write everything this way." },
  shapes: { name: "The shapes", line: "Each letter is the piece of wall around it. Find the matching corner." },
};
export const MISSIONS: Mission[] = [
  { cipher: "wheel", from: "Taped to the workshop door", text: "BRING SNACKS", shift: 1, hint: "The wheel is set to 1. A coded C is really a B." },
  { cipher: "wheel", from: "Inside a library book", text: "LOOK UP HIGH", shift: 3, hint: "Three places back, every time." },
  { cipher: "wheel", from: "No name on this one", text: "THE KEY IS BLUE", shift: 7, hint: "Nobody told you the number. Turn the wheel until the three letter word looks right." },
  { cipher: "lamps", from: "Blinking on the roof", text: "HELLO", hint: "Add up the lamps that are on. 1 is A, 2 is B, 3 is C." },
  { cipher: "lamps", from: "Blinking at the tram stop", text: "WRONG TRAM", hint: "Do the same letters show up twice?" },
  { cipher: "lamps", from: "Blinking under the door", text: "ROBOTS CAN DANCE", hint: "Short words help you guess the long ones." },
  { cipher: "shapes", from: "Chalk on the sidewalk", text: "GAME ON", hint: "No dot means A to I." },
  { cipher: "shapes", from: "Drawn on a pizza box", text: "SAVE ME A SLICE", hint: "A letter by itself is almost always A or I." },
  { cipher: "shapes", from: "Behind the big fan", text: "THE FAN KNOWS NOTHING", hint: "The first word shows up in a lot of messages. What could it be?" },
];
const A = 65;
export const spot = (ch: string) => ch.charCodeAt(0) - A;
export const letter = (n: number) => String.fromCharCode(A + (((n % 26) + 26) % 26));
export const isLetter = (ch: string) => /^[A-Z]$/.test(ch);
export const slide = (text: string, by: number) => [...text].map((c) => (isLetter(c) ? letter(spot(c) + by) : c)).join("");
/** 16, 8, 4, 2, 1. A is 1. */
export const lamps = (ch: string) => [16, 8, 4, 2, 1].map((v) => !!((spot(ch) + 1) & v));
export const LAMPS = [16, 8, 4, 2, 1];
/** Which walls a letter has, and whether it has a dot. X shapes have no walls, just a direction. */
export function shape(ch: string): { grid: boolean; cell: number; dot: boolean } {
  const n = spot(ch);
  return n < 18 ? { grid: true, cell: n % 9, dot: n >= 9 } : { grid: false, cell: (n - 18) % 4, dot: n >= 22 };
}
export const clean = (t: string) => t.toUpperCase().replace(/[^A-Z ]/g, "").replace(/\s+/g, " ");
