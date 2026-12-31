// Saves from before the 3D teens, and saves in a suit, must land on somebody they can still pick.
//   npx tsx scripts/check-players.ts
import { existsSync } from "node:fs";
import { PICKS, PLAYERS } from "../lib/lula/players";
import { cleanSave, EMPTY_SAVE } from "../lib/lula/save";

let bad = 0;
const is = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) (bad++, console.log(`WRONG ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`));
};
const old = (hero: number, more = {}) => {
  const { teen: _t, ...look } = { ...EMPTY_SAVE.look, ...PLAYERS[hero].look, ...more };
  return cleanSave({ ...EMPTY_SAVE, hero, look, owned: hero > 7 && hero < 12 ? [`suit:${hero - 8}`] : [] });
};
is("how many to pick", PICKS.length, 12);
for (const p of PICKS) {
  is(`${p.id} files`, [existsSync(`public/models/teens/${p.model}.glb`), existsSync(`public/models/teens/${p.model}.webp`), existsSync(`public/images/lula/players/${p.id}.webp`)], [true, true, true]);
  const s = old(p.i);
  is(`old save as ${p.id}`, [s.hero, s.look.teen], [p.i, p.i + 1]);
  is(`${p.id} twice`, cleanSave(s), s);
}
for (const i of [8, 9, 10, 11]) {
  const s = old(i);
  is(`old save in suit ${i}`, [s.hero, s.look.teen, s.owned], [i + 4, i + 5, [`suit:${i - 8}`]]);
}
is("old save in clothes from the mall keeps them", old(2, { top: 9 }).look.teen, 0);
is("built their own", cleanSave({ ...EMPTY_SAVE, look: { ...EMPTY_SAVE.look, teen: 0 } }).look.teen, 0);
is("nonsense", cleanSave({ hero: 99, look: { teen: 1e9 } }).look.teen <= PLAYERS.length, true);
console.log(bad ? `${bad} wrong` : "Players check out.");
process.exit(bad ? 1 : 0);
