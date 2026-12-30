import type { GameId } from "@/lib/lula/little/deck/deck";

export function GameCover({ id, className }: { id: GameId; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/lula/deck/${id}.webp`} alt="" width={1280} height={720} loading="lazy" className={`object-cover ${className ?? ""}`} />;
}
