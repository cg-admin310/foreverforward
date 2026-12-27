import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStaffUser } from "@/lib/auth";
import { loadCase, loadCaseload } from "@/lib/actions/travis";
import { canUseTravis } from "@/lib/travis/cases";
import { TravisWorkspace } from "@/components/travis/workspace";

export const metadata: Metadata = { title: "Travis: your cases" };

export default async function TravisPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const staff = await getStaffUser();
  if (!canUseTravis(staff)) redirect("/dashboard");
  const { case: id } = await searchParams;
  const [list, one] = await Promise.all([loadCaseload(), id ? loadCase(id) : null]);
  const file = one?.success ? one.data.file : null;
  const chat = one?.success ? one.data : list.success ? list.data : { messages: [], actions: [] };

  return (
    <TravisWorkspace
      staffFirstName={(staff.full_name ?? "").split(" ")[0] || "there"}
      initialCases={list.success ? list.data.cases : []}
      initialDay={list.success ? list.data.day : { today: [], week: [], newIntakes: [], waitingIntakes: [], bookingOn: true }}
      initialFile={file}
      initialChat={{ messages: chat.messages, actions: chat.actions }}
    />
  );
}
