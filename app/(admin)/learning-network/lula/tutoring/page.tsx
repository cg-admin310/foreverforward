import { redirect } from "next/navigation";
import { loadFund } from "@/lib/actions/lula-fund";
import { TutoringDesk } from "./desk";

export const metadata = { title: "Lula tutoring" };

export default async function LulaTutoringPage() {
  const data = await loadFund();
  if (!data) redirect("/dashboard");
  return <TutoringDesk d={data} />;
}
