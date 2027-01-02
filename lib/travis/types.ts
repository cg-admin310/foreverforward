// Shapes shared by Travis's server code and its screens. No server imports.

export type ActionKind = "email" | "appointment" | "checkin" | "link" | "reminder" | "steps";

export interface EmailPayload {
  subject: string;
  body: string;
}
export interface AppointmentPayload {
  title: string;
  kind: "call" | "video" | "in_person";
  /** Los Angeles time. */
  date: string;
  time: string;
  minutes: number;
  location: string;
  /** Goes to the participant in the confirmation email. */
  message: string;
}
export interface CheckinPayload {
  checkin_type: "weekly" | "milestone" | "concern" | "celebration";
  notes: string;
  action_items: string[];
  follow_up_date: string | null;
}

/** An email with the person's private page: their intake, booking and next steps. */
export interface LinkPayload {
  /** What the email asks them to do. */
  ask: "intake" | "book";
  /** A line or two from the case manager. */
  note: string;
}
export interface ReminderPayload {
  /** Los Angeles time. */
  date: string;
  time: string;
  subject: string;
  body: string;
}
export interface StepsPayload {
  steps: { text: string; due_on: string | null }[];
}

/** When a case manager can be booked. Days and times are Los Angeles. */
export interface BookingSettings {
  isOn: boolean;
  /** People with no case manager yet can book them. */
  takesNew: boolean;
  minutes: number;
  noticeHours: number;
  daysAhead: number;
  videoLink: string;
  address: string;
  morningNote: boolean;
  hours: { weekday: number; opens: string; closes: string }[];
  timeOff: { from: string; to: string }[];
}
export interface Opening {
  staffId: string;
  startsAt: string;
  minutes: number;
}

export interface CaseStep {
  id: string;
  text: string;
  dueOn: string | null;
  doneAt: string | null;
  doneBy: "client" | "staff" | null;
}

/** Everything on a client's own page. */
export interface ClientDesk {
  firstName: string;
  caseManager: string | null;
  intake: { answers: Record<string, string>; sent: boolean };
  appointments: (CaseAppointment & { with: string })[];
  steps: CaseStep[];
  /** Null until there's a case to remind them about. */
  remindersOn: boolean | null;
  booking: { kinds: AppointmentPayload["kind"][]; openings: (Opening & { with: string })[] };
  /** Their account's email matches a case that isn't connected to it yet. */
  unconnected: boolean;
}

export type TravisAction = {
  id: string;
  participantId: string;
  participantName: string;
  createdAt: string;
} & (
  | { kind: "email"; payload: EmailPayload }
  | { kind: "appointment"; payload: AppointmentPayload }
  | { kind: "checkin"; payload: CheckinPayload }
  | { kind: "link"; payload: LinkPayload }
  | { kind: "reminder"; payload: ReminderPayload }
  | { kind: "steps"; payload: StepsPayload }
);

export interface CaseRow {
  id: string;
  name: string;
  program: string;
  programLabel: string;
  status: string;
  /** Nobody is assigned yet. */
  unassigned: boolean;
  lastContact: string | null;
  nextAppointment: string | null;
  /** Plain reasons this case needs a look, most serious first. */
  /** `key` names the reason, for the staff waiting list (lib/staff/queue.ts). The words are for people. */
  attention: { level: "urgent" | "soon"; text: string; key?: string }[];
}

export interface CaseCourse {
  enrollmentId: string;
  courseId: string;
  title: string;
  orgName: string;
  percent: number;
  status: "in_progress" | "completed";
  lastActivityAt: string | null;
  finalPassed: boolean | null;
  attendance: string | null;
  chapters: { title: string; done: number; total: number }[];
}

export interface CaseAppointment {
  id: string;
  title: string;
  kind: AppointmentPayload["kind"];
  startsAt: string;
  minutes: number;
  location: string | null;
  status: "scheduled" | "done" | "missed" | "cancelled";
}

export interface CaseFile extends CaseRow {
  email: string;
  phone: string | null;
  caseManager: string | null;
  cohort: string | null;
  week: number | null;
  enrolledAt: string | null;
  employment: string | null;
  experience: string | null;
  goals: string | null;
  barriers: string | null;
  certification: string | null;
  intake: { label: string; value: string }[];
  plan: string[];
  courses: CaseCourse[];
  checkins: {
    id: string;
    type: string;
    notes: string;
    at: string;
    mood: number | null;
    actionItems: string[];
    followUp: string | null;
  }[];
  appointments: CaseAppointment[];
  flags: string[];
  steps: CaseStep[];
  reminders: { id: string; subject: string; sendAt: string; status: string }[];
  /** Where the intake stands: never asked, asked, started, sent. */
  intakeState: "none" | "asked" | "started" | "sent";
  intakeAskedAt: string | null;
  /** 18 or older, as far as the record says. Private pages are for adults. */
  adult: boolean;
  remindersOn: boolean;
}

/** The case manager's day, worked out without AI. */
export interface StaffDay {
  today: (CaseAppointment & { participantId: string; name: string })[];
  week: (CaseAppointment & { participantId: string; name: string })[];
  newIntakes: { participantId: string; name: string; at: string }[];
  waitingIntakes: { participantId: string; name: string; askedAt: string }[];
  bookingOn: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** One line of the chat stream (newline-delimited JSON). */
export type TravisEvent =
  | { t: "text"; d: string }
  | { t: "status"; d: string }
  | { t: "action"; action: TravisAction }
  | { t: "intake"; answers: Record<string, string> }
  /** Appointments or steps changed; the page reloads them. */
  | { t: "refresh" }
  | { t: "error"; d: string }
  | { t: "done" };
