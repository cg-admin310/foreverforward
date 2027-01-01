// Turns "see ay tee" into "cat". Plain code, so it can be checked on its own
// (scripts/check-heard.ts).
//
// It fills in only the letters it heard. If a kid says the whole word, nothing
// gets filled in, because that isn't spelling it. It never looks at the right
// answer except to skip the word itself: "cat, C, A, T, cat" is C, A, T.

const NAMES: Record<string, string> = {
  a: "a ay eh hey", b: "b bee be", c: "c see sea cee si", d: "d dee", e: "e ee he", f: "f ef eff", g: "g gee jee ji", h: "h aitch age", i: "i eye aye", j: "j jay", k: "k kay cay okay", l: "l el ell elle", m: "m em", n: "n en in and",
  o: "o oh owe", p: "p pee pea", q: "q cue queue kew", r: "r are our ar", s: "s ess es as", t: "t tee tea ti", u: "u you yu ewe", v: "v vee ve", w: "w", x: "x ex eggs", y: "y why wye", z: "z zee zed",
};
const LETTER = new Map(Object.entries(NAMES).flatMap(([l, names]) => names.split(" ").map((n) => [n, l] as const)));

export function lettersIn(said: string, word: string): string {
  const plain = said.replace(/double[\s-]?(you|u)\b/gi, "w").replace(/apostrophe/gi, "'").replace(/[.,!?]/g, " ");
  const bits = plain.split(/[\s-]+/).filter(Boolean);
  const target = word.toLowerCase();
  const known = (b: string) => b === "'" || LETTER.has(b.toLowerCase());
  // "CAT" in capitals is how some browsers write letters said one at a time.
  const shouted = (b: string) => b.length > 1 && /^[A-Z']+$/.test(b);
  const spelling = bits.filter((b) => known(b) || shouted(b)).length;
  // Mostly talking, not spelling: "I don't know".
  if (!spelling || spelling * 2 < bits.filter((b) => b.toLowerCase() !== target).length) return "";
  let out = "";
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i], low = b.toLowerCase();
    if (low === "double" && bits[i + 1] && known(bits[i + 1])) {
      out += LETTER.get(bits[++i].toLowerCase())!.repeat(2);
      continue;
    }
    if (shouted(b)) out += low;
    // They said the word before or after spelling it.
    else if (low.length > 1 && low === target) continue;
    else if (known(b)) out += low === "'" ? "'" : LETTER.get(low)!;
    // "C at": it ran two letters together.
    else if (/^[a-z]{2}$/.test(low) && spelling > 0) out += low;
  }
  return out.slice(0, 24);
}
