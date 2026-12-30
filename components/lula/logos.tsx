import Link from "next/link";

// The marks. LULA's own crest is a picture; these two are drawn.

/** LULA Littles: Sprout, a round blue somebody with two leaves. Nothing gold and no crest, so nobody mixes it up with LULA. */
export function LittlesMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <ellipse cx="32" cy="38" rx="24" ry="22" fill="#2F8FE0" />
      <path d="M10 45c3 9 12 15 22 15s19-6 22-15c-8 5-14 6-22 6s-14-1-22-6Z" fill="#1F6FBC" />
      <path d="M32 18c0-5 0-7 1-10" stroke="#1C6B3A" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M33 11C30 3 22 1 15 3c2 8 10 12 18 8Z" fill="#3FA652" />
      <path d="M33 11c2-7 9-9 16-7-1 7-8 11-16 7Z" fill="#7FD257" />
      <ellipse cx="23" cy="35" rx="4" ry="5" fill="#0f1e45" />
      <ellipse cx="41" cy="35" rx="4" ry="5" fill="#0f1e45" />
      <circle cx="24.5" cy="33" r="1.5" fill="#fff" />
      <circle cx="42.5" cy="33" r="1.5" fill="#fff" />
      <path d="M25 43c3 5 11 5 14 0" stroke="#0f1e45" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <circle cx="16" cy="42" r="3" fill="#FF8A6B" />
      <circle cx="48" cy="42" r="3" fill="#FF8A6B" />
    </svg>
  );
}
/** Letter, color, tilt and drop: like magnets somebody stuck on a fridge. */
const LETTERS: [string, string, number, number][] = [["L", "#E8503A", -7, 1], ["i", "#2F8FE0", 4, -1], ["t", "#2F9E57", -4, 2], ["t", "#7A4FC9", 5, -1], ["l", "#E8503A", -3, 1], ["e", "#2F8FE0", 5, 0], ["s", "#2F9E57", -6, 2]];
export function LittlesLogo() {
  return (
    <span className="flex items-center gap-1.5 sm:gap-2">
      <LittlesMark className="h-10 w-10 shrink-0 sm:h-[52px] sm:w-[52px]" />
      <span aria-hidden className="relative font-[family-name:var(--font-pop)] text-[25px] font-bold leading-none tracking-[-0.5px] sm:text-[34px]">
        {LETTERS.map(([c, color, r, y], i) => (
          <span key={i} className="inline-block" style={{ color, transform: `translateY(${y}px) rotate(${r}deg)` }}>
            {c}
          </span>
        ))}
        <span className="absolute -right-1 -top-2 rotate-[5deg] rounded-full bg-[#0f1e45] px-1.5 py-0.5 text-[8px] leading-none sm:text-[10px] tracking-[0.1em]" style={{ color: "#fff" }}>
          LULA
        </span>
      </span>
    </span>
  );
}
/** One quiet line that says who's behind it. */
export function PoweredBy() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 font-semibold underline-offset-4 hover:underline">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/ff-icon-mark.svg" alt="" width={28} height={28} className="h-7 w-7 rounded-md ring-1 ring-white/25" />
      Powered by Forever Forward
    </Link>
  );
}
