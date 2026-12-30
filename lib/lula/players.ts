// The players. Eight everyday looks are free, and four suits are earned with
// points. The pictures are cut from the concept sheets in Franchise/lula_world/Tessel_13_03.
// Until the 3D models are built, the figure that walks around the Center and the
// Outpost borrows the closest skin, hair and clothes from the wardrobe.

import type { Look } from "./catalog";

export interface PlayerPick {
  id: string;
  /** Said out loud, for people who can't see the picture. */
  about: string;
  /** Its size in the drawing, so the lineup keeps everybody's real proportions. */
  w: number;
  h: number;
  look: Omit<Look, "jet" | "extra">;
}
export const BASES: PlayerPick[] = [
  { id: "base-1", about: "Close waves, gold track jacket, navy cargos", w: 183, h: 572, look: { skin: 5, hair: 0, top: 0, bottom: 0, shoes: 0 } },
  { id: "base-2", about: "High curly puff, teal windbreaker and joggers", w: 191, h: 641, look: { skin: 3, hair: 1, top: 2, bottom: 0, shoes: 0 } },
  { id: "base-3", about: "Curtain cut and round glasses, orange tech vest", w: 205, h: 567, look: { skin: 0, hair: 7, top: 1, bottom: 1, shoes: 0 } },
  { id: "base-4", about: "Burgundy twists, lavender varsity jacket, wide jeans", w: 231, h: 592, look: { skin: 4, hair: 3, top: 7, bottom: 0, shoes: 0 } },
  { id: "base-5", about: "Cornrows tied back, green number nine jersey", w: 185, h: 670, look: { skin: 2, hair: 4, top: 6, bottom: 2, shoes: 0 } },
  { id: "base-6", about: "Short copper curls, blue anorak, pale cargos", w: 186, h: 572, look: { skin: 0, hair: 1, top: 3, bottom: 1, shoes: 0 } },
  { id: "base-7", about: "Gold-tipped locs, rust overshirt, black cargos", w: 228, h: 662, look: { skin: 4, hair: 3, top: 1, bottom: 2, shoes: 0 } },
  { id: "base-8", about: "Side-parted bob, sunflower hoodie, teal cargos", w: 194, h: 582, look: { skin: 1, hair: 7, top: 0, bottom: 2, shoes: 0 } },
];
export interface Suit extends PlayerPick {
  name: string;
  line: string;
  price: number;
}
export const SUITS: Suit[] = [
  { id: "suit-skim", name: "Skim", line: "Built for speed", price: 150, about: "Teal and silver armor with a white core and swept-back fins", w: 287, h: 825, look: { skin: 3, hair: 3, top: 2, bottom: 2, shoes: 0 } },
  { id: "suit-pip", name: "Pip", line: "Built to build", price: 250, about: "Yellow and black work armor with wide shoulders and tool packs", w: 322, h: 828, look: { skin: 3, hair: 1, top: 0, bottom: 2, shoes: 0 } },
  { id: "suit-sprig", name: "Sprig", line: "Built to grow", price: 250, about: "Green leaf armor with a glowing sprout on the chest", w: 320, h: 822, look: { skin: 4, hair: 4, top: 6, bottom: 2, shoes: 0 } },
  { id: "suit-comet", name: "Comet", line: "Built to be seen", price: 400, about: "Ivory and graphite armor with a camera lens on the chest", w: 250, h: 806, look: { skin: 3, hair: 7, top: 4, bottom: 2, shoes: 0 } },
];
/** 0 to 7 are the everyday looks, 8 to 11 the suits. Saved by number, so only add to the end. */
export const PLAYERS: PlayerPick[] = [...BASES, ...SUITS];
export const suitAt = (i: number) => SUITS[i - BASES.length] as Suit | undefined;
export const wears = (owned: string[], i: number) => i < BASES.length || owned.includes(`suit:${i - BASES.length}`);
export const playerPicture = (i: number) => `/images/lula/players/${PLAYERS[i].id}.webp`;
