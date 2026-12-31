import { redirect } from "next/navigation";
import { loadGameReview } from "@/lib/actions/lula-games";
import { loadFamilies } from "@/lib/actions/lula-family";
import { loadReports } from "@/lib/actions/lula-safety";
import { loadReview } from "@/lib/actions/lula-tutors";
import { LulaReview } from "./review";

export const metadata = { title: "LULA" };

export default async function LulaReviewPage() {
  const [data, games, reports, families] = await Promise.all([loadReview(), loadGameReview(), loadReports(), loadFamilies()]);
  if (!data) redirect("/dashboard");
  return <LulaReview {...data} games={games} reports={reports} families={families} />;
}
