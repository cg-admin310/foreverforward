import { listOrgsForStaff } from "@/lib/actions/network/orgs";
import { NetworkAdmin } from "./network-admin";

export const dynamic = "force-dynamic";

export default async function LearningNetworkAdminPage() {
  const res = await listOrgsForStaff();
  return <NetworkAdmin orgs={res.data ?? []} error={res.success ? null : res.error ?? "Could not load organizations."} />;
}
