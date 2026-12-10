// Browser side of the lesson engine: asks /api/network/adapt for a lesson in
// one style + lens and reports the text as it streams in.

import type { LearnerPrefs } from "@/lib/network/types";

export type EngineFailure = "engine_off" | "daily_limit" | "unavailable" | "failed" | "aborted";

export type EngineResult = { ok: true; text: string } | { ok: false; reason: EngineFailure };

/** Shown when a member has used today's rewrites (the server's 429). */
export const DAILY_LIMIT_MESSAGE =
  "You've used today's rewrites. The plain version is right here, and you can pick a new style again tomorrow.";

function failureFrom(error: string | undefined): EngineFailure {
  if (error === "engine_off" || error === "daily_limit" || error === "unavailable") return error;
  return "failed";
}

const INCOMPLETE = "[[engine-incomplete]]";

export function prefsKey(p: Pick<LearnerPrefs, "style" | "lens">): string {
  return `${p.style}|${p.lens}`;
}

export async function requestLesson(
  input: {
    orgId: string;
    lessonId: string;
    prefs: LearnerPrefs;
    mode: "sample" | "full";
    /** Present mode only: the course step on screen, so a teen course shows the teen version to the room. */
    courseItemId?: string;
  },
  onText: (textSoFar: string) => void,
  signal?: AbortSignal
): Promise<EngineResult> {
  try {
    const res = await fetch("/api/network/adapt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        orgId: input.orgId,
        lessonId: input.lessonId,
        style: input.prefs.style,
        lens: input.prefs.lens,
        lensLabel: input.prefs.lensLabel,
        mode: input.mode,
        ...(input.courseItemId ? { courseItemId: input.courseItemId } : {}),
      }),
    });
    if (!res.ok || !res.body) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      return { ok: false, reason: failureFrom(data?.error) };
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      // Hold back a possible half-arrived end marker so it never flashes on screen.
      const marker = text.lastIndexOf("[[");
      onText(marker === -1 ? text : text.slice(0, marker));
    }
    text += decoder.decode();
    if (text.includes(INCOMPLETE)) return { ok: false, reason: "failed" };
    const finalText = text.trim();
    if (!finalText) return { ok: false, reason: "failed" };
    onText(finalText);
    return { ok: true, text: finalText };
  } catch {
    return { ok: false, reason: signal?.aborted ? "aborted" : "failed" };
  }
}
