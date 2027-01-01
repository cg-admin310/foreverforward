// Every email the site sends, filled in with sample details. Used by
// preview.ts (writes HTML files) and send-test.ts (sends real test emails).

import {
  contactReceived,
  eventRegistered,
  networkListJoined,
  newsletterWelcome,
  packetReplyReceived,
  partnerReceived,
  programSignupReceived,
  sponsorPacketRequested,
  talkRequested,
  volunteerReceived,
} from "@/lib/email/messages";
import { staffAlertEmail } from "@/lib/email/notify";
import { giftReceiptEmail, yearStatementEmail } from "@/lib/email/donations";
import { generateEmailTemplate } from "@/lib/resend";
import type { Donation } from "@/types/database";
import type { RenderedEmail } from "@/lib/email/layout";

const gift = {
  donor_first_name: "Jordan", donor_last_name: "Lee", donor_email: "jordan@example.com", company_name: null,
  address_line1: "123 Main St", address_line2: null, city: "Los Angeles", state: "CA", zip_code: "90047",
  amount: 50, refunded_amount: 0, benefit_value: 0, benefit_description: null, in_kind_description: null, frequency: "monthly", designation: "tech-ready-youth",
  payment_method: "card", check_number: null, paid_at: "2026-12-12T18:00:00Z", tax_receipt_number: "FF-2026-00012", test_mode: false,
} as Donation;
const dinner = { ...gift, frequency: "one_time", amount: 250, benefit_value: 40, benefit_description: "dinner for two", tax_receipt_number: "FF-2026-00013" } as Donation;
const laptops = { ...gift, frequency: "one_time", amount: 0, in_kind_description: "3 used Dell laptops, working", payment_method: "in_kind", tax_receipt_number: "FF-2026-00014" } as Donation;

const event = {
  title: "Movies on the Menu: Family Night",
  slug: "movies-on-the-menu",
  start_datetime: "2027-01-16T02:00:00Z",
  end_datetime: "2027-01-16T04:30:00Z",
  timezone: "America/Los_Angeles",
  venue_name: "Forever Forward",
  address_line1: "6111 S Gramercy Pl, Suite 4",
  address_line2: null,
  city: "Los Angeles",
  state: "CA",
  zip_code: "90047",
  is_virtual: false,
  virtual_link: null,
};

export const SAMPLES: [file: string, who: string, email: RenderedEmail][] = [
  ["contact", "Person", contactReceived({ firstName: "Jordan", topic: "Programs & Enrollment", subject: "Classes for my son", message: "Hi, my son is 15 and loves computers.\nAre there spots in the spring?" })],
  ["volunteer", "Person", volunteerReceived({ firstName: "Jordan", roles: ["Tech mentor", "Event help"], availability: "Weekends" })],
  ["partner-courses", "Person", partnerReceived({ firstName: "Jordan", organization: "Hub City Youth Center", partnershipType: "offer_courses" })],
  ["partner-host", "Person", partnerReceived({ firstName: "Jordan", organization: "Crenshaw Library", partnershipType: "host_session", preferredDates: "March, weekday evenings", groupSize: "20", ages: "14 to 18" })],
  ["program-signup", "Person", programSignupReceived({ name: "Jordan Lee", programName: "Father Forward", programUrl: "https://www.4everforward.net/programs/father-forward" })],
  ["network-list", "Person", networkListJoined({ name: "Jordan", interests: ["Father Forward", "Money Moves"], unsubscribeUrl: "https://www.4everforward.net/unsubscribe" })],
  ["newsletter-welcome", "Person", newsletterWelcome({ source: "movies-on-the-menu", unsubscribeUrl: "https://www.4everforward.net/unsubscribe?list=newsletter&e=x&t=y" })],
  ["sponsor-packet", "Person", sponsorPacketRequested({ name: "Jordan Lee", organization: "Acme Co", grant: true })],
  ["proposal-talk", "Person", talkRequested({ name: "Jordan", organization: "Acme Co" })],
  ["packet-reply", "Person", packetReplyReceived({ name: "Jordan", intent: "yes" })],
  ["event-paid", "Person", eventRegistered({ firstName: "Jordan", event, quantity: 3, totalPaid: 45, free: false, confirmation: "8F3A21C0" })],
  ["event-free", "Person", eventRegistered({ firstName: "Jordan", event, quantity: 1, totalPaid: 0, free: true, confirmation: "1B2C3D4E" })],
  ["donation-monthly", "Person", giftReceiptEmail(gift)],
  ["donation-dinner", "Person", giftReceiptEmail(dinner)],
  ["donation-goods", "Person", giftReceiptEmail(laptops)],
  ["giving-statement", "Person", yearStatementEmail({ year: 2026, name: "Jordan Lee", address: "123 Main St, Los Angeles, CA 90047", gifts: [gift, dinner, laptops], total: 300, test: false })],
  ["older-template", "Person", { subject: "You're on the list for Money Moves", html: generateEmailTemplate({ heading: "You're on the list", body: "<p>Thanks for your interest in Money Moves with Eve's Garden. When the next class is set, we'll email you an invitation with everything you need to start.</p>" }), text: "" }],
  [
    "staff-volunteer",
    "Inbox",
    staffAlertEmail({
      tag: "volunteer",
      subject: "Volunteer: Jordan Lee",
      heading: "Someone wants to volunteer",
      summary: "Jordan Lee applied to volunteer.",
      rows: [["Name", "Jordan Lee"], ["Email", "jordan@example.com"], ["Interested in", "Tech mentor, Event help"], ["Availability", "Weekends"]],
      message: "I work in IT and would love to mentor.",
      adminPath: "/leads/123",
      adminLabel: "Open in Leads",
      replyTo: "jordan@example.com",
      todo: "The site told them we'd reach out within a week. Youth roles need Live Scan first.",
    }),
  ],
];

