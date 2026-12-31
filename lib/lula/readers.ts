// Each browser adds only its own subject points and book finishes. Two devices can start at the same
// total and both earn points. Replaying a save adds nothing a second time.
type Counts = Record<string, number>;
export type Readers = Record<string, Counts>;
const map = (v: unknown) => v && typeof v === "object" && !Array.isArray(v) ? Object.entries(v) : [];

export function cleanReaders(value: unknown): Readers {
  const out: Readers = {};
  for (const [id, counts] of map(value).slice(0, 64)) {
    if (!/^[a-f0-9-]{36}$/.test(id)) continue;
    const row: Counts = {};
    for (const [key, n] of map(counts).slice(0, 128)) {
      if (!/^(points|paid|math|science|mind|talk|(?:me|sprig):[a-z0-9-]{1,32})$/.test(key)) continue;
      if (typeof n === "number" && Number.isSafeInteger(n) && n > 0) row[key] = Math.min(n, 1000000);
    }
    if (Object.keys(row).length) out[id] = row;
  }
  return out;
}

// Preserve older saves: totals before per-device tracking are shared history.
// Add the missing part of each device's contribution to each side, then
// retain the higher result, as for other LULA progress.
export function mergeReaders(a: Readers = {}, b: Readers = {}) {
  const readers: Readers = {};
  const left: Counts = {}, right: Counts = {};
  for (const id of [...new Set([...Object.keys(b), ...Object.keys(a)])].slice(0, 64)) {
    const x = a[id] ?? {}, y = b[id] ?? {};
    const row = readers[id] = { ...x };
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const delta = (x[key] ?? 0) - (y[key] ?? 0);
      row[key] = Math.max(x[key] ?? 0, y[key] ?? 0);
      const keys = key.includes(":") ? [key, "plays"] : [key];
      for (const k of keys) {
        left[k] = (left[k] ?? 0) + Math.max(0, -delta);
        right[k] = (right[k] ?? 0) + Math.max(0, delta);
      }
    }
  }
  const total = (key: string, x = 0, y = 0) => Math.max(x + (left[key] ?? 0), y + (right[key] ?? 0));
  // A fresh browser must not turn planet points above the account's wallet
  // limit into spendable points. Add only rewards the account hasn't seen.
  return { readers, total, unpaid: right.paid ?? 0 };
}
