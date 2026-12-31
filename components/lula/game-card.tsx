import Image from "next/image";
import { bucket } from "@/lib/lula/buckets";
import type { GameInfo } from "@/lib/lula/catalog";
import { gamePicture } from "@/lib/lula/pictures";
import { GameArt } from "./game-art";

/** The face of a game: its drawing in its bucket's color, then its name. Goes inside a link or a button. */
export function GameFace({ game: g, extra }: { game: GameInfo; extra?: React.ReactNode }) {
  const b = bucket(g.bucket);
  const picture = gamePicture(g.id);
  return (
    <>
      <span className="block aspect-video w-full shrink-0 overflow-hidden" style={{ background: b.color }}>
        <span className="block h-full transition-transform duration-200 group-hover:scale-[1.03]">
          {picture ? <Image src={picture} alt="" width={800} height={450} unoptimized className="h-full w-full object-cover" /> : <GameArt id={g.id} />}
        </span>
      </span>
      <span className="flex flex-1 flex-col p-5 pb-6">
        <span className="lula-shout text-3xl">{g.name}</span>
        <span className="mt-2 flex-1 leading-snug text-[var(--soft)]">{g.line}</span>
        <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 font-bold">
          <span>{g.price ? `${g.price} points to play` : g.fun ? "Free to play" : b.name}</span>
          <span className="pr-1 text-sm text-[var(--soft)]">
            {g.minutes}
            {extra}
          </span>
        </span>
      </span>
    </>
  );
}
