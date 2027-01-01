import "server-only";
// Documents are checked by Cloudmersive's free plan: 600 files a month, one at
// a time. Photos never go there, and neither does the file's own name.
// Needs CLOUDMERSIVE_API_KEY. Without one, documents only get the checks in
// lib/uploads.ts.

const URL = "https://api.cloudmersive.com/virus/scan/file";

/** "off": no key is set. "unsure": the scanner didn't answer, so the file shouldn't be kept. */
export async function scanForViruses(bytes: Buffer, name: string): Promise<"clean" | "infected" | "unsure" | "off"> {
  const key = process.env.CLOUDMERSIVE_API_KEY;
  if (!key) {
    console.warn("Virus scan is off: CLOUDMERSIVE_API_KEY isn't set.");
    return "off";
  }
  for (let go = 0; go < 2; go++) {
    // The free plan takes one file at a time, so a second try waits its turn.
    if (go) await new Promise((r) => setTimeout(r, 1500));
    try {
      const form = new FormData();
      form.append("inputFile", new Blob([new Uint8Array(bytes)]), name);
      const res = await fetch(process.env.VIRUS_SCAN_TEST_URL || URL, { method: "POST", headers: { Apikey: key }, body: form, cache: "no-store", signal: AbortSignal.timeout(20_000) });
      if (res.ok) {
        const { CleanResult: clean } = (await res.json()) as { CleanResult?: unknown };
        if (clean === true) return "clean";
        if (clean === false) return "infected";
      }
      console.error("Virus scan answered", res.status);
    } catch (err) {
      console.error("Virus scan failed:", err instanceof Error ? err.message : err);
    }
  }
  return "unsure";
}
