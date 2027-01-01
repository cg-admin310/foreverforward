import type { TravisEvent } from "@/lib/travis/types";

/** Posts to a Travis chat route and hands each event to `on` as it arrives. */
export async function streamTravis(url: string, body: object, on: (e: TravisEvent) => void, name = "Travis"): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return on({ t: "error", d: "You seem to be offline. Your message wasn't sent." });
  }
  if (!res.ok || !res.body) {
    const j = (await res.json().catch(() => null)) as { error?: string } | null;
    return on({ t: "error", d: j?.error ?? `${name} couldn't answer. Try again.` });
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let finished = false;
  const line = (raw: string) => {
    if (!raw.trim()) return;
    const e = JSON.parse(raw) as TravisEvent;
    if (e.t === "done" || e.t === "error") finished = true;
    on(e);
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(line);
    }
    line(buffer);
  } catch {
    // fall through to the message below
  }
  if (!finished) on({ t: "error", d: `The connection dropped before ${name} finished. Try again.` });
}
