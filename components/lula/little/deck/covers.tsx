import type { GameId } from "@/lib/lula/little/deck/deck";

/** Games with a painted cover. The rest use a drawing. */
export const PAINTED: GameId[] = ["bot-route", "light-the-block", "sky-mail", "secret-codes", "spot-the-trick"];
const ink = "#101d38";
const DRAWN: Partial<Record<GameId, React.ReactNode>> = {
  "word-works": (
    <>
      <rect width="320" height="180" fill="#ff8fc0" />
      <path d="M0 146h320v34H0z" fill={ink} />
      {([[30, 58, 66, "re", "#ffc542"], [92, 58, 116, "play", "#fff"], [226, 34, 72, "ful", "#8fb7ff"]] as const).map(([x, y, w, t, c]) => (
        <g key={t} transform={t === "ful" ? `rotate(14 ${x + w / 2} ${y + 36})` : undefined}>
          <path d={`M${x} ${y}h${w}v26a11 11 0 0 1 0 22v26h-${w}v-26a11 11 0 0 0 0-22z`} fill={c} stroke={ink} strokeWidth="6" strokeLinejoin="round" />
          <text x={x + w / 2 + 4} y={y + 49} textAnchor="middle" fontSize="36" fontWeight="800" fill={ink}>{t}</text>
        </g>
      ))}
    </>
  ),
  "make-it-fit": (
    <>
      <rect width="320" height="180" fill="#8be08a" />
      <circle cx="82" cy="90" r="58" fill="#fff" stroke={ink} strokeWidth="8" />
      <path d="M82 90V32a58 58 0 0 1 50 87z" fill="#ffc542" stroke={ink} strokeWidth="6" strokeLinejoin="round" />
      <path d="M82 90V50M82 90l28 16" stroke={ink} strokeWidth="8" strokeLinecap="round" />
      {([[24, 34, "#ff9d76"], [62, 52, "#8fb7ff"], [118, 34, "#c5a3ff"]] as const).map(([y, h, c]) => <rect key={y} x="172" y={y} width="118" height={h} rx="9" fill={c} stroke={ink} strokeWidth="6" />)}
    </>
  ),
};

export function GameCover({ id, className }: { id: GameId; className?: string }) {
  if (DRAWN[id]) return <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>{DRAWN[id]}</svg>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/lula/deck/${id}.webp`} alt="" width={1280} height={720} loading="lazy" className={`object-cover ${className ?? ""}`} />;
}
