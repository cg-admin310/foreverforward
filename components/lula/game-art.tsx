// One small drawing per game, each showing what you actually do in it.

export function GameArt({ id }: { id: string }) {
  const p = { viewBox: "0 0 200 110", className: "h-full w-full", "aria-hidden": true as const, preserveAspectRatio: "xMidYMid slice" };
  const ink = "#0F1E45";
  switch (id) {
    case "hover-dash":
      return (
        <svg {...p}>
          <path d="M0 84h200v26H0z" fill={ink} />
          <path d="M120 84l12-24 16 6 10 18z" fill="#6B3A55" />
          <rect x="44" y="52" width="46" height="6" rx="3" fill="#FFC93C" />
          <path d="M50 60h34" stroke="#5CF2D6" strokeWidth="3" />
          <rect x="59" y="26" width="16" height="24" rx="6" fill="#FF6B4A" />
          <circle cx="68" cy="17" r="9" fill="#8A5A34" />
          <circle cx="36" cy="20" r="7" fill="#fff" />
          <path d="M8 40h22M2 54h30M14 68h24" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M172 30l7 10-7 10-7-10z" fill="#5CF2D6" />
        </svg>
      );
    case "stack-up":
      return (
        <svg {...p}>
          {[[52, 88, 96, "#19C3A6"], [58, 68, 84, "#FFC93C"], [66, 48, 70, "#FF6B4A"], [84, 10, 70, "#FF8FC0"]].map(([x, y, w, c]) => (
            <g key={y}>
              <rect x={x as number} y={y as number} width={w as number} height="19" fill={c as string} />
              {[0, 1, 2, 3].map((k) => (
                <rect key={k} x={(x as number) + 7 + k * 15} y={(y as number) + 5} width="8" height="8" fill="#FFF6DC" />
              ))}
            </g>
          ))}
          <path d="M119 32v12m-5-5 5 6 5-6" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "grid-race":
      return (
        <svg {...p}>
          <path d="M70 0h60l70 110H0z" fill={ink} />
          <path d="M90 0 60 110M110 0l30 110" stroke="#fff" strokeWidth="2" strokeDasharray="9 8" />
          {["3/4", "0.7", "75"].map((t, i) => (
            <g key={t} transform={`translate(${66 + i * 34} 26)`}>
              <rect x="-15" y="-11" width="30" height="22" rx="4" fill={i === 0 ? "#FFC93C" : "#fff"} />
              <text y="5" textAnchor="middle" fontSize="13" fontWeight="800" fill={ink}>{t}</text>
            </g>
          ))}
          <path d="M44 96l5-20q1-4 5-4h18q4 0 5 4l5 20z" fill="#FFC93C" />
          <path d="M54 76h18l2 9H52z" fill={ink} />
        </svg>
      );
    case "loop-lab":
      return (
        <svg {...p}>
          {[[10, 86, "#0F1E45", "1/2"], [100, 40, "#fff", "1/4"], [144, 18, "#FFC93C", "1/8"], [166, 18, "#FFC93C", "1/8"]].map(([x, w, c, t], i) => (
            <g key={i}>
              <rect x={x as number} y="34" width={w as number} height="44" rx="7" fill={c as string} />
              <text x={(x as number) + (w as number) / 2} y="61" textAnchor="middle" fontSize={i > 1 ? 9 : 15} fontWeight="800" fill={i === 0 ? "#fff" : ink}>{t}</text>
            </g>
          ))}
          <path d="M100 20v72" stroke={ink} strokeWidth="3" />
        </svg>
      );
    case "signal-split":
      return (
        <svg {...p}>
          {[[14, 22, 54, "drone", 0], [76, 22, 60, "climbs", 1], [24, 62, 68, "quickly", 0], [100, 62, 62, "above", 0]].map(([x, y, w, t, hit]) => (
            <g key={t as string}>
              <rect x={x as number} y={y as number} width={w as number} height="28" rx="14" fill={hit ? ink : "#fff"} />
              <text x={(x as number) + (w as number) / 2} y={(y as number) + 19} textAnchor="middle" fontSize="14" fontWeight="700" fill={hit ? "#FFC93C" : ink}>{t}</text>
            </g>
          ))}
          <path d="M150 18q14 18 0 36M160 10q22 26 0 52" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "on-beat":
      return (
        <svg {...p}>
          {[20, 34, 58, 30, 74, 44, 88, 36, 62, 28, 50, 22].map((h, i) => (
            <rect key={i} x={12 + i * 15} y={55 - h / 2} width="8" height={h} rx="4" fill={i % 3 === 0 ? ink : "#fff"} />
          ))}
        </svg>
      );
    case "launch-window":
      return (
        <svg {...p}>
          <circle cx="164" cy="122" r="58" fill={ink} />
          <path d="M20 92Q70-26 146 66" fill="none" stroke={ink} strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
          <path d="M10 100l14-22 8 5-12 23z" fill={ink} />
          <circle cx="92" cy="28" r="9" fill="#FFC93C" />
          <path d="M142 66h20" stroke="#FFC93C" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    case "say-it-straight":
      return (
        <svg {...p}>
          <rect x="16" y="16" width="92" height="24" rx="12" fill="#fff" />
          <rect x="16" y="46" width="60" height="24" rx="12" fill="#fff" />
          <path d="M96 62h74a12 12 0 0 1 12 12v8a12 12 0 0 1-12 12h-62a12 12 0 0 1-12-12z" fill={ink} />
          <circle cx="122" cy="78" r="4" fill="#FFC93C" />
          <circle cx="138" cy="78" r="4" fill="#FFC93C" />
          <circle cx="154" cy="78" r="4" fill="#FFC93C" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <circle cx="100" cy="55" r="50" fill="#fff" opacity=".35" />
          <circle cx="100" cy="55" r="36" fill="#fff" opacity=".55" />
          <circle cx="100" cy="55" r="21" fill={ink} />
        </svg>
      );
  }
}
