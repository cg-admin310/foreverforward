import type { Metadata } from "next";
import { UnsubscribeForm } from "./unsubscribe-form";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

const LISTS: Record<string, string> = {
  newsletter: "Forever Forward updates (classes, programs and events)",
  reminders: "weekly course reminders",
  lula: "the weekly LULA email",
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string; e?: string; t?: string }>;
}) {
  const { list = "", e = "", t = "" } = await searchParams;
  const what = LISTS[list];

  return (
    <>
      <section className="relative py-16 lg:py-20 bg-[#0F1E45] ff-dark">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Unsubscribe</h1>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" />
      </section>
      <section className="py-16 bg-[#F5F7FC] ff-light">
        <div className="max-w-xl mx-auto px-4 sm:px-6">
          <div className="bg-white ff-light rounded-xl p-8 border border-[#CBD2E3] shadow-sm">
            {what && e && t ? (
              <UnsubscribeForm list={list} email={e} token={t} what={what} />
            ) : (
              <p className="text-[var(--ff-muted)] leading-relaxed">
                This link isn&apos;t complete. Reply to any email from us with &ldquo;unsubscribe&rdquo; and we&apos;ll
                take you off by hand.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
