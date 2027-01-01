// Where a parent or guardian lands from the consent email. The token in the
// link is the only key, so this page shows as little as it can: the teen's
// first name and the org.

import type { Metadata } from "next";
import { getGuardianRequest } from "@/lib/actions/network/membership";
import { GuardianDecision } from "@/components/network/guardian-decision";
import { Notice } from "@/components/network/ui";
import { CONTACT_INFO } from "@/lib/constants";
import { isLulaOrg } from "@/lib/lula/school";
import { siteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "A request from your teen", robots: { index: false } };

export default async function GuardianPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const req = await getGuardianRequest(token);
  // Whether the org runs headset practice, so the guardian knows it's part of what they agree to.
  const { data: xrOrg } = req
    ? await createAdminClient().from("net_orgs").select("xr_enabled").eq("slug", req.orgSlug).maybeSingle()
    : { data: null };
  const lula = !!req && isLulaOrg(req.orgSlug);
  const headsets = !!xrOrg?.xr_enabled;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-16">
      <p className="mb-6 text-sm font-semibold text-[var(--ff-muted)]">Forever Forward Learning Network</p>
      <section className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-9">
        {!req ? (
          <Notice tone="warn">This link isn&apos;t valid. If you got it in an email, check that you copied all of it.</Notice>
        ) : req.status !== "waiting" ? (
          <Notice tone={req.status === "confirmed" ? "good" : "warn"}>
            {req.status === "confirmed"
              ? req.orgApproves
                ? `You said yes. Thank you. ${req.orgName} approves each new member, so ${req.memberFirstName} can get in as soon as they do.`
                : `You said yes. Thank you. ${req.memberFirstName} can sign in to ${req.orgName} now.`
              : `You said no, so ${req.memberFirstName}'s request won't go through. If that was a mistake, contact ${req.orgName}.`}
          </Notice>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight">
              {req.memberFirstName} would like to join {req.orgName}
            </h1>
            <div className="mt-4 space-y-3 text-[16px] leading-relaxed text-[#26345F]">
              <p>Hi {req.guardianName}. {req.memberFirstName} listed you as their parent or guardian. Because they&apos;re under 18, they need your OK first.</p>
              {lula ? (
                <>
                  <p>
                    LULA is Forever Forward&apos;s learning world for kindergarten through high school. Kids can play most of it without an account. For classes with educators, saved
                    points and playing with friends, a parent or guardian sets up their own account first. Use the email address we wrote to you at, and
                    you&apos;ll see {req.memberFirstName} waiting there for your yes.
                  </p>
                  <p>Playing with friends and talking out loud stay off until you switch them on. {req.memberFirstName}&apos;s educators can see their course progress and quiz answers, so they can help.</p>
                </>
              ) : (
                <>
                  <p>
                    On {req.orgName}&apos;s member site, members take free courses on technology and life skills, see the group&apos;s
                    calendar, and post on a members-only wall that the group&apos;s leaders can moderate and members can report.
                    Other members see only a first name and last initial, on the wall, leaderboards and certificates.
                  </p>
                  <p>
                    What {req.orgName}&apos;s leaders can see: {req.memberFirstName}&apos;s course progress and quiz answers, so they
                    can help. {req.memberFirstName}&apos;s journal is private to them. Lessons can be reworded by AI to match how{" "}
                    {req.memberFirstName} learns; the facts and the lesson stay the same.
                  </p>
                </>
              )}
              {headsets && (
                <p>
                  {req.orgName} also runs headset practice: a virtual data center on a VR headset, played in a clear space the
                  instructor sets up. {req.memberFirstName} signs a short safety agreement before using one, and your OK here
                  covers headset practice too. While they play, the instructor can watch the virtual lab on screen, as{" "}
                  {req.memberFirstName} sees it. Their room and camera are never sent, and nothing is recorded.
                </p>
              )}
              <p>
                You can change your mind later by contacting {req.orgName}, and you can ask us to delete{" "}
                {req.memberFirstName}&apos;s account at any time by emailing{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className="font-semibold underline underline-offset-2">
                  {CONTACT_INFO.email}
                </a>
                .
              </p>
              <p className="text-[15px] text-[#4A5677]">
                By saying yes, you agree to our{" "}
                <a href={siteUrl("/terms")} className="font-semibold text-[#0F1E45] underline underline-offset-2">
                  Terms of Use
                </a>{" "}
                and{" "}
                <a href={siteUrl("/privacy")} className="font-semibold text-[#0F1E45] underline underline-offset-2">
                  Privacy Policy
                </a>{" "}
                for {req.memberFirstName}.
              </p>
            </div>
            <div className="mt-7">
              <GuardianDecision token={token} firstName={req.memberFirstName} orgName={req.orgName} setUpAt={lula ? "/lula/family" : undefined} />
            </div>
          </>
        )}
      </section>
    </main>
  );
}
