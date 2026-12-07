import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { loadPractice } from "@/lib/network/xr-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PracticeView } from "@/components/network/xr/practice-view";
import { EmptyState, LinkButton } from "@/components/network/ui";

export const metadata: Metadata = { title: "Headset practice" };

/**
 * The learner's hands-on part of the course in a class with headsets: sign
 * the headset agreement, see the headset they've been given, and their
 * confirmed results from the data center simulator. Only they (and the site's
 * server) read this; instructors see the same results on the class page.
 */
export default async function PracticePage({ params }: { params: Promise<{ org: string; enrollmentId: string }> }) {
  const { org: slug, enrollmentId } = await params;
  const access = await requireOrgMember(slug);
  const practice = await loadPractice(createAdminClient(), access.org, access.viewer.member.id, enrollmentId);
  const back = orgPath(slug, `learn/${enrollmentId}`);
  if (!practice) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          title="Headset practice isn't part of this class"
          body="It's part of classes that use the headsets. Ask your instructor if you think you should see it."
          action={<LinkButton href={back} variant="outline">Back to the course</LinkButton>}
        />
      </div>
    );
  }
  return (
    <article className="mx-auto max-w-3xl">
      <Link href={back} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to the course
      </Link>
      <PracticeView orgId={access.org.id} practice={practice} memberName={access.viewer.member.full_name ?? ""} />
    </article>
  );
}
