// The Path Forward intake: one list of questions that the form, Travis and the
// case file all read. Adults only. We don't ask about records, immigration
// status or medical history (see /accountability).

export interface IntakeQuestion {
  id: string;
  section: string;
  label: string;
  /** Why we ask, in the form and when someone asks Travis. */
  why: string;
  type: "text" | "long" | "choice" | "phone";
  options?: string[];
  required?: boolean;
  max?: number;
}

export const INTAKE: IntakeQuestion[] = [
  { id: "preferred_name", section: "You", label: "What should we call you?", why: "So we use the name you go by.", type: "text", required: true, max: 80 },
  { id: "phone", section: "You", label: "Best phone number", why: "Your case manager calls or texts this number.", type: "phone", required: true, max: 30 },
  { id: "contact_time", section: "You", label: "When is a good time to reach you?", why: "So we don't call while you're at work or asleep.", type: "choice", options: ["Mornings", "Afternoons", "Evenings", "Weekends", "Any time"], required: true },
  { id: "city", section: "You", label: "What city or neighborhood do you live in?", why: "Helps us find help and classes near you. We don't need your street address.", type: "text", max: 80 },
  { id: "kids", section: "Family", label: "Tell us about your kids, if you'd like", why: "Ages are plenty. It helps us plan around school and visits. Leave it blank if you'd rather not say.", type: "text", max: 300 },
  { id: "work", section: "Work", label: "What's your work situation?", why: "So we can plan class times and the right next step.", type: "choice", options: ["Working full time", "Working part time", "Looking for work", "Not looking right now", "Working for myself"], required: true },
  { id: "experience", section: "Work", label: "How much have you worked with computers or tech?", why: "There's no wrong answer. It tells us where to start.", type: "choice", options: ["Brand new to it", "I use a phone and a computer", "I fix things for friends and family", "I've had a tech job"], required: true },
  { id: "goal", section: "Where you're headed", label: "What do you want to be different a year from now?", why: "This is the goal your plan gets built around.", type: "long", required: true, max: 1200 },
  { id: "strengths", section: "Where you're headed", label: "What are you already good at?", why: "Your plan should start from what you bring.", type: "long", max: 800 },
  { id: "in_the_way", section: "Where you're headed", label: "What could get in the way?", why: "Rides, child care, a work schedule, money, housing. If we know early, we can help early.", type: "long", max: 1200 },
  { id: "equipment", section: "Getting to class", label: "What can you use for classes at home?", why: "So nobody falls behind over a laptop or Wi-Fi.", type: "choice", options: ["Computer and internet", "Computer, no steady internet", "Phone only", "Neither right now"], required: true },
  { id: "availability", section: "Getting to class", label: "What days and times could you make a class?", why: "We match you to a class you can actually get to.", type: "text", required: true, max: 300 },
  { id: "anything_else", section: "Getting to class", label: "Anything else we should know?", why: "Totally up to you.", type: "long", max: 1200 },
];

export type IntakeAnswers = Record<string, string>;

/** Keeps only real questions, trimmed, with choices matched to an option. */
export function cleanAnswers(input: unknown): IntakeAnswers {
  const out: IntakeAnswers = {};
  if (!input || typeof input !== "object") return out;
  for (const q of INTAKE) {
    const raw = (input as Record<string, unknown>)[q.id];
    if (typeof raw !== "string") continue;
    const value = raw.trim().slice(0, q.max ?? 200);
    if (q.type === "choice" && value) {
      const match = q.options!.find((o) => o.toLowerCase() === value.toLowerCase());
      if (match) out[q.id] = match;
    } else out[q.id] = value;
  }
  return out;
}

export function missingRequired(answers: IntakeAnswers): IntakeQuestion[] {
  return INTAKE.filter((q) => q.required && !answers[q.id]?.trim());
}
