// A client's private page, opened from the link in an email. No account.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClientHome } from "@/components/travis/client/desk";
import { AdultGate } from "@/components/travis/client/gates";
import { LinkButton, Panel, networkTokens } from "@/components/network/ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { chatHistory } from "@/lib/travis/chat";
import { currentClient, loadDesk, openLink } from "@/lib/travis/client";
import { travisEnabled } from "@/lib/travis/run";

export const metadata: Metadata = { title: "Your page", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MyPage() {
  const db = createAdminClient();
  const link = await openLink(db);
  const client = link?.adult ? await currentClient("link", db) : null;
  const [desk, messages] = client ? await Promise.all([loadDesk(db, client), chatHistory(db, client)]) : [null, []];

  return (
    <div className="min-h-screen bg-[#F5F7FC] text-[#0F1E45] ff-light" style={networkTokens}>
      <a href="#main" className="skip-link">Skip to main content</a>
      <header className="bg-[#0F1E45] ff-dark">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Forever Forward home">
            <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={171} height={40} className="h-8 w-auto" />
          </Link>
          <a href="mailto:hello@4everforward.net" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#D6DCEC] hover:text-white">Email us</a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-8 outline-none sm:px-6 sm:py-10">
        {desk ? (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Hi, {desk.firstName}.</h1>
            <p className="mb-7 mt-1 text-[var(--ff-muted)]">{desk.caseManager ? `Your case manager is ${desk.caseManager}.` : "Glad you're here."}</p>
            <ClientHome via="link" initial={desk} messages={messages} chatOn={travisEnabled()} />
          </>
        ) : link ? (
          <AdultGate />
        ) : (
          <Panel className="mx-auto max-w-lg p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">Open the link in your email.</h1>
            <p className="mt-2 text-[var(--ff-muted)]">
              Your page closes after a while to keep it private. The link in your last email from us opens it again. If the link has expired, ask for a new one and we&apos;ll send it.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/get-started?for=me">Send me a new link</LinkButton>
              <LinkButton href="/contact" variant="outline">Contact us</LinkButton>
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}
