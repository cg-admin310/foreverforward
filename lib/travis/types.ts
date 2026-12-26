// Shapes shared by Travis's server code and its screens. No server imports.

export type ActionKind = "email" | "appointment" | "checkin";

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

export type TravisAction = {
  id: string;
  participantId: string;
  participantName: string;
  createdAt: string;
} & (
  | { kind: "email"; payload: EmailPayload }
  | { kind: "appointment"; payload: AppointmentPayload }
  | { kind: "checkin"; payload: CheckinPayload }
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
  attention: { level: "urgent" | "soon"; text: string }[];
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
  | { t: "error"; d: string }
  | { t: "done" };
