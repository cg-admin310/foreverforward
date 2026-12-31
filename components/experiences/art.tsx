// A picture for each program we bring out. Proving Ground is footage from the
// real simulator. The other two are drawn, so they never pass for photos of a
// real visit.

import Image from "next/image";
import { LoopVideo } from "@/components/site/loop-video";
import type { Experience } from "@/lib/data/experiences";
import { cn } from "@/lib/utils";

function StoryArt() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#BFE3F5]" role="img" aria-label="Sprig, a round green robot with rabbit ears, standing on hills that rise out of an open book">
      <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <circle cx="528" cy="94" r="44" fill="#FFC85C" />
        <path d="M66 122q14-30 46-22 18-28 48-10 32-2 34 32H66z" fill="#fff" opacity=".9" />
        <path d="M70 372C120 250 230 230 320 320c70-96 190-88 252 52z" fill="#7CC47F" />
        <path d="M70 380c80-86 180-74 250-10 80-70 176-66 252 10z" fill="#4E9E5B" />
        <g fill="#2F6E45">
          <path d="m118 330 26-66 26 66z" />
          <path d="m486 336 30-78 30 78z" />
        </g>
        <path d="M118 330h52v8h-52zM486 336h60v8h-60z" fill="#4E9E5B" />
        <path d="M320 392C250 352 130 350 34 374v78c98-22 214-18 286 20z" fill="#FFFDF6" />
        <path d="M320 392c70-40 190-42 286-18v78c-98-22-214-18-286 20z" fill="#F3EEDF" />
        <path d="M34 452c98-22 214-18 286 20 72-38 188-42 286-20v14c-98-22-210-16-286 14-76-30-188-36-286-14z" fill="#0F1E45" />
        <g stroke="#B8C2DC" strokeWidth="5" strokeLinecap="round">
          <path d="M78 396c52-8 104-8 156 4M78 418c60-8 128-6 190 12M562 396c-52-8-104-8-156 4M562 418c-60-8-128-6-190 12" fill="none" />
        </g>
      </svg>
      <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={397} unoptimized className="absolute bottom-[27%] left-1/2 w-[34%] -translate-x-1/2" />
    </div>
  );
}

function TowerArt() {
  const floors = ["History", "Science", "Math", "Reading"];
  return (
    <div className="absolute inset-0 bg-[#0A1533]" role="img" aria-label="A tower with a floor for each subject: reading, math, science and history">
      <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <g fill="#B8C2DC">
          {[[70, 80], [140, 170], [92, 290], [520, 70], [570, 190], [505, 300], [200, 60], [450, 130]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" />
          ))}
        </g>
        <path d="M0 440h640v40H0z" fill="#1B2D5C" />
        <path d="m208 116 112-72 112 72z" fill="#F2A93B" />
        <rect x="208" y="116" width="224" height="324" fill="#33447A" />
        {floors.map((f, i) => {
          const y = 126 + i * 78;
          const lit = i > 0;
          return (
            <g key={f}>
              <rect x="220" y={y} width="200" height="68" fill={lit ? "#FFC85C" : "#142350"} />
              <text x="236" y={y + 41} fontSize="22" fontWeight="700" fill={lit ? "#0F1E45" : "#D6DCEC"}>{f}</text>
              <rect x="372" y={y + 14} width="32" height="54" rx="3" fill={lit ? "#0F1E45" : "#33447A"} />
              <circle cx="380" cy={y + 42} r="3" fill={lit ? "#FFC85C" : "#B8C2DC"} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ExperienceArt({ id, className }: { id: Experience["id"]; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {id === "bring_proving_ground" ? (
        <LoopVideo src="/videos/proving-ground/data-center" poster="/videos/proving-ground/data-center.jpg" label="Footage from the Proving Ground data center: racks, cooling and backup power" className="absolute inset-0 h-full w-full" />
      ) : id === "bring_story_time" ? (
        <StoryArt />
      ) : (
        <TowerArt />
      )}
    </div>
  );
}
