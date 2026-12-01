import type { Metadata } from "next";
import { getOrgAccess } from "@/lib/network/access";
import { AuthFrame } from "@/components/network/auth-frame";
import { ResetPasswordForm } from "@/components/network/password-forms";

export const metadata: Metadata = { title: "Set your password" };

/** Where password reset links and member invites land. */
export default async function ResetPasswordPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const { org } = await getOrgAccess(slug);
  return (
    <AuthFrame org={org} title="Set your password" lead={`Choose a password for your ${org.name} account.`}>
      <ResetPasswordForm orgSlug={org.slug} />
    </AuthFrame>
  );
}
