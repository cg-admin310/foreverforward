import { v4 as uuidv4 } from "uuid";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import { canReplyIn, POST_FILE_PATH, POST_FILES } from "@/lib/network/constants";
import { readyToSave } from "@/lib/uploads";

export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * POST multipart/form-data { orgId, file }
 * Any active member of the org can attach a file (wall posts, logos, covers).
 * A file for a post (`use: "post"`) lands in the private "network-posts" place, and only people in the
 * group can open it, through the site. Logos and covers land in the public "network" bucket, because
 * they show on public pages. Either way: the org's folder, a folder for the member who sent it, a random name.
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
  // On LULA, kids can never put up a picture or a file.
  if (!access || !canReplyIn(access.org.slug, access.canTeach)) return Response.json({ error: "You don't have access to do that." }, { status: 403 });
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "That file is over 4 MB. Try a smaller one." }, { status: 413 });
  }

  const found = await readyToSave(Buffer.from(await file.arrayBuffer()));
  if (!found.ok) return Response.json({ error: found.error }, { status: 400 });
  const path = `${orgId}/${access.viewer.member.id}/${uuidv4()}.${found.ext}`;
  const db = createAdminClient();
  const put = (bucket: string) => db.storage.from(bucket).upload(path, found.bytes, { contentType: found.type, cacheControl: "3600", upsert: false });
  const forPost = form.get("use") === "post";
  let { error } = await put(forPost ? POST_FILES : "network");
  let hidden = forPost && !error;
  // Until database file 057 is run there is no private place yet, so the file goes where it always did.
  if (forPost && error && /bucket/i.test(error.message)) {
    ({ error } = await put("network"));
    hidden = false;
  }
  if (error) {
    const unsupported = /mime|type/i.test(error.message);
    return Response.json(
      { error: unsupported ? "That kind of file isn't supported. Try an image, PDF, or Office file." : error.message },
      { status: 400 }
    );
  }
  const url = hidden ? `${POST_FILE_PATH}${path}` : db.storage.from("network").getPublicUrl(path).data.publicUrl;
  return Response.json({ url, name: file.name.slice(0, 120), type: found.type });
}
