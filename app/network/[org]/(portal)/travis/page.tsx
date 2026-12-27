import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOrgMember } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { LinkButton, Notice, PageHeader } from "@/components/network/ui";
import { ClientHome } from "@/components/travis/client/desk";
import { BirthDateGate } from "@/components/travis/client/gates";
import { orgPath } from "@/lib/network/constants";
import { chatHistory } from "@/lib/travis/chat";
import { currentClient, isAdult, loadDesk } from "@/lib/travis/client";
import { travisEnabled } from "@/lib/travis/run";

export const metadata: Metadata = { title: "My plan" };

export default async function MemberTravisPage({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ open?: string; ask?: string | string[] }> }) {
  const { org: slug } = await params;
  // Forever Forward's own participants. Partner organizations run their own cases.
  if (slug !== "forever-forward") notFound();
  const { viewer } = await requireOrgMember(slug);
  const { member } = viewer;

  if (!isAdult(member)) {
    return (
      <>
        <PageHeader title="My plan" />
        {member.date_of_birth ? (
          <div className="max-w-xl space-y-4">
            <Notice tone="warn">This page is for adults in our programs. Ask your instructor or a grown-up you trust. In a crisis, call or text 988.</Notice>
            <LinkButton href={orgPath(slug, "home")} variant="outline">
              Back home
            </LinkButton>
          </div>
        ) : (
          <BirthDateGate />
        )}
      </>
    );
  }

  const { open, ask } = await searchParams;
  const db = createAdminClient();
  const client = await currentClient("account", db);
  if (!client) notFound();
  const [desk, messages] = await Promise.all([loadDesk(db, client), chatHistory(db, client)]);
  return (
    <>
      <PageHeader title="My plan" description="Your intake, your time with your case manager and your next steps. Travis can help with any of it." />
      <ClientHome via="account" initial={desk} messages={messages} chatOn={travisEnabled()} open={open === "intake" || open === "book" ? open : undefined} ask={typeof ask === "string" ? ask.slice(0, 300) : undefined} />
    </>
  );
}
