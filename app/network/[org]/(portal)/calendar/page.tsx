import type { Metadata } from "next";
import { requireOrgMember } from "@/lib/network/access";
import { listEvents } from "@/lib/actions/network/community";
import { OrgCalendar } from "@/components/network/calendar";
import { PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgMember(slug);
  const res = await listEvents(access.org.id);
  return (
    <>
      <PageHeader title="Calendar" description={`Classes, meetups, and events from ${access.org.name}.`} />
      <OrgCalendar orgId={access.org.id} events={res.data ?? []} canEdit={access.canTeach} />
    </>
  );
}
