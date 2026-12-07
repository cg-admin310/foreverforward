import type { Metadata } from "next";
import { requireOrgAdmin } from "@/lib/network/access";
import { listOrgMembers } from "@/lib/actions/network/membership";
import { MembersManager } from "@/components/network/members-manager";
import { PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgAdmin(slug);
  const res = await listOrgMembers(access.org.id);
  return (
    <>
      <PageHeader
        title="Members"
        description={
          access.org.join_mode === "approval"
            ? "New sign-ups wait here until you approve them."
            : "People join by invitation: add them here or to a class. You can turn any member off at any time."
        }
      />
      <MembersManager
        orgId={access.org.id}
        rows={res.data ?? []}
        meId={access.viewer.member.id}
        joinMode={access.org.join_mode}
      />
    </>
  );
}
