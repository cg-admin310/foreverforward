// A file attached to a post in a Learning Network group. The files sit in a
// private place. This checks that whoever asks is in that group, then sends
// them to a link that works for two minutes.

import { authorizeOrg } from "@/lib/network/access";
import { POST_FILES } from "@/lib/network/constants";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME = /^[\w-]+\.\w+$/;

export async function GET(_req: Request, { params }: { params: Promise<{ org: string; member: string; name: string }> }) {
  const { org, member, name } = await params;
  if (!ID.test(org) || !ID.test(member) || !NAME.test(name)) return new Response("Not found.", { status: 404 });
  // Someone outside the group gets the same answer as for a file that isn't there.
  if (!(await authorizeOrg(org, "member"))) return new Response("Not found.", { status: 404 });
  const { data, error } = await createAdminClient().storage.from(POST_FILES).createSignedUrl(`${org}/${member}/${name}`, 120);
  if (error || !data?.signedUrl) return new Response("Not found.", { status: 404 });
  return new Response(null, { status: 307, headers: { Location: data.signedUrl, "Cache-Control": "private, no-store" } });
}
