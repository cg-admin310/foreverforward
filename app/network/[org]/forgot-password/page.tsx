import type { Metadata } from "next";
import { getOrgAccess } from "@/lib/network/access";
import { AuthFrame } from "@/components/network/auth-frame";
import { ForgotPasswordForm } from "@/components/network/password-forms";

export const metadata: Metadata = { title: "Forgot your password" };

export default async function ForgotPasswordPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const { org } = await getOrgAccess(slug);
  return (
    <AuthFrame org={org} title="Forgot your password?" lead="Enter your email and we'll send you a link to set a new one.">
      <ForgotPasswordForm orgSlug={org.slug} />
    </AuthFrame>
  );
}
