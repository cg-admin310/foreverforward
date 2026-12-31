// Painted pictures for game cards. Until a game has one, its card shows the drawing
// in game-art.tsx. To add one: save it as public/images/lula/games/<id>.webp
// (800 x 450), then put its id in this list.

const PAINTED: string[] = [
  "hover-dash",
  "stack-up",
  "grid-race",
  "loop-lab",
  "signal-split",
  "on-beat",
  "launch-window",
  "say-it-straight",
  "reset",
  "skyline-run",
  "street-dash",
  "sky-dash",
];
export const gamePicture = (id: string) => (PAINTED.includes(id) ? `/images/lula/games/${id}.webp` : null);
