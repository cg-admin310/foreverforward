/** The slab across the top of a LULA page. */
export function LulaTop({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="lula-top">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h1 className="lula-shout text-5xl sm:text-7xl">{title}</h1>
        {children && <div className="mt-4 max-w-xl text-lg font-medium leading-relaxed sm:text-xl">{children}</div>}
      </div>
    </div>
  );
}
