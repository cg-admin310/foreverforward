// The calendar file for one event. Phones open it straight in their calendar.

import { getEventWithDetails } from "@/lib/actions/events";
import { calendarFile } from "@/lib/event-calendar";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: event } = await getEventWithDetails(slug);
  if (!event || event.is_cancelled) return new Response("Event not found", { status: 404 });
  return new Response(calendarFile(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug.replace(/[^a-z0-9-]/gi, "")}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
