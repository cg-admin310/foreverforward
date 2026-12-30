import Link from "next/link";
import { DECK } from "@/lib/lula/little/deck/deck";
import { cn } from "@/lib/utils";

export const ComicDoor = ({ wide }: { wide?: boolean }) => (
  <Link href={`${DECK}/make/comic`} className={cn("comic-door group", wide && "comic-door-wide")}>
    <span className="comic-door-art">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/lula/deck/comic-studio.webp" alt="" loading="lazy" />
    </span>
    <span className="block p-6 text-[#101d38] sm:p-8">
      <span className="block font-[family-name:var(--font-pop)] text-4xl font-bold sm:text-5xl">Comic studio</span>
      <span className="mt-1 block text-xl">Four panels, your story. Drag everybody in, make them talk, then print it.</span>
    </span>
  </Link>
);
