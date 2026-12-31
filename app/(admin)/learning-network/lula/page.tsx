import { redirect } from "next/navigation";
import { loadGameReview } from "@/lib/actions/lula-games";
import { loadFamilies } from "@/lib/actions/lula-family";
import { loadOpen } from "@/lib/actions/lula-open";
import { loadReports } from "@/lib/actions/lula-safety";
import { loadReview } from "@/lib/actions/lula-tutors";
import { LulaReview } from "./review";

export const metadata = { title: "LULA" };

export default async function LulaReviewPage() {
  const [data, games, reports, families, open] = await Promise.all([loadReview(), loadGameReview(), loadReports(), loadFamilies(), loadOpen()]);
  if (!data) redirect("/dashboard");
  return <LulaReview {...data} games={games} reports={reports} families={families} open={open} />;
}
