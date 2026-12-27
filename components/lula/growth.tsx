/** A score before and after, on one bar. */
export function Bar({ label, before, after }: { label: string; before: number; after: number }) {
  const up = after - before;
  return (
    <div>
      <p className="font-semibold">
        {label}: {before} to {after} out of 100{" "}
        <strong className="text-[var(--gold)]">
          ({up >= 0 ? "up" : "down"} {Math.abs(up)})
        </strong>
      </p>
      <div className="relative mt-1.5 h-4 rounded-full bg-[var(--deep)]" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--gold)]" style={{ width: `${Math.max(before, after)}%` }} />
        <span className="absolute inset-y-0 left-0 rounded-full bg-[#6F9BFF]" style={{ width: `${Math.min(before, after)}%` }} />
      </div>
    </div>
  );
}
