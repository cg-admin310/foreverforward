import type { ReactNode } from "react";

/** The heading, problem note and empty note shared by the staff record pages. */
export function RecordPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E45]">{title}</h1>
        <p className="mt-1 max-w-3xl text-[var(--ff-muted)]">{intro}</p>
      </div>
      {children}
    </div>
  );
}

export function RecordError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
      {children}
    </p>
  );
}

export function RecordEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="ff-light rounded-xl border border-[#CBD2E3] bg-white p-10 text-center">
      <p className="font-medium text-[#0F1E45]">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-[var(--ff-subtle)]">{children}</p>}
    </div>
  );
}

export const recordCard = "ff-light rounded-xl border border-[#CBD2E3] bg-white";
export const recordTag = "inline-flex rounded-full bg-[#E8EEFB] px-2 py-0.5 text-xs font-medium text-[var(--ff-secondary)]";
