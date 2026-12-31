"use client";

// Which side of LULA somebody is on while they're in the town. Sky Deck, 3rd to
// 5th grade, gets the same streets and races as the teens, and none of the
// teens' own things: their jobs, games, shelves, educators or rooms.

import { createContext, useContext } from "react";

const Deck = createContext(false);
/** True in Sky Deck. */
export const useDeck = () => useContext(Deck);
/** A Sky Deck kid's size next to a teen, and their head, which grows less than the rest. */
export const KID = { size: 0.84, head: 1.2 };

export function SkyDeckSide({ children }: { children: React.ReactNode }) {
  return (
    <Deck value>
      <div className="town">{children}</div>
    </Deck>
  );
}
