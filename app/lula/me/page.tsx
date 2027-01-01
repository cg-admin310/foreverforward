import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestPlayer } from "@/components/lula/guest-player";
import { MyPage } from "@/components/lula/my-page";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { kidProgress } from "@/lib/lula/tutoring";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "My page on LULA", robots: { index: false } };

export default async function MePage() {
  const player = await getLulaPlayer();
  if (!player) {
    if ((await getSchool()) === "elementary") redirect("/lula/sign-in");
    return <GuestPlayer />;
  }
  // Staff and educators aren't in a school, so there's nothing to track.
  if (!player.school) redirect("/lula");
  const { classes } = await kidProgress(createAdminClient(), player.memberId);
  // Titles and scores only. The answers they missed are for their tutor.
  return <MyPage made={!!player.save?.made} seen={!!player.save?.done.includes("first-look")} band={player.school !== "elementary" ? "teen" : (player.grade ?? 0) >= 3 ? "g35" : "k2"} classes={classes.map(({ title, before, after, percent, done }) => ({ title, before, after, percent, done }))} />;
}
