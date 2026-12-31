// Emails for the forms that save through routeFormSubmission (contact,
// volunteer, partner): a thank-you to the person and an alert to the inbox.
// Forms with their own action (program sign-up, Learning Network list,
// sponsorship, newsletter) send theirs there.

import { alertStaff, deliver } from "@/lib/email/notify";
import { contactReceived, partnerReceived, partnerTypeLabel, teamReceived, volunteerReceived } from "@/lib/email/messages";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

const AVAILABILITY: Record<string, string> = {
  "weekday-mornings": "Weekday mornings",
  "weekday-evenings": "Weekday evenings",
  weekends: "Weekends",
  flexible: "Flexible",
};

export async function sendFormEmails(formType: string, f: Record<string, unknown>, leadId: string): Promise<void> {
  const email = str(f.email);
  const firstName = str(f.firstName);
  const name = [firstName, str(f.lastName)].filter(Boolean).join(" ") || email;
  const phone = str(f.phone);
  const leadPath = `/leads/${leadId}`;

  switch (formType) {
    case "contact": {
      const topic = str(f.topic);
      await Promise.all([
        deliver(email, contactReceived({ firstName, topic, subject: str(f.subject), message: str(f.message) }), { tag: "contact" }),
        alertStaff({
          tag: "contact",
          subject: `Message${topic ? ` (${topic})` : ""}: ${name}`,
          heading: "New message from the contact form",
          summary: `${name} wrote in${topic ? ` about ${topic.toLowerCase()}` : ""}.`,
          rows: [
            ["Name", name],
            ["Email", email],
            ["Phone", phone],
            ["Topic", topic],
            ["Subject", str(f.subject)],
          ],
          message: str(f.message),
          adminPath: leadPath,
          adminLabel: "Open in Leads",
          replyTo: email,
          todo: "The site told them we'd reply within a few business days.",
        }),
      ]);
      return;
    }
    case "volunteer": {
      const roles = list(f.skills);
      const availability = AVAILABILITY[str(f.availability)] ?? str(f.availability);
      await Promise.all([
        deliver(email, volunteerReceived({ firstName, roles, availability }), { tag: "volunteer" }),
        alertStaff({
          tag: "volunteer",
          subject: `Volunteer: ${name}`,
          heading: "Someone wants to volunteer",
          summary: `${name} applied to volunteer.`,
          rows: [
            ["Name", name],
            ["Email", email],
            ["Phone", phone],
            ["Interested in", roles.join(", ")],
            ["Availability", availability],
            ["Employer", str(f.employer)],
          ],
          message: str(f.message),
          adminPath: leadPath,
          adminLabel: "Open in Leads",
          replyTo: email,
          todo: "The site told them we'd reach out within a week. Youth roles need Live Scan first.",
        }),
      ]);
      return;
    }
    case "team_interest": {
      const role = str(f.role);
      await Promise.all([
        deliver(email, teamReceived({ firstName, role, youth: f.youth === true }), { tag: "team" }),
        alertStaff({
          tag: "team",
          subject: `Wants to work with us: ${name} (${role})`,
          heading: "Someone wants to work with us",
          summary: `${name} is interested in being a ${role}.`,
          rows: [
            ["Name", name],
            ["Email", email],
            ["Phone", phone],
            ["Role", role],
          ],
          message: str(f.message),
          adminPath: leadPath,
          adminLabel: "Open in Leads",
          replyTo: email,
          todo: "The site told them we'd reach out within a week. Don't ask about a record before an offer.",
        }),
      ]);
      return;
    }
    case "partner": {
      const type = str(f.partnershipType);
      const org = str(f.organization);
      await Promise.all([
        deliver(
          email,
          partnerReceived({
            firstName,
            organization: org,
            partnershipType: type,
            preferredDates: str(f.preferredDates),
            groupSize: str(f.groupSize),
            ages: str(f.ages),
          }),
          { tag: "partner" }
        ),
        alertStaff({
          tag: "partner",
          subject: `Partner: ${org || name}${type ? ` (${partnerTypeLabel(type)})` : ""}`,
          heading: "New partnership request",
          summary: `${name}${org ? ` from ${org}` : ""} wants to work with us.`,
          rows: [
            ["Name", name],
            ["Title", str(f.title)],
            ["Organization", org],
            ["Email", email],
            ["Phone", phone],
            ["Looking to", partnerTypeLabel(type)],
            ["Org size", str(f.organizationSize)],
            ["Dates or season", str(f.preferredDates)],
            ["Group size", str(f.groupSize)],
            ["Ages", str(f.ages)],
          ],
          message: str(f.message),
          adminPath: leadPath,
          adminLabel: "Open in Leads",
          replyTo: email,
          todo: "The site told them we'd reach out within a few business days.",
        }),
      ]);
      return;
    }
  }
}
