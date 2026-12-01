/**
 * The five places on the block, as cards under the neighborhood. Each card
 * opens with a close-up of its building from the painting (made by
 * scripts/block/crops.ts) and the same numbered tag as its pin on the map,
 * so the section reads as a walk down the block above it.
 */

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BLOCK, PLACE_CROP } from "@/lib/data/block";
import { cn } from "@/lib/utils";

const img = (id: keyof typeof PLACE_CROP, w: number, ext: "avif" | "webp") => `/images/block/v1/${PLACE_CROP[id]}-${w}.${ext}`;
const set = (id: keyof typeof PLACE_CROP, ext: "avif" | "webp") => `${img(id, 800, ext)} 800w, ${img(id, 1200, ext)} 1200w`;

export function BlockPlaces() {
  return (
    <ol className="mt-10 grid gap-5 sm:mt-12 md:grid-cols-2 lg:grid-cols-6 lg:gap-6">
      {BLOCK.map((p, i) => {
        const wide = i < 2;
        return (
          <li
            key={p.id}
            className={cn(
              "flex flex-col overflow-hidden rounded-3xl border border-[#DCE2EF] bg-white ff-light",
              wide ? "lg:col-span-3" : "lg:col-span-2",
              i === BLOCK.length - 1 && "md:col-span-2 lg:col-span-2",
            )}
          >
            <div className="relative aspect-[16/10] bg-[#DCE2EF]">
              <picture>
                <source
                  type="image/avif"
                  srcSet={set(p.id, "avif")}
                  sizes={wide ? "(min-width: 1024px) 34rem, (min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 22rem, (min-width: 768px) 50vw, 100vw"}
                />
                <source
                  type="image/webp"
                  srcSet={set(p.id, "webp")}
                  sizes={wide ? "(min-width: 1024px) 34rem, (min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 22rem, (min-width: 768px) 50vw, 100vw"}
                />
                <img
                  src={img(p.id, 800, "webp")}
                  alt=""
                  width={1200}
                  height={750}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </picture>
              {/* Same tag as the pin on the map above */}
              <span
                aria-hidden
                className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-[#FFC85C]/70 bg-[#0F1E45]/85 ff-dark py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-[#F5F7FC] shadow-[0_8px_24px_rgba(7,15,38,0.35)] backdrop-blur-sm"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#F2A93B] text-xs font-bold tabular-nums text-[#0F1E45]">
                  {p.n}
                </span>
                {p.label}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <h3 className={cn("font-extrabold leading-tight tracking-tight text-[#0F1E45]", wide ? "text-2xl sm:text-3xl" : "text-2xl")}>
                <span className="sr-only">{p.n}. </span>
                {p.name}
              </h3>
              <p className="mt-2 font-semibold text-[#8A5300]">{p.who}</p>
              <p className="mt-3 leading-relaxed text-[#33405F]">{p.line}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-6">
                <Link
                  href={p.links[0].href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-4 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C]"
                >
                  {p.links[0].label}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                {p.links[1] && (
                  <Link
                    href={p.links[1].href}
                    className="inline-flex min-h-11 items-center font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
                  >
                    {p.links[1].label}
                  </Link>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
