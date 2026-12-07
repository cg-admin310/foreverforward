import type { Metadata } from "next";
import { requireOrgTeacher } from "@/lib/network/access";
import { xrEnabled } from "@/lib/network/xr";
import { OrgHeadsets } from "@/components/network/xr/org-headsets";
import { EmptyState, PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Headsets" };

/** The org's Quest headsets for XR practice: pair, rename, remove, and see who has each one. Admins and instructors. */
export default async function HeadsetsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  return (
    <>
      <PageHeader
        title="Headsets"
        description="Pair each headset here once. Then give it to a learner from the Headsets tab in their class."
      />
      {xrEnabled(access.org) ? (
        <OrgHeadsets orgId={access.org.id} orgSlug={slug} />
      ) : (
        <EmptyState
          title="Headsets aren't turned on for this organization yet"
          body="Forever Forward staff switch it on for an organization once its instructors are trained and have headsets."
        />
      )}
    </>
  );
}
