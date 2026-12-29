/** The slab across the top of a Lula page, with a sash in that page's color. */
export function LulaTop({ title, color = "#FF4D3D", children }: { title: React.ReactNode; color?: string; children?: React.ReactNode }) {
  return (
    <div className="lula-top" style={{ "--sash": color } as React.CSSProperties}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h1 className="lula-shout text-5xl sm:text-7xl">{title}</h1>
        {children && <div className="lula-top-text mt-4 max-w-xl text-lg">{children}</div>}
      </div>
    </div>
  );
}
