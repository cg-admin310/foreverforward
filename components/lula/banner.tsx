import type { Pattern } from "@/lib/lula/tutor-style";

/** A tutor's own banner, drawn from two colors and a pattern. */
export function Banner({ color, back, pattern, className }: { color: string; back: string; pattern: Pattern; className?: string }) {
  return (
    <svg viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <rect width="1200" height="360" fill={back} />
      <g fill="none" stroke={color} strokeWidth="14">
        {pattern === "orbit" && (
          <>
            {[90, 170, 250, 330].map((r) => (
              <ellipse key={r} cx="930" cy="150" rx={r * 1.5} ry={r * 0.7} transform="rotate(-18 930 150)" />
            ))}
            <circle cx="930" cy="150" r="58" fill={color} stroke="none" />
            <circle cx="640" cy="196" r="24" fill={color} stroke="none" />
            <circle cx="1130" cy="230" r="16" fill={color} stroke="none" />
          </>
        )}
        {pattern === "waves" && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-40 ${50 + i * 62}q 110 -76 220 0t 220 0 220 0 220 0 220 0 220 0`} />)}
        {pattern === "grid" && (
          <g stroke="none" fill={color}>
            {Array.from({ length: 84 }, (_, i) => {
              const [x, y] = [i % 14, Math.floor(i / 14)];
              return (x * 7 + y * 5) % 4 ? <circle key={i} cx={40 + x * 86} cy={30 + y * 62} r={5 + ((x * 3 + y) % 5) * 4} /> : null;
            })}
          </g>
        )}
        {pattern === "burst" && Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${860 + Math.cos(i * 0.2618) * 90} ${180 + Math.sin(i * 0.2618) * 90}L${860 + Math.cos(i * 0.2618) * (i % 2 ? 900 : 260)} ${180 + Math.sin(i * 0.2618) * (i % 2 ? 900 : 260)}`} />)}
      </g>
    </svg>
  );
}
