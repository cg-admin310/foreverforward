import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrgAccess } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { AuthFrame } from "@/components/network/auth-frame";
import { SignOutLink } from "@/components/network/sign-out-link";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Almost there" };

/** Where a member lands while they wait for approval, or if access was turned off. */
export default async function WaitingPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await getOrgAccess(slug);
  const { org } = access;
  if (!access.viewer) redirect(orgPath(slug, "sign-in"));
  if (access.isActive) redirect(orgPath(slug, "home"));
  if (!access.status) redirect(orgPath(slug, "join"));

  const pending = access.status === "pending";
  // Teens may be waiting on a parent or guardian rather than an admin.
  const { data: consent } = pending
    ? await createAdminClient()
        .from("net_guardian_consents")
        .select("status, guardian_email")
        .eq("org_id", org.id)
        .eq("member_id", access.viewer.member.id)
        .maybeSingle()
    : { data: null };
  const guardianWait = consent && consent.status !== "confirmed";
  const paused = access.status === "active" && org.status !== "active";
  const title = guardianWait
    ? "Waiting for your parent or guardian"
    : pending
      ? "Your request is in"
      : paused
        ? "This site is paused"
        : "Your access is turned off";
  const message = guardianWait
    ? consent.status === "declined"
      ? `Your parent or guardian said no to joining ${org.name}. If that was a mistake, ask them to contact ${org.name}.`
      : `We emailed ${consent.guardian_email} to ask if it's OK for you to join ${org.name}. As soon as they agree, you can get in. If it didn't arrive, ask them to check their spam folder, or ask ${org.name} about a paper consent form.`
    : pending
    ? `${org.name} approves each new member. You'll be able to get in as soon as an admin approves you. Nothing else to do for now.`
    : paused
      ? `${org.name}'s member site is paused right now. Your account and progress are safe.`
      : `An admin at ${org.name} has turned off your access. Your account and progress are safe. Reach out to them to get back in.`;

  return (
    <AuthFrame org={org} title={title}>
      <p className="text-[15px] leading-relaxed text-[#3F3F3A]">{message}</p>
      {org.contact_email && (
        <p className="mt-4 text-[15px] text-[#3F3F3A]">
          Questions?{" "}
          <a className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline" href={`mailto:${org.contact_email}`}>
            {org.contact_email}
          </a>
        </p>
      )}
      <div className="mt-8">
        <SignOutLink to={orgPath(slug)} />
      </div>
    </AuthFrame>
  );
}
