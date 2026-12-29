import Image from "next/image";
import { CONTACT_INFO } from "@/lib/constants";
import { LEGAL_NAME } from "@/lib/email/donations";
import { PrintButton } from "./print-button";

/** One letter-size page on Forever Forward letterhead. */
export function Sheet({ title, test, children }: { title: string; test: boolean; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#ECEFF7] ff-light py-8 text-[#0F1E45] print:bg-white print:py-0">
      <article className="mx-auto max-w-[8.5in] bg-white px-10 py-10 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-[#F2A93B] pb-5">
          <div>
            <p className="text-lg font-bold">{LEGAL_NAME}</p>
            <p className="text-sm">{CONTACT_INFO.address}</p>
            <p className="text-sm">EIN {CONTACT_INFO.ein} · {CONTACT_INFO.email}</p>
          </div>
          <Image src="/images/brand/ff-logo-horizontal-light-bg.svg" alt="" width={171} height={40} unoptimized className="h-10 w-auto" />
        </header>
        <h1 className="mt-7 text-2xl font-bold">{title}</h1>
        {test && <p className="mt-3 border-2 border-[#A33A2A] p-3 font-bold text-[#A33A2A]">TEST. No money moved. This is not a tax receipt.</p>}
        {children}
      </article>
      <div className="mt-6 text-center print:hidden"><PrintButton /></div>
    </main>
  );
}
