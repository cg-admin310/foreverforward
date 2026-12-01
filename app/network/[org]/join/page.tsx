import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrgAccess } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { AuthFrame } from "@/components/network/auth-frame";
import { AuthCard, JoinAsExisting } from "@/components/network/auth-card";
import { Notice } from "@/components/network/ui";

export const metadata: Metadata = { title: "Join" };

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { org: slug } = await params;
  // A class join link (?code=FF-XXXX): the class route remembers the code and
  // brings people back here, or straight into the class if they're members.
  const { code } = await searchParams;
  if (code && /^[A-Za-z0-9-]{3,20}$/.test(code.trim())) redirect(orgPath(slug, `class/${encodeURIComponent(code.trim())}`));
  const access = await getOrgAccess(slug);
  const { org, viewer } = access;
  if (access.isActive) redirect(orgPath(slug, "home"));
  if (viewer && access.status) redirect(orgPath(slug, "waiting"));

  return (
    <AuthFrame
      org={org}
      title={`Join ${org.name}`}
      lead={viewer ? undefined : "Create your account to get your courses, the member wall, and the calendar."}
    >
      {org.status !== "active" ? (
        <Notice tone="warn">{org.name} isn&apos;t accepting new members right now.</Notice>
      ) : viewer ? (
        <JoinAsExisting org={{ slug: org.slug, name: org.name }} name={viewer.member.full_name || viewer.member.email} />
      ) : (
        <AuthCard mode="join" org={{ slug: org.slug, name: org.name, join_mode: org.join_mode }} />
      )}
    </AuthFrame>
  );
}
