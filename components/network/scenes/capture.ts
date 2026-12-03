// Stills of the 3D stage, for the result card a learner can show someone.
// Kept apart from stage-3d.tsx so the card (in shared.tsx) never pulls in three.js.

const captures = new WeakMap<Element, () => string | null>();

/** Called by the 3D stage: how to take a still of this canvas. Returns the cleanup. */
export function registerCapture(canvas: HTMLCanvasElement, take: () => string | null): () => void {
  captures.set(canvas, take);
  return () => {
    captures.delete(canvas);
  };
}

/**
 * A still of the 3D view inside this stage element ([data-stage]), as a JPEG
 * data URL, or null when the stage is showing the diagram or can't be read.
 */
export function captureStage(stage: Element | null): string | null {
  if (!stage) return null;
  const canvas = stage.querySelector("canvas");
  const take = canvas ? captures.get(canvas) : undefined;
  try {
    return take ? take() : null;
  } catch {
    return null;
  }
}
