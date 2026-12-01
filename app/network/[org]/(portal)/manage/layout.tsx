import { requireOrgTeacher } from "@/lib/network/access";
import { ManageNav } from "@/components/network/manage-nav";

export default async function ManageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ org: string }>;
}) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  return (
    <>
      <ManageNav slug={slug} isAdmin={access.isAdmin} />
      {children}
    </>
  );
}
