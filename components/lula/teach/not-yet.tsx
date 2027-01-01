import Link from "next/link";

/** A studio page that opens later, with what gets it open. Better than sending them back without a word. */
export function NotYet({ title, line, href = "/lula/studio/me", button = "Set up my page" }: { title: string; line: string; href?: string; button?: string }) {
  return (
    <section className="max-w-2xl rounded-3xl bg-[var(--panel)] p-6 sm:p-8">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <p className="mt-2 text-lg leading-relaxed text-[var(--soft)]">{line}</p>
      <Link href={href} className="lula-btn mt-6">
        {button}
      </Link>
    </section>
  );
}
