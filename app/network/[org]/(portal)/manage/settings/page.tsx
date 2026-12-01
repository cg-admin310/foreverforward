import type { Metadata } from "next";
import { requireOrgAdmin } from "@/lib/network/access";
import { SettingsForm } from "@/components/network/settings-form";
import { PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Site & branding" };

export default async function SettingsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgAdmin(slug);
  return (
    <>
      <PageHeader
        title="Site & branding"
        description="Your name, colors, and logo show on your landing page, your sign-up window, and everywhere members go."
      />
      <SettingsForm key={access.org.updated_at} org={access.org} />
    </>
  );
}
