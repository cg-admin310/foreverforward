// Event registration emails: a confirmation to the person (free or paid) and
// a note to the inbox. Sent once per registration: the send is logged in
// activities, so a repeated Stripe webhook doesn't send it twice.

import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff, deliver } from "@/lib/email/notify";
import { eventRegistered, type EventForEmail } from "@/lib/email/messages";

const EVENT_COLUMNS =
  "title, slug, start_datetime, end_datetime, timezone, venue_name, address_line1, address_line2, city, state, zip_code, is_virtual, virtual_link";

export async function sendEventConfirmation(attendeeId: string): Promise<void> {
  const db = createAdminClient();

  const { data: already } = await db
    .from("activities")
    .select("id")
    .eq("activity_type", "event_confirmation_sent")
    .contains("metadata", { attendee_id: attendeeId })
    .limit(1);
  if (already?.length) return;

  const { data: a } = await db
    .from("event_attendees")
    .select("id, event_id, first_name, last_name, email, phone, ticket_quantity, total_paid, payment_status, dietary_restrictions, accessibility_needs")
    .eq("id", attendeeId)
    .maybeSingle();
  if (!a?.email) return;
  const { data: event } = await db.from("events").select(`id, ${EVENT_COLUMNS}`).eq("id", a.event_id).maybeSingle();
  if (!event) return;

  const quantity = Number(a.ticket_quantity) || 1;
  const total = Number(a.total_paid) || 0;
  const free = total <= 0;
  const name = [a.first_name, a.last_name].filter(Boolean).join(" ");
  const confirmation = String(a.id).slice(0, 8).toUpperCase();

  const sent = await deliver(
    a.email,
    eventRegistered({
      firstName: a.first_name ?? undefined,
      event: event as unknown as EventForEmail,
      quantity,
      totalPaid: total,
      free,
      confirmation,
    }),
    { tag: "event-registration" }
  );

  await alertStaff({
    tag: "event-registration",
    subject: `${free ? "RSVP" : "Tickets"}: ${event.title}, ${name || a.email} (${quantity})`,
    heading: free ? "New RSVP" : "Tickets sold",
    summary: `${name || a.email} ${free ? "registered" : "bought tickets"} for ${event.title}.`,
    rows: [
      ["Event", event.title as string],
      ["Name", name],
      ["Email", a.email],
      ["Phone", a.phone ?? ""],
      [quantity > 1 ? "Tickets" : "Ticket", String(quantity)],
      ["Paid", free ? "Free" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(total)],
      ["Dietary needs", a.dietary_restrictions ?? ""],
      ["Accessibility needs", a.accessibility_needs ?? ""],
      ["Confirmation", confirmation],
      ["Their email", sent ? "Sent" : "Didn't send. Reach out to confirm by hand."],
    ],
    adminPath: `/events-admin/${event.id}/attendees`,
    adminLabel: "See the guest list",
    replyTo: a.email,
  });

  await db.from("activities").insert({
    activity_type: "event_confirmation_sent",
    description: `Confirmation ${sent ? "sent" : "failed"} for ${event.title}`,
    metadata: { attendee_id: attendeeId, event_id: event.id, sent },
  });
}
