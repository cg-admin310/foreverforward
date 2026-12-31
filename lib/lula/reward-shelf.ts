import "server-only";
// Reads the reward shelves. Empty, not an error, before migration 039 is run.

import { createAdminClient } from "@/lib/supabase/admin";
import type { Reward } from "./rewards";
import { getLulaPlayer } from "./server";
import { SAMPLE } from "./sample/mode";
import { sampleShelves } from "./sample/store";
import { inSide, type School, type Side } from "./school";
import { MEDIA } from "./tutors";

const LINK_SECS = 4 * 3600;
export async function photoLinks(paths: (string | null)[]): Promise<Map<string, string>> {
  const list = paths.filter((p): p is string => !!p);
  if (!list.length) return new Map();
  // The test database keeps no photos, so it points at the sample pictures.
  if (SAMPLE) return new Map(list.map((p) => [p, p]));
  const { data } = await createAdminClient().storage.from(MEDIA).createSignedUrls(list, LINK_SECS);
  return new Map((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

/** What's in stock right now for one school, or one whole side of LULA, cheapest first. */
export async function getShelves(school: School | Side): Promise<Reward[]> {
  if (SAMPLE && !(await getLulaPlayer())) return sampleShelves(school);
  const { data } = await createAdminClient().from("lula_rewards").select("id, title, about, kind, points, schools, wear, digital, ships, pickup, each:per_kid, at:created_at, photo_path, partner:lula_partners(name, show_name), stock:lula_stock(size, qty)").eq("status", "open").order("points").limit(300);
  const rows = ((data ?? []) as unknown as (Omit<Reward, "from" | "photo" | "sizes" | "left"> & { photo_path: string | null; partner: { name: string; show_name: boolean } | null; stock: { size: string; qty: number }[] })[]).filter((r) => (school === "teen" || school === "little" ? inSide(r.schools, school) : r.schools.includes(school)));
  const links = await photoLinks(rows.map((r) => r.photo_path));
  return rows
    .map(({ photo_path, partner, stock, ...r }) => ({ ...r, from: partner?.show_name ? partner.name : null, photo: links.get(photo_path ?? "") ?? null, sizes: stock.filter((s) => s.qty > 0).map((s) => s.size), left: stock.reduce((n, s) => n + s.qty, 0) }))
    .filter((r) => r.left > 0);
}
