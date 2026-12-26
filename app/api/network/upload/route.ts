import { v4 as uuidv4 } from "uuid";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import { canReplyIn } from "@/lib/network/constants";

export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * POST multipart/form-data { orgId, file }
 * Any active member of the org can attach a file (wall posts, logos, covers).
 * Files land in the public "network" bucket under the org's folder with a
 * random name, and the response is the attachment to store on the post.
 */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Could not read the upload." }, { status: 400 });
  }
  const orgId = form.get("orgId");
  const file = form.get("file");
  if (typeof orgId !== "string" || !(file instanceof File)) {
    return Response.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  const access = await authorizeOrg(orgId, "member");
  // On Lula, kids can never put up a picture or a file.
  if (!access || !canReplyIn(access.org.slug, access.canTeach)) return Response.json({ error: "You don't have access to do that." }, { status: 403 });
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "That file is over 4 MB. Try a smaller one." }, { status: 413 });
  }

  const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
  const path = `${orgId}/${uuidv4()}.${ext || "bin"}`;
  const db = createAdminClient();
  const { error } = await db.storage
    .from("network")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type || "application/octet-stream",
      cacheControl: "3600",
      upsert: false,
    });
  if (error) {
    const unsupported = /mime|type/i.test(error.message);
    return Response.json(
      { error: unsupported ? "That kind of file isn't supported. Try an image, PDF, or Office file." : error.message },
      { status: 400 }
    );
  }
  const { data } = db.storage.from("network").getPublicUrl(path);
  return Response.json({ url: data.publicUrl, name: file.name.slice(0, 120), type: file.type });
}
