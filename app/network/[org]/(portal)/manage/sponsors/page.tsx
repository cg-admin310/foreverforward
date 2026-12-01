import type { Metadata } from "next";
import { requireOrgAdmin } from "@/lib/network/access";
import { getSponsors } from "@/lib/actions/network/sponsors";
import { signatureFontVars } from "@/lib/network/fonts";
import { SponsorsManager } from "@/components/network/sponsors-manager";
import { Notice, PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Sponsors" };

export default async function SponsorsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgAdmin(slug);
  const res = await getSponsors(access.org.id);
  return (
    <>
      <PageHeader
        title="Sponsors"
        description={
          access.org.is_host
            ? "The businesses and partners that sponsor Forever Forward courses, and the chapter each one presents."
            : "The businesses and partners that sponsor your courses. Each gets a page in the courses you place them in."
        }
      />
      {res.success && res.data ? (
        <SponsorsManager orgId={access.org.id} data={res.data} fontVars={signatureFontVars} />
      ) : (
        <Notice tone="bad">{res.error ?? "Could not load sponsors."}</Notice>
      )}
    </>
  );
}
