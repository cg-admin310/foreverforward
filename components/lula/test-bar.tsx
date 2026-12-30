"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { resetSample } from "@/lib/actions/lula-sample";
import { updateLula } from "@/lib/lula/progress";

/** Only in test mode. Says nothing here is real, and gets you to every side of it. */
export function TestBar({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const b = "min-h-11 rounded-lg bg-[#0b1230] px-3.5 font-bold !text-white";
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 bg-[#ffb92e] px-4 py-2 text-[#0b1230]">
      <p className="font-bold">Test mode. These rewards and educators aren&apos;t real.</p>
      <button type="button" className={b} onClick={() => updateLula((s) => ({ ...s, credits: s.credits + 1000 }))}>
        Add 1,000 points
      </button>
      <button
        type="button"
        className={b}
        onClick={() => {
          document.cookie = `lula_sample_in=${signedIn ? 0 : 1}; path=/lula; samesite=lax`;
          router.refresh();
        }}
      >
        {signedIn ? "Pretend to sign out" : "Pretend to sign in"}
      </button>
      <Link href="/lula/rewards" className={`${b} inline-flex items-center`}>Teen</Link>
      <Link href="/lula/little/rewards" className={`${b} inline-flex items-center`}>Littles</Link>
      <Link href="/lula/test" className={`${b} inline-flex items-center`}>Grown-up and staff</Link>
      <Link href="/get-involved/give-products" className={`${b} inline-flex items-center`}>Company</Link>
      <button
        type="button"
        className="min-h-11 px-2 font-bold underline underline-offset-4"
        onClick={async () => {
          await resetSample();
          updateLula((s) => ({ ...s, held: 0 }));
          router.refresh();
        }}
      >
        Start over
      </button>
    </div>
  );
}
