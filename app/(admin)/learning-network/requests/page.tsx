import { listOrgRequests } from "@/lib/actions/network/org-requests";
import { RequestsReview } from "./requests-review";

export const dynamic = "force-dynamic";
export const metadata = { title: "Partner requests" };

/** Staff: organizations that asked to join the network. */
export default async function PartnerRequestsPage() {
  const res = await listOrgRequests();
  return <RequestsReview rows={res.data ?? []} error={res.success ? null : res.error ?? "Could not load requests."} />;
}
