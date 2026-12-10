// Stills from real Proving Ground labs, as a bento grid on the network's public
// pages. The images are captured from the labs themselves (LAB_STILLS), so what
// a visitor sees here is what a member works in.

import Image from "next/image";
import { LAB_STILLS } from "@/lib/data/learning-network";
import { cn } from "@/lib/utils";

/** Grid placement for up to seven stills: one large, the rest around it. */
// Wide screens: big one, four around it, then the last row 2 + 2. Phones: big one, then pairs.
const SPANS = ["sm:col-span-2 sm:row-span-2", "", "", "", "", "sm:col-span-2", "sm:col-span-2"];

export function LabGallery({ count = 7, className }: { count?: number; className?: string }) {
  const stills = LAB_STILLS.slice(0, count);
  return (
    <ul className={cn("grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[12.5rem] sm:grid-cols-4", className)}>
      {stills.map((s, i) => (
        <li
          key={s.src}
          className={cn(
            "group relative overflow-hidden rounded-2xl bg-[#0F1E45] ring-1 ring-white/10",
            SPANS[i],
            i === 0 && "col-span-2 row-span-2"
          )}
        >
          <Image
            src={s.src}
            alt={s.alt}
            fill
            sizes={i === 0 ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 1024px) 280px, 50vw"}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A1533]/95 via-[#0A1533]/50 to-transparent p-3 pt-10 sm:p-4 sm:pt-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC85C]">{s.subject}</p>
            <p className={cn("font-semibold leading-snug text-white", i === 0 ? "text-lg sm:text-xl" : "text-sm")}>{s.name}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
