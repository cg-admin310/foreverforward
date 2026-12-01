import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrgAccess } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { AuthFrame } from "@/components/network/auth-frame";
import { AuthCard } from "@/components/network/auth-card";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await getOrgAccess(slug);
  const { org } = access;
  if (access.isActive) redirect(orgPath(slug, "home"));
  // Signed in to the network, but not part of this org yet.
  if (access.viewer) redirect(orgPath(slug, access.status ? "waiting" : "join"));

  return (
    <AuthFrame org={org} title="Sign in" lead={`Welcome back to ${org.name}.`}>
      <AuthCard mode="sign-in" org={{ slug: org.slug, name: org.name, join_mode: org.join_mode }} />
    </AuthFrame>
  );
}
