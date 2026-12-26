import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOrgMember } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { LinkButton, Notice, PageHeader } from "@/components/network/ui";
import { BirthDateGate, MemberDesk } from "@/components/travis/member-desk";
import { orgPath } from "@/lib/network/constants";
import { getIntake, isAdult } from "@/lib/travis/member";
import type { ChatMessage } from "@/lib/travis/types";

export const metadata: Metadata = { title: "Travis" };

export default async function MemberTravisPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  // Forever Forward's own participants. Partner organizations run their own cases.
  if (slug !== "forever-forward") notFound();
  const { viewer } = await requireOrgMember(slug);
  const { member } = viewer;

  if (!isAdult(member)) {
    return (
      <>
        <PageHeader title="Travis" />
        {member.date_of_birth ? (
          <div className="max-w-xl space-y-4">
            <Notice tone="warn">Travis is for adults in our programs. Ask your instructor or a grown-up you trust. In a crisis, call or text 988.</Notice>
            <LinkButton href={orgPath(slug, "home")} variant="outline">
              Back home
            </LinkButton>
          </div>
        ) : (
          <BirthDateGate />
        )}
      </>
    );
  }

  const db = createAdminClient();
  const [intake, { data }] = await Promise.all([
    getIntake(db, member.id),
    db.from("travis_member_messages").select("role, content").eq("member_id", member.id).order("created_at", { ascending: false }).limit(40),
  ]);
  return (
    <>
      <PageHeader title="Travis" description="Ask about your program, get unstuck in a course, or fill in your intake together." />
      <MemberDesk
        firstName={(member.full_name ?? "").trim().split(/\s+/)[0] || "there"}
        messages={((data ?? []) as ChatMessage[]).reverse()}
        answers={intake.answers}
        sent={intake.status === "submitted"}
      />
    </>
  );
}
