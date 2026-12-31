import type { MakerId } from "@/lib/lula/museum";

/** Each invention as cut paper: the thing, not the person. */
export function MakerArt({ id, className }: { id: MakerId; className?: string }) {
  const ink = { stroke: "#0b1230", strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      {id === "lawson" && (
        <g {...ink}>
          <path d="M18 98h164v44H18z" fill="#7a4f2c" />
          <path d="M44 98h92" strokeWidth="13" />
          <path d="M54 22h72v72H54z" fill="#fff6dc" />
          <path d="M64 34h52v34H64z" fill="#123a5c" />
          <path d="M90 42v18M81 51h18" stroke="#ffd76a" strokeWidth="7" />
          <circle cx="160" cy="120" r="8" fill="#ff5a3c" />
        </g>
      )}
      {id === "west" && (
        <g {...ink}>
          <ellipse cx="94" cy="92" rx="66" ry="54" fill="#2f7fc4" />
          <path d="M60 66q22-16 38 0t-8 30-14 26-20-26 4-30ZM116 88q20-6 24 10t-18 22-14-20 8-12Z" fill="#6fae5c" />
          <g transform="translate(158 34) rotate(28)">
            <path d="M-34 -9h20V9h-20zM14 -9h20V9H14z" fill="#8fb7ff" />
            <path d="M-13 -13h26v26h-26z" fill="#fff" />
          </g>
          <path d="M142 52 112 76" strokeDasharray="2 11" />
        </g>
      )}
      {id === "johnson" && (
        <g {...ink}>
          <path d="M6 154A104 104 0 0 1 194 154Z" fill="#2f7fc4" />
          <path d="M26 96A92 92 0 0 1 142 34" fill="none" strokeDasharray="2 12" />
          <g transform="translate(152 44) rotate(28)">
            <path d="M-24 -9 14 -21V21L-24 9Z" fill="#fff6dc" />
            <path d="M-24 -9v18l-12-4v-10z" fill="#ff5a3c" />
          </g>
          <path d="M34 116h38M34 128h24" stroke="#fff" />
        </g>
      )}
      {id === "brown" && (
        <g {...ink}>
          <path d="M14 10h62v142H14z" fill="#8a5a36" />
          {[36, 62, 88, 114].map((y) => (
            <circle key={y} cx="34" cy={y} r="5" fill={y === 62 ? "#fff" : "#0b1230"} strokeWidth="3" />
          ))}
          <path d="M44 50h30v24H44z" fill="#c5cef4" />
          <path d="M74 62C98 62 88 88 104 88" fill="none" />
          <path d="M102 44h86v72h-86z" fill="#fff6dc" />
          <path d="M113 55h64v50h-64z" fill="#93a3ab" />
          <circle cx="145" cy="76" r="11" fill="#fff" />
          <path d="M126 105q4-16 19-16t19 16" fill="#fff" />
        </g>
      )}
      {id === "dean" && (
        <g {...ink}>
          <path d="M14 112h172v34H14z" fill="#1d5a3b" />
          <path d="M28 130h144" stroke="#ffd76a" strokeWidth="8" />
          {["#ff5a3c", "#7fe0ff", "#fff6dc"].map((c, i) => (
            <path key={c} d={`M${34 + i * 48} ${i === 2 ? 18 : 46}h36v58h-36z`} fill={c} />
          ))}
          <path d="M149 84v14" strokeDasharray="2 10" />
        </g>
      )}
      {id === "thomas" && (
        <g {...ink}>
          <path d="M160 8Q200 80 160 152L176 154Q216 80 176 6Z" fill="#cfe8ff" />
          <path d="M24 104V58q8-22 16-28 8 6 16 28v46z" fill="#fff6dc" />
          <path d="M24 104H12l12-20M56 104h12L56 84" fill="#ff5a3c" />
          <path d="M72 44h86L112 116" fill="none" stroke="#fff" strokeDasharray="3 11" />
          <g opacity="0.75">
            <path d="M100 78v32q6 16 12 20 6-4 12-20V78z" fill="#7fe0ff" />
          </g>
        </g>
      )}
      {id === "morgan" && (
        <g {...ink}>
          <path d="M94 56h12v98H94z" fill="#fff" />
          <path d="M34 24h132v34H34z" fill="#ff5a3c" />
          <path d="M84 8h32v66H84z" fill="#fff6dc" />
          <circle cx="100" cy="41" r="8" fill="#0b1230" />
          <path d="M12 154h176" strokeWidth="8" />
          <path d="M20 146v-16l14-14h26l14 14v16z" fill="#2f7fc4" />
        </g>
      )}
    </svg>
  );
}
