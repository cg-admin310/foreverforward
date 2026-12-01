// Where a parent or guardian lands from the consent email. The token in the
// link is the only key, so this page shows as little as it can: the teen's
// first name and the org.

import type { Metadata } from "next";
import { getGuardianRequest } from "@/lib/actions/network/membership";
import { GuardianDecision } from "@/components/network/guardian-decision";
import { Notice } from "@/components/network/ui";

export const metadata: Metadata = { title: "A request from your teen", robots: { index: false } };

export default async function GuardianPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const req = await getGuardianRequest(token);
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-16">
      <p className="mb-6 text-sm font-semibold text-[var(--ff-muted)]">Forever Forward Learning Network</p>
      <section className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-9">
        {!req ? (
          <Notice tone="warn">This link isn&apos;t valid. If you got it in an email, check that you copied all of it.</Notice>
        ) : req.status !== "waiting" ? (
          <Notice tone={req.status === "confirmed" ? "good" : "warn"}>
            {req.status === "confirmed"
              ? `You already said yes. Thank you. If ${req.orgName} approves each new member, ${req.memberFirstName} can get in once they do.`
              : `You already said no. ${req.memberFirstName}'s request won't go through. If that was a mistake, contact ${req.orgName}.`}
          </Notice>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight">
              {req.memberFirstName} would like to join {req.orgName}
            </h1>
            <div className="mt-4 space-y-3 text-[16px] leading-relaxed text-[#26345F]">
              <p>Hi {req.guardianName}. {req.memberFirstName} listed you as their parent or guardian. Because they&apos;re under 18, they need your OK first.</p>
              <p>
                On {req.orgName}&apos;s member site, members take free courses on technology and life skills, see the group&apos;s
                calendar, and post on a members-only wall that the group&apos;s leaders can moderate and members can report.
                Leaderboards and certificates show only a first name and last initial.
              </p>
              <p>You can change your mind later by contacting {req.orgName}.</p>
            </div>
            <div className="mt-7">
              <GuardianDecision token={token} firstName={req.memberFirstName} orgName={req.orgName} />
            </div>
          </>
        )}
      </section>
    </main>
  );
}
