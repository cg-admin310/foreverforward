import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrgAccess } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { AuthFrame } from "@/components/network/auth-frame";
import { SignOutLink } from "@/components/network/sign-out-link";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Almost there" };

/** "jane@gmail.com" -> "j***@gmail.com". Null when there's nothing usable. */
function maskEmail(email: string | null | undefined): string | null {
  const at = email?.indexOf("@") ?? -1;
  if (!email || at < 1 || at === email.length - 1) return null;
  return `${email[0]}***${email.slice(at)}`;
}

/** Where a member lands while they wait for approval, or if access was turned off. */
export default async function WaitingPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ guardian?: string }>;
}) {
  const [{ org: slug }, query] = await Promise.all([params, searchParams]);
  // Set by sign-up when the consent email couldn't be sent.
  const notEmailed = query.guardian === "not_emailed";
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
  const guardianAgreed = consent?.status === "confirmed";
  const paused = access.status === "active" && org.status !== "active";
  // Waiting on someone else's yes: offer a reload, so a teen whose parent just
  // agreed (or who an admin just approved) can get in.
  const canCheckAgain = pending && consent?.status !== "declined";
  const guardianWho = maskEmail(consent?.guardian_email as string | null | undefined) ?? "your parent or guardian";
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
      : notEmailed
        ? `We couldn't send the email to ${guardianWho} just now. Ask ${org.name} to text your parent the link, send the email again, or give you a paper consent form.`
        : `We emailed ${guardianWho} to ask if it's OK for you to join ${org.name}. When they say yes, we'll email you too. You can close this page.`
    : pending
    ? `${guardianAgreed ? "Your parent or guardian said yes. " : ""}${org.name} approves each new member. You'll be able to get in as soon as an admin approves you. Nothing else to do for now.`
    : paused
      ? `${org.name}'s member site is paused right now. Your account and progress are safe.`
      : `An admin at ${org.name} has turned off your access. Your account and progress are safe. Reach out to them to get back in.`;

  return (
    <AuthFrame org={org} title={title}>
      <p className="text-[15px] leading-relaxed text-[#26345F]">{message}</p>
      {guardianWait && consent.status !== "declined" && !notEmailed && (
        <p className="mt-3 text-sm leading-relaxed text-[#5B6785]">
          If the email didn&apos;t arrive, ask them to check their spam folder, or ask {org.name} to text them the link or give you a paper consent form.
        </p>
      )}
      {canCheckAgain && (
        <p className="mt-6">
          {/* A plain link, so the page loads fresh from the server. */}
          <a
            href={orgPath(slug, "waiting")}
            className="inline-flex min-h-11 items-center rounded-lg border border-[#C2CADD] bg-white ff-light px-5 font-semibold text-[var(--org-ink)] hover:border-[var(--org-ink)]"
          >
            Check again
          </a>
        </p>
      )}
      {org.contact_email && (
        <p className="mt-4 text-[15px] text-[#26345F]">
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
