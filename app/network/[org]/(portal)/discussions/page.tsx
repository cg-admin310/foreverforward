import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { getDiscussions } from "@/lib/actions/network/community";
import { orgPath } from "@/lib/network/constants";
import { NewDiscussion } from "@/components/network/new-discussion";
import { Avatar, EmptyState, PageHeader, Panel, Pill } from "@/components/network/ui";
import { TimeAgo } from "@/components/network/time-ago";

export const metadata: Metadata = { title: "Discussions" };

export default async function DiscussionsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgMember(slug);
  const { org, viewer } = access;
  const res = await getDiscussions(org.id);
  const threads = res.data ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Discussions"
        description="Ask a question, compare notes on a lesson, or start a conversation with other members."
      />
      {(org.who_can_post !== "leaders" || access.canTeach) && <NewDiscussion
        orgId={org.id}
        orgName={org.name}
        slug={slug}
        me={{ id: viewer.member.id, name: viewer.member.full_name || viewer.member.email, canTeach: access.canTeach }}
      />}
      <div className="mt-6">
        {threads.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No discussions yet"
            body="Start the first one. Questions about a lesson are a good place to begin."
          />
        ) : (
          <Panel className="divide-y divide-[#E9EDF6]">
            {threads.map((t) => (
              <Link
                key={t.id}
                href={orgPath(slug, `discussions/${t.id}`)}
                className="flex items-center gap-3.5 px-4 py-4 hover:bg-[#F0F3FA] sm:px-5"
              >
                <Avatar name={t.authorName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{t.title}</p>
                  <p className="truncate text-sm text-[var(--ff-muted)]">
                    {t.authorName}, <TimeAgo iso={t.createdAt} />
                  </p>
                </div>
                {t.pinned && <Pill tone="warn">Pinned</Pill>}
                <span className="shrink-0 text-sm tabular-nums text-[var(--ff-muted)]">
                  {t.commentCount} {t.commentCount === 1 ? "reply" : "replies"}
                </span>
              </Link>
            ))}
          </Panel>
        )}
      </div>
    </div>
  );
}
