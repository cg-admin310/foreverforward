import { requireOrgMember } from "@/lib/network/access";
import { OrgShell } from "@/components/network/org-shell";

export default async function PortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ org: string }>;
}) {
  const { org: slug } = await params;
  const access = await requireOrgMember(slug);
  const { org, viewer } = access;
  return (
    <OrgShell
      org={{ slug: org.slug, name: org.name, logo_url: org.logo_url }}
      memberName={viewer.member.full_name || viewer.member.email}
      canTeach={access.canTeach}
    >
      {children}
    </OrgShell>
  );
}
