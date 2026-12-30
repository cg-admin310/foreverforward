import Link from "next/link";
import { DECK } from "@/lib/lula/little/deck/deck";
import { cn } from "@/lib/utils";

/** Little Littles or big Littles. The shell remembers which page they went to. */
export function GradeTabs({ big }: { big: boolean }) {
  const tab = (on: boolean) => cn("flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full px-4 font-[family-name:var(--font-pop)] text-lg font-bold sm:flex-none sm:px-6 sm:text-xl", on ? "bg-[#ffb92e] text-[#101d38]" : big ? "hover:bg-[#2c3f86]" : "hover:bg-[#ffe9b8]");
  return (
    <nav aria-label="Pick your grade" className={cn("mb-5 flex w-full gap-1 rounded-full p-1.5 sm:w-fit", big ? "bg-[#0a1230]/85 text-[#fff]" : "bg-[#fffdf5] text-[#101d38]")}>
      <Link href="/lula/little" aria-current={big ? undefined : "page"} className={tab(!big)}>K to 2nd</Link>
      <Link href={DECK} aria-current={big ? "page" : undefined} className={tab(big)}>3rd to 5th</Link>
    </nav>
  );
}
