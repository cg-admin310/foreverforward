"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** For links that go nowhere and pages that break. It keeps kids inside LULA, on their own side. */
export function Lost({ title, line, again }: { title: string; line: string; again?: () => void }) {
  const little = usePathname().startsWith("/lula/little");
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-4xl flex-col items-center justify-center gap-8 px-4 py-16 text-center sm:flex-row sm:px-6 sm:text-left">
      <Image src="/images/lula/solo/pip.webp" alt="" width={420} height={420} unoptimized className="pip-hop h-44 w-44 object-contain sm:h-64 sm:w-64" />
      <div>
        <h1 className="lula-shout text-5xl sm:text-6xl">{title}</h1>
        <p className="mt-4 text-xl">{line}</p>
        <p className="mt-7 flex flex-wrap gap-3 max-sm:justify-center">
          {again && (
            <button type="button" className="lula-btn" onClick={again}>
              Try again
            </button>
          )}
          <Link href={little ? "/lula/little" : "/lula/base"} className={again ? "lula-btn lula-btn-quiet" : "lula-btn"}>
            {little ? "Back to Littles" : "Back to my base"}
          </Link>
        </p>
      </div>
    </div>
  );
}
