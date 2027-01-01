// The players: twelve teens in regular clothes, all free. Each one is a 3D model in public/models/teens, and that's who walks
// around the Center and the Outpost. The first pictures are cut from the concept
// sheets in Franchise/lula_world: the first eight from Tessel_13_03, the last four from Tessel_13_01.

import type { Look } from "./catalog";

export interface PlayerPick {
  id: string;
  /** Its file in public/models/teens. */
  model: string;
  /** Said out loud, for people who can't see the picture. */
  about: string;
  /** Its size in the drawing, so the lineup keeps everybody's real proportions. */
  w: number;
  h: number;
  /** The closest skin, hair and clothes in the wardrobe, for when they build their own. */
  look: Omit<Look, "jet" | "extra" | "teen">;
}
export const BASES: PlayerPick[] = [
  { id: "base-1", model: "waves", about: "Close waves, gold track jacket, navy cargos", w: 183, h: 572, look: { skin: 5, hair: 0, top: 0, bottom: 0, shoes: 0 } },
  { id: "base-2", model: "highpuff", about: "High curly puff, teal windbreaker and joggers", w: 191, h: 641, look: { skin: 3, hair: 1, top: 2, bottom: 0, shoes: 0 } },
  { id: "base-3", model: "curtain", about: "Curtain cut and round glasses, orange tech vest", w: 205, h: 567, look: { skin: 0, hair: 7, top: 1, bottom: 1, shoes: 0 } },
  { id: "base-4", model: "twists", about: "Burgundy twists, lavender varsity jacket, wide jeans", w: 231, h: 592, look: { skin: 4, hair: 3, top: 7, bottom: 0, shoes: 0 } },
  { id: "base-5", model: "cornrows", about: "Cornrows tied back, green number nine jersey", w: 185, h: 670, look: { skin: 2, hair: 4, top: 6, bottom: 2, shoes: 0 } },
  { id: "base-6", model: "curls", about: "Short copper curls, blue anorak, pale cargos", w: 186, h: 572, look: { skin: 0, hair: 1, top: 3, bottom: 1, shoes: 0 } },
  { id: "base-7", model: "locs", about: "Gold-tipped locs, rust overshirt, black cargos", w: 228, h: 662, look: { skin: 4, hair: 3, top: 1, bottom: 2, shoes: 0 } },
  { id: "base-8", model: "bob", about: "Side-parted bob, sunflower hoodie, teal cargos", w: 194, h: 582, look: { skin: 1, hair: 7, top: 0, bottom: 2, shoes: 0 } },
];
export interface Suit extends PlayerPick {
  name: string;
  line: string;
  price: number;
}
export const SUITS: Suit[] = [
  { id: "suit-skim", model: "skim-armor", name: "Skim", line: "Built for speed", price: 150, about: "Teal and silver armor with a white core and swept-back fins", w: 287, h: 825, look: { skin: 3, hair: 3, top: 2, bottom: 2, shoes: 0 } },
  { id: "suit-pip", model: "pip-armor", name: "Pip", line: "Built to build", price: 250, about: "Yellow and black work armor with wide shoulders and tool packs", w: 322, h: 828, look: { skin: 3, hair: 1, top: 0, bottom: 2, shoes: 0 } },
  { id: "suit-sprig", model: "sprig-armor", name: "Sprig", line: "Built to grow", price: 250, about: "Green leaf armor with a glowing sprout on the chest", w: 320, h: 822, look: { skin: 4, hair: 4, top: 6, bottom: 2, shoes: 0 } },
  { id: "suit-comet", model: "comet-armor", name: "Comet", line: "Built to be seen", price: 400, about: "Ivory and graphite armor with a camera lens on the chest", w: 250, h: 806, look: { skin: 3, hair: 7, top: 4, bottom: 2, shoes: 0 } },
];
/** The four who own the suits, in their everyday clothes. */
export const MORE: PlayerPick[] = [
  { id: "base-9", model: "skim", about: "Soft curls, navy jacket over a teal hoodie, white shoulder pads", w: 217, h: 621, look: { skin: 3, hair: 1, top: 3, bottom: 2, shoes: 0 } },
  { id: "base-10", model: "pip", about: "Tapered curls and round glasses, gold work shirt, navy pants with knee pads", w: 262, h: 663, look: { skin: 4, hair: 1, top: 0, bottom: 0, shoes: 0 } },
  { id: "base-11", model: "sprig", about: "Long braids with gold cuffs, mint anorak, green cargos", w: 228, h: 643, look: { skin: 3, hair: 4, top: 6, bottom: 2, shoes: 0 } },
  { id: "base-12", model: "comet", about: "Knit beanie and a long bob, black bomber, striped wide pants, a video camera", w: 267, h: 638, look: { skin: 2, hair: 7, top: 3, bottom: 2, shoes: 0 } },
];
/** 0 to 7 are everyday looks, 8 to 11 the suits, 12 to 15 more everyday looks. Saved by number, so only add to the end. */
export const PLAYERS: PlayerPick[] = [...BASES, ...SUITS, ...MORE];
/** The suits came out of the pickers on Dec 30 2026. Anybody saved in one is the same teen in regular clothes. */
const isSuit = (i: number) => i >= BASES.length && i < BASES.length + SUITS.length;
export const everyday = (i: number) => (isSuit(i) ? i + SUITS.length : i);
/** Everybody you can pick, with the number they're saved by. */
export const PICKS = PLAYERS.map((p, i) => ({ ...p, i })).filter((p) => !isSuit(p.i));
export const playerPicture = (i: number) => `/images/lula/players/${PLAYERS[i].id}.webp`;
/** The same players drawn as younger kids, for Sky Deck. The first eight have one, from Design/Sky_Deck_Picker_01. */
export const deckPicture = (i: number) => (i < BASES.length ? `/images/lula/players/deck-${i + 1}.webp` : playerPicture(i));
/** Older saves don't say which teen. If they never changed the clothes, they're still the one they picked. */
export function teenOf(look: Omit<Look, "teen">, hero: number): number {
  const was = PLAYERS[hero].look;
  return (Object.keys(was) as (keyof typeof was)[]).every((k) => was[k] === look[k]) ? hero + 1 : 0;
}
