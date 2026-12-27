import type { Metadata } from "next";
import { requireOrgMember } from "@/lib/network/access";
import { getPlayer } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { signatureFontVars } from "@/lib/network/fonts";
import { CoursePlayer } from "@/components/network/course-player";
import { SignaturePlayer } from "@/components/network/signature/signature-player";
import { EmptyState, LinkButton } from "@/components/network/ui";
import { practiceApplies } from "@/lib/network/xr-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdult } from "@/lib/travis/client";
import { travisEnabled } from "@/lib/travis/run";
import { MessageCircle } from "lucide-react";

export const metadata: Metadata = { title: "Your course" };

export default async function LearnPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; enrollmentId: string }>;
  searchParams: Promise<{ present?: string | string[] }>;
}) {
  const [{ org: slug, enrollmentId }, query] = await Promise.all([params, searchParams]);
  const access = await requireOrgMember(slug);
  const res = await getPlayer(access.org.id, enrollmentId);
  if (!res.success || !res.data) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          title="We couldn't open that course"
          body={res.error}
          action={<LinkButton href={orgPath(slug, "courses")} variant="outline">Back to courses</LinkButton>}
        />
      </div>
    );
  }
  // Adults in our own programs can ask Travis about what they're reading.
  const help = slug === "forever-forward" && !res.data.locked && travisEnabled() && isAdult(access.viewer.member) && (
    <p className="mt-8 text-center">
      <a href={orgPath(slug, `travis?ask=${encodeURIComponent(`I'm stuck in ${res.data.course.title}. Can you explain it a different way?`)}`)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
        <MessageCircle className="h-4 w-4" aria-hidden /> Stuck? Ask Travis <span className="sr-only">(opens in a new tab)</span>
      </a>
    </p>
  );
  if (res.data.course.tier === "signature" && !res.data.locked) {
    // ?present=1 (from the class tools) opens present mode, for admins and instructors only.
    const present = query.present === "1" && res.data.canTeach;
    // Classes with headsets: a Practice link to the Data center practice page.
    const practice = await practiceApplies(createAdminClient(), access.org, enrollmentId);
    return (
      <div className={signatureFontVars}>
        <SignaturePlayer
          data={res.data}
          orgSlug={slug}
          autoPresent={present}
          practiceHref={practice ? orgPath(slug, `learn/${enrollmentId}/practice`) : undefined}
        />
        {help}
      </div>
    );
  }
  return (
    <>
      <CoursePlayer data={res.data} orgSlug={slug} />
      {help}
    </>
  );
}
