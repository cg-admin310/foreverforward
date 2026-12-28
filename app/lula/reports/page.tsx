import { Reports } from "@/components/lula/rewards/reports";
import { myReports } from "@/lib/actions/lula-rewards";
import { REPORT_POINTS } from "@/lib/lula/rewards";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/reports");

export default async function ReportsPage() {
  const [list, school, player] = await Promise.all([myReports(), getSchool(), getLulaPlayer()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">Read it. Report it.</h1>
      <p className="mb-9 mt-4 max-w-xl text-lg text-[var(--soft)]">Any book you finished. Answer three questions, and a real person at Forever Forward reads what you wrote. Each one we approve pays {REPORT_POINTS} points.</p>
      <Reports list={list} school={school ?? "middle"} canSend={player?.school !== null && player?.meet !== "account" && !!player} />
    </div>
  );
}
