import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { getDiscussion } from "@/lib/actions/network/community";
import { canReplyIn, orgPath } from "@/lib/network/constants";
import { PostCard } from "@/components/network/wall";
import { EmptyState, LinkButton } from "@/components/network/ui";

export const metadata: Metadata = { title: "Discussion" };

export default async function DiscussionPage({
  params,
}: {
  params: Promise<{ org: string; postId: string }>;
}) {
  const { org: slug, postId } = await params;
  const access = await requireOrgMember(slug);
  const { org, viewer } = access;
  const res = await getDiscussion(org.id, postId);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={orgPath(slug, "discussions")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All discussions
      </Link>
      {res.success && res.data ? (
        <PostCard
          orgId={org.id}
          post={res.data}
          me={{ id: viewer.member.id, name: viewer.member.full_name || viewer.member.email, canTeach: access.canTeach, canPost: org.who_can_post !== "leaders" || access.canTeach, canReply: canReplyIn(slug, access.canTeach) }}
        />
      ) : (
        <EmptyState
          title="This discussion is gone"
          body="It may have been deleted."
          action={<LinkButton href={orgPath(slug, "discussions")} variant="outline">Back to discussions</LinkButton>}
        />
      )}
    </div>
  );
}
