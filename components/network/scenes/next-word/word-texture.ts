// The words printed on the 3D word blocks. One small canvas texture per word
// and ink color, shared by every block that shows that word, and disposed when
// the last block using it goes away.

import * as THREE from "three";

export interface WordPrint {
  texture: THREE.CanvasTexture;
  /** Width over height of the printed word, so it's never stretched. */
  aspect: number;
}

interface Entry extends WordPrint {
  users: number;
  /** A disposal waiting to see whether a new block picks the word up again. */
  pending: ReturnType<typeof setTimeout> | null;
}

const cache = new Map<string, Entry>();
const H = 128;
const PAD = 18;

function fontFamily(): string {
  // The page's body face (Public Sans, loaded by the app under its own family name).
  const family = typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily : "";
  return family || "system-ui, sans-serif";
}

function draw(canvas: HTMLCanvasElement, word: string, ink: string): number {
  const ctx = canvas.getContext("2d");
  if (!ctx) return 2;
  const font = `600 ${Math.round(H * 0.56)}px ${fontFamily()}`;
  ctx.font = font;
  const w = Math.max(H, Math.ceil(ctx.measureText(word).width) + PAD * 2);
  canvas.width = w;
  canvas.height = H;
  // Resizing a canvas resets its state.
  ctx.font = font;
  ctx.clearRect(0, 0, w, H);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(word, w / 2, H * 0.53);
  return w / H;
}

function key(word: string, ink: string) {
  return `${ink}|${word}`;
}

/** Finds or draws the print for a word. Pair every call with `holdWordPrint`. */
export function wordPrint(word: string, ink: string): WordPrint {
  const k = key(word, ink);
  const hit = cache.get(k);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  const aspect = draw(canvas, word, ink);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const entry: Entry = { texture, aspect, users: 0, pending: null };
  cache.set(k, entry);
  // A render that never reaches the screen leaves no holder behind; clear it up.
  entry.pending = setTimeout(() => release(k, entry), 2000);
  // If the web font arrives after the first draw, print the word again with it.
  if (typeof document !== "undefined" && document.fonts && document.fonts.status !== "loaded") {
    document.fonts.ready.then(() => {
      if (cache.get(k) !== entry) return;
      entry.aspect = draw(canvas, word, ink);
      texture.needsUpdate = true;
    });
  }
  return entry;
}

/**
 * Marks a print as in use by one block. Returns the release function for an
 * effect cleanup; the texture is disposed a moment after its last user goes,
 * unless a new block (an undo and redo of the same word) picks it up first.
 */
export function holdWordPrint(word: string, ink: string): () => void {
  const k = key(word, ink);
  const entry = cache.get(k);
  if (!entry) return () => {};
  entry.users += 1;
  if (entry.pending) {
    clearTimeout(entry.pending);
    entry.pending = null;
  }
  return () => {
    entry.users -= 1;
    if (entry.users > 0) return;
    entry.pending = setTimeout(() => release(k, entry), 250);
  };
}

function release(k: string, entry: Entry) {
  entry.pending = null;
  if (entry.users > 0) return;
  entry.texture.dispose();
  if (cache.get(k) === entry) cache.delete(k);
}
