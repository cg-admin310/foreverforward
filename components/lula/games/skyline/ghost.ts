// Your best run on a track, kept on this computer so you can race it. It's only
// numbers: where you were, ten times a second.

export interface Ghost {
  t: number;
  tape: [s: number, u: number, h: number, mode: number][];
}
const at = (id: string) => `lula:ghost:${id}`;
export function readGhost(id: string): Ghost | null {
  try {
    const g = JSON.parse(localStorage.getItem(at(id)) ?? "null") as Ghost | null;
    return g && Number.isFinite(g.t) && Array.isArray(g.tape) && g.tape.every((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite)) ? g : null;
  } catch {
    return null;
  }
}
export function keepGhost(id: string, g: Ghost) {
  const was = readGhost(id);
  if (was && was.t <= g.t) return;
  try {
    localStorage.setItem(at(id), JSON.stringify(g));
  } catch {}
}
