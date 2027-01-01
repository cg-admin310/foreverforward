// Visitors get a short free turn each day on the things LULA is for: games,
// stories, activities, lessons. Then it asks them to sign up or sign in.
// Looking around (home pages, lists, rewards, teachers) is always open.
//
// The clock itself is in free-clock.ts.
// LULA Center on Sky Deck has its own, shorter clock (look-around.ts).

import { DECK } from "./little/deck/deck";

/** How long a visitor can play each day, all pages together. */
export const FREE_SECONDS = 5 * 60;
/** When it says time is almost up. */
export const ALMOST = 60;

const L = "/lula/little";
/** The pages in Littles that only show you around. Anything new counts as something to do until it's listed here. */
const LOOK = [L, `${L}/activities`, `${L}/library`, `${L}/rewards`, `${L}/planet`, `${L}/full-sync`, DECK, `${DECK}/games`, `${DECK}/library`, `${DECK}/make`, `${DECK}/mystery`];
/** And whole parts of it. Tracks and the races already need a sign-in, and LULA Center keeps its own time. */
const LOOK_IN = [`${L}/teachers`, `${L}/tracks`, `${DECK}/city`];
const TEEN = ["/lula/play", "/lula/learn", "/lula/wonder", "/lula/makers", "/lula/explore", "/lula/projects", "/lula/center"];
const under = (path: string, p: string) => path === p || path.startsWith(`${p}/`);

/** Is this page something to do, and not just something to look at? */
export function usesFreeTime(path: string) {
  if (under(path, L)) return !LOOK.includes(path) && !LOOK_IN.some((p) => under(path, p));
  return path !== "/lula/wonder" && path !== "/lula/makers" && TEEN.some((p) => under(path, p));
}
/** Where sign-in may send a kid back to. Only our own pages, whatever the address says. */
export const safeBack = (to: unknown) => (typeof to === "string" && /^\/lula(\/[a-z0-9-]+)+$/.test(to) && usesFreeTime(to) ? to : null);
