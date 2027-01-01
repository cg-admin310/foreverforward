import { redirect } from "next/navigation";
import { loadFamily } from "@/lib/actions/lula-family";
import { getLulaPlayer } from "@/lib/lula/server";

/** Their family, when a grown-up is signed in. A kid goes back to their own side. Null is a visitor. */
export async function grownUp() {
  const family = await loadFamily();
  if (family) {
    if (!family.verified) redirect("/lula/family");
    return family;
  }
  const school = (await getLulaPlayer())?.school;
  if (school) redirect(school === "elementary" ? "/lula/little/tracks" : school === "high" ? "/lula/tracks" : "/lula/base");
  return null;
}
