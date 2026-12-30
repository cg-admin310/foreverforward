// Small lists kept on this device only: maps, comics and test results. They are
// never sent anywhere, so nobody else can read what a kid typed.

export function deviceList<T>(key: string, ok: (v: unknown) => v is T, most: number) {
  let now: T[] | null = null;
  const NONE: T[] = [];
  const listeners = new Set<() => void>();
  const get = (): T[] => {
    if (now) return now;
    try {
      const kept: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      now = Array.isArray(kept) ? kept.filter(ok).slice(0, most) : NONE;
    } catch {
      now = NONE;
    }
    return now;
  };
  return {
    get,
    none: () => NONE,
    subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
    set: (v: T[]) => {
      now = v.slice(0, most);
      try {
        localStorage.setItem(key, JSON.stringify(now));
      } catch {
        // Full or private storage: it lasts until the tab closes.
      }
      listeners.forEach((l) => l());
    },
  };
}
