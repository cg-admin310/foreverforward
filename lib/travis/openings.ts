import "server-only";
// When a case manager can be booked: their weekly hours, minus time off,
// minus what's already on their calendar. All days and hours are Los Angeles.

import type { AdminClient } from "@/lib/supabase/admin";
import { zonedParts, zonedToUtcIso } from "@/lib/network/cohorts";
import { LA } from "@/lib/travis/labels";
import type { AppointmentPayload, BookingSettings, Opening } from "@/lib/travis/types";

const DAY = 86_400_000;
const MIN = 60_000;

export const DEFAULT_BOOKING: BookingSettings = {
  isOn: false,
  takesNew: false,
  minutes: 30,
  noticeHours: 12,
  daysAhead: 14,
  videoLink: "",
  address: "",
  morningNote: true,
  hours: [],
  timeOff: [],
};

export async function getBooking(db: AdminClient, staffId: string): Promise<BookingSettings> {
  const today = zonedParts(new Date().toISOString(), LA).date;
  const [{ data: b }, { data: hours }, { data: off }] = await Promise.all([
    db.from("staff_booking").select("*").eq("staff_id", staffId).maybeSingle(),
    db.from("staff_hours").select("weekday, opens, closes").eq("staff_id", staffId).order("weekday").order("opens"),
    db.from("staff_time_off").select("starts_on, ends_on").eq("staff_id", staffId).gte("ends_on", today).order("starts_on"),
  ]);
  return {
    ...DEFAULT_BOOKING,
    ...(b
      ? {
          isOn: b.is_on,
          takesNew: b.takes_new,
          minutes: b.minutes,
          noticeHours: b.notice_hours,
          daysAhead: b.days_ahead,
          videoLink: b.video_link ?? "",
          address: b.address ?? "",
          morningNote: b.morning_note,
        }
      : {}),
    hours: (hours ?? []).map((h) => ({ weekday: h.weekday as number, opens: (h.opens as string).slice(0, 5), closes: (h.closes as string).slice(0, 5) })),
    timeOff: (off ?? []).map((t) => ({ from: t.starts_on as string, to: t.ends_on as string })),
  };
}

/** The ways of meeting this person offers. */
export function meetingKinds(b: BookingSettings): AppointmentPayload["kind"][] {
  return ["call", ...(b.videoLink ? (["video"] as const) : []), ...(b.address ? (["in_person"] as const) : [])];
}

/** Pure, so it can be checked without a database. */
export function openingsFrom(b: BookingSettings, busy: { start: number; end: number }[], now: number): string[] {
  const out: string[] = [];
  const first = now + b.noticeHours * 60 * MIN;
  const today = zonedParts(new Date(now).toISOString(), LA).date;
  for (let i = 0; i <= b.daysAhead; i++) {
    // Noon UTC, so adding days never lands on the wrong date.
    const day = new Date(Date.parse(`${today}T12:00:00Z`) + i * DAY);
    const date = day.toISOString().slice(0, 10);
    if (b.timeOff.some((t) => date >= t.from && date <= t.to)) continue;
    for (const h of b.hours.filter((x) => x.weekday === day.getUTCDay())) {
      const [oh, om] = h.opens.split(":").map(Number);
      const [ch, cm] = h.closes.split(":").map(Number);
      for (let m = oh * 60 + om; m + b.minutes <= ch * 60 + cm; m += b.minutes) {
        const iso = zonedToUtcIso(date, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, LA);
        if (!iso) continue;
        const start = Date.parse(iso);
        const end = start + b.minutes * MIN;
        if (start < first || busy.some((x) => x.start < end && x.end > start)) continue;
        out.push(iso);
      }
    }
  }
  return [...new Set(out)].sort();
}

export async function getOpenings(db: AdminClient, staffId: string, settings?: BookingSettings): Promise<Opening[]> {
  const b = settings ?? (await getBooking(db, staffId));
  if (!b.hours.length) return [];
  const now = Date.now();
  const { data, error } = await db
    .from("case_appointments")
    .select("starts_at, minutes")
    .eq("staff_id", staffId)
    .eq("status", "scheduled")
    .gte("starts_at", new Date(now - DAY).toISOString())
    .lte("starts_at", new Date(now + (b.daysAhead + 2) * DAY).toISOString());
  // Never show a time as open because the calendar couldn't be read.
  if (error) throw new Error(`openings: ${error.message}`);
  const busy = (data ?? []).map((a) => ({ start: Date.parse(a.starts_at as string), end: Date.parse(a.starts_at as string) + (a.minutes as number) * MIN }));
  return openingsFrom(b, busy, now).map((startsAt) => ({ staffId, startsAt, minutes: b.minutes }));
}

/** Who this person can book: their case manager, or anyone taking new people if they have none. */
export async function bookableStaff(db: AdminClient, managerId: string | null): Promise<{ id: string; name: string; email: string; settings: BookingSettings }[]> {
  let q = db.from("users").select("id, full_name, email, booking:staff_booking!inner(is_on, takes_new)").neq("is_active", false).in("role", ["super_admin", "case_worker"]).eq("booking.is_on", true);
  q = managerId ? q.eq("id", managerId) : q.eq("booking.takes_new", true);
  const { data, error } = await q.limit(10);
  if (error) throw new Error(`bookable staff: ${error.message}`);
  return Promise.all(
    (data ?? []).map(async (u) => ({ id: u.id as string, name: (u.full_name as string | null)?.trim() || "Your case manager", email: u.email as string, settings: await getBooking(db, u.id as string) }))
  );
}

/** The database refused two bookings at once (constraint case_appointments_no_overlap). */
export const isTaken = (e: { code?: string } | null) => e?.code === "23P01";
