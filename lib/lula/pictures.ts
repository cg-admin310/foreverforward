// Painted pictures for game cards. Until a game has one, its card shows the drawing
// in game-art.tsx. To add one: save it as public/images/lula/games/<id>.webp
// (800 x 450), then put its id in this list.

const PAINTED: string[] = [];
export const gamePicture = (id: string) => (PAINTED.includes(id) ? `/images/lula/games/${id}.webp` : null);
