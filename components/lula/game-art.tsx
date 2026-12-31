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
    case "bank-shot":
      return (
        <svg {...p}>
          <path d="M14 12h172v86H14z" fill="#0B3B4A" stroke={ink} strokeWidth="7" />
          <path d="M88 54h22v41H88z" fill="#6F9BFF" />
          <path d="M42 80 99 16l55 62" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="7 6" />
          <path d="M84 33a22 22 0 0 0 30 0" fill="none" stroke="#FFC93C" strokeWidth="3" />
          <circle cx="42" cy="80" r="8" fill="#fff" /><circle cx="156" cy="80" r="11" fill={ink} stroke="#FFC93C" strokeWidth="4" />
        </svg>
      );
    case "food-web":
      return (
        <svg {...p}>
          <path d="M0 78q50-16 100-4t100-6v42H0z" fill={ink} />
          <path d="M20 58q28-46 56-16t56-12 50 6" fill="none" stroke="#FFC93C" strokeWidth="5" strokeLinecap="round" />
          <path d="M20 30q28 40 56 12t56 14 50-26" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          {[24, 44, 60, 170, 184].map((x) => <path key={x} d={`M${x} 98l-5-13m5 13V82m0 16 5-13`} stroke="#5FE08A" strokeWidth="3" strokeLinecap="round" />)}
          <g transform="translate(92 92)"><ellipse rx="13" ry="9" fill="#FFF6DC" /><circle cx="12" cy="-8" r="6.5" fill="#FFF6DC" /><path d="M10-13l-2-13M15-13l2-13" stroke="#FFF6DC" strokeWidth="4" strokeLinecap="round" /><circle cx="14" cy="-9" r="1.4" fill={ink} /></g>
          <g transform="translate(136 90)"><path d="M12-2q18-2 20-16-14 0-22 8z" fill="#FF6B4A" /><ellipse rx="16" ry="9" fill="#FF6B4A" /><path d="M-22-4l2-16 7 6 7-6 2 16-9 9z" fill="#FF6B4A" /><circle cx="-17" cy="-7" r="1.5" fill={ink} /><circle cx="-9" cy="-7" r="1.5" fill={ink} /></g>
        </svg>
      );
    case "trim-it":
      return (
        <svg {...p}>
          <rect x="22" y="16" width="120" height="78" rx="8" fill="#fff" />
          {[[34, 30, 60], [34, 48, 34], [76, 48, 52], [34, 66, 88], [34, 80, 44]].map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height="7" rx="3.5" fill={i === 1 || i === 3 ? "#C9D2E8" : ink} />)}
          <path d="M30 51h42M30 69h96" stroke="#FF6B4A" strokeWidth="4" strokeLinecap="round" />
          <g stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"><path d="M126 44l42 26M126 74l42-28" /><circle cx="177" cy="77" r="9" /><circle cx="177" cy="39" r="9" /></g>
        </svg>
      );
    case "meet-in-the-middle":
      return (
        <svg {...p}>
          <path d="M0 80h70v30H0zM130 80h70v30h-70z" fill={ink} /><path d="M66 82q34-22 68 0" fill="none" stroke="#FFC93C" strokeWidth="9" />
          {[[34, "#FFC93C", "#7A4A2C"], [166, "#FF6B4A", "#A9714B"]].map(([x, c, f]) => <g key={x as number}><path d={`M${(x as number) - 19} 80q0-28 19-28t19 28z`} fill={c as string} /><circle cx={x as number} cy="40" r="14" fill={f as string} /></g>)}
          <path d="M54 12h34a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H66l-9 8v-8h-3a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6z" fill="#fff" /><path d="M146 12h-34a6 6 0 0 0-6 6v14a6 6 0 0 0 6 6h22l9 8v-8h3a6 6 0 0 0 6-6V18a6 6 0 0 0-6-6z" fill="#fff" />
          <text x="71" y="32" textAnchor="middle" fontSize="18" fontWeight="800" fill={ink}>?</text><path d="m122 25 5 5 10-11" fill="none" stroke="#0E7C66" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "eyes-on":
      return (
        <svg {...p}>
          <rect width="200" height="110" fill="#1B1140" />
          {[[36, 30, 0], [92, 24, 1], [152, 34, 0], [58, 78, 0], [122, 72, 1], [174, 84, 0]].map(([x, y, on]) => <g key={x} transform={`translate(${x} ${y})`}>{on ? <circle r="20" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="8 5" /> : null}<circle r="12" fill={on ? "#FFC93C" : "#FF8FC0"} /><path d="M-16-10h12M4-10h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><circle r="5" cy="1" fill="#1B1140" /></g>)}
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
    case "marble-deck":
      return (
        <svg {...p}>
          <path d="M100 14 184 52 100 96 16 52z" fill="#19C3A6" />
          <path d="M16 52v10l84 44V96zM184 52v10l-84 44V96z" fill={ink} opacity=".55" />
          <path d="M100 40l22 10-22 11-22-10z" fill={ink} />
          <path d="M58 50l20-9M120 70l26-12" stroke="#4A5FB0" strokeWidth="9" strokeLinecap="round" />
          <circle cx="150" cy="50" r="8" fill="#FF6B4A" />
          <circle cx="62" cy="62" r="10" fill="#FFF6DC" />
          <path d="M100 22l5 6-5 6-5-6z" fill="#FFC93C" />
        </svg>
      );
    case "comet-tail":
      return (
        <svg {...p}>
          <circle cx="100" cy="120" r="78" fill="#2B4A9A" />
          <circle cx="70" cy="76" r="9" fill="#24407F" />
          <circle cx="128" cy="92" r="13" fill="#3559B5" />
          <path d="M22 70C40 30 96 12 142 34" stroke="#FFC93C" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray="1 13" />
          <path d="M140 26l22 16-24 6z" fill="#fff" />
          <path d="M176 60l6 8-6 8-6-8z" fill="#5CF2D6" />
          <circle cx="36" cy="18" r="2" fill="#fff" />
          <circle cx="180" cy="16" r="2.500" fill="#fff" />
        </svg>
      );
    case "floor-drop":
      return (
        <svg {...p}>
          {[[40, 40], [76, 40], [112, 40], [148, 40], [58, 66], [130, 66], [166, 66], [40, 92], [76, 92], [148, 92]].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M${x} ${y - 17}l16 9v16l-16 9-16-9v-16z`} fill={y === 66 ? "#FFC93C" : y === 92 ? "#FF6B4A" : "#19C3A6"} stroke={ink} strokeWidth="2" />
          ))}
          <path d="M94 49l16 9v16l-16 9-16-9v-16z" fill={ink} opacity=".5" />
          <rect x="68" y="14" width="16" height="24" rx="8" fill="#fff" />
          <rect x="141" y="38" width="16" height="24" rx="8" fill="#FF8FC0" />
          <path d="M94 78v14m-5-5 5 6 5-6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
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
