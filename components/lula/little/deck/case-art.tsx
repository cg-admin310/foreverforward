// Pictures for the Mystery Room, from Franchise/lula_world/Sky_Deck_01.

import type { SceneId } from "@/lib/lula/little/deck/cases";

const FILE: Record<SceneId, string> = {
  cover: "mystery-cover", booth: "mystery-booth", malik: "mystery-malik", bakery: "mystery-bakery", datacenter: "mystery-datacenter",
  "g-cover": "ghost-cover", "g-room": "ghost-room", "g-desk": "ghost-desk", "g-pet": "ghost-pet", "g-heat": "ghost-heat",
  "j-cover": "jada-cover", "j-board": "jada-steps", "j-tomas": "jada-tomas", "j-log": "jada-log", "j-tablets": "jada-tablets",
};
export const sceneSrc = (id: SceneId) => `/images/lula/deck/${FILE[id]}.webp`;

/** `wide` is for covers only: the whole painting, with dark sky on the left for a title. */
export function CaseScene({ id, wide, className }: { id: SceneId; wide?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={wide ? sceneSrc(id).replace(".webp", "-wide.webp") : sceneSrc(id)} alt="" className={`object-cover ${className ?? ""}`} />;
}
