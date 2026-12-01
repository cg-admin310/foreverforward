// Browser helpers for when something fails for a member. `attempt` turns a
// thrown server action into a plain failure. `reportError` tells staff about
// it (the learner error log): fire-and-forget, it never throws and never
// waits, so it's safe to call from any failure path. Call it from event
// handlers, effects and error boundaries, not during render.

import { reportClientError } from "@/lib/actions/network/errors";
import type { ClientErrorKind } from "@/lib/network/client-errors";
import type { ActionResult } from "@/lib/network/types";

/** What a member is told when a save doesn't go through. */
export const SAVE_FAILED = "That didn't save. Check your connection and try again.";

/**
 * Runs a server action so that a thrown one (offline, or the site was updated
 * while this page was open) reads as a plain failure instead of an exception.
 */
export async function attempt<T>(run: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const result = await run();
    // A save that got through means the connection works, so send any
    // failure reports that were waiting for it.
    if (result.success) flushErrorReports();
    return result;
  } catch {
    return { success: false };
  }
}

export interface ReportErrorInfo {
  message: string;
  stepKey?: string | null;
  enrollmentId?: string | null;
  orgId?: string | null;
}

// The same failure is reported once per half minute, so a retry loop logs one
// row rather than one per try. (The server also caps rows per member.)
const REPEAT_MS = 30_000;
const recent = new Map<string, number>();

/** Coarse on purpose: enough to spot "phones only", nothing that identifies a device. */
function describeDevice(): string {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const size = !touch ? "computer" : Math.min(width, height) < 600 ? "phone" : "tablet";
  return `${size} / ${touch ? "touch" : "mouse"} / ${width}×${height}`;
}

/** Turns whatever was thrown into a short line for the log. */
export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  if (typeof error === "string") return error;
  return "Unknown error";
}

// The commonest failure is a dropped connection, and a report can't get
// through one either. Reports that don't send wait here (this tab only, a
// handful at most) and go out when the connection is back.
type Report = Parameters<typeof reportClientError>[0];
interface Waiting {
  report: Report;
  at: number;
}
const QUEUE_KEY = "ff-error-queue";
const QUEUE_MAX = 10;
let listening = false;
let flushing = false;

function readQueue(): Waiting[] {
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(QUEUE_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Waiting[]).slice(0, QUEUE_MAX) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: Waiting[]) {
  try {
    if (queue.length) window.sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-QUEUE_MAX)));
    else window.sessionStorage.removeItem(QUEUE_KEY);
  } catch {
    // Storage can be full or switched off; the report is simply lost.
  }
}

/** Sends one report. False means it didn't reach the server. */
async function send(report: Report): Promise<boolean> {
  try {
    await reportClientError(report);
    return true;
  } catch {
    return false;
  }
}

async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    let queue = readQueue();
    while (queue.length) {
      const next = queue[0];
      const late = Date.now() - next.at > 60_000;
      const message = late
        ? `${next.report.message} (happened ${new Date(next.at).toISOString()}, sent once back online)`.slice(0, 500)
        : next.report.message;
      if (!(await send({ ...next.report, message }))) break;
      queue = readQueue().slice(1);
      writeQueue(queue);
    }
  } finally {
    flushing = false;
  }
}

function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener("online", () => void flush());
}

export function reportError(kind: ClientErrorKind, info: ReportErrorInfo): void {
  try {
    if (typeof window === "undefined") return;
    const message = (info.message || "No message").slice(0, 500);
    const signature = `${kind}|${info.stepKey ?? ""}|${message}`;
    const now = Date.now();
    const last = recent.get(signature);
    if (last !== undefined && now - last < REPEAT_MS) return;
    if (recent.size > 200) recent.clear();
    recent.set(signature, now);
    listen();

    const report: Report = {
      kind,
      message,
      stepKey: info.stepKey ?? null,
      enrollmentId: info.enrollmentId ?? null,
      orgId: info.orgId ?? null,
      device: describeDevice(),
      path: window.location.pathname.slice(0, 200),
    };
    void send(report).then((sent) => {
      if (sent) void flush();
      else writeQueue([...readQueue(), { report, at: now }]);
    });
  } catch {
    // Reporting is best effort.
  }
}

/**
 * Call after a save succeeds: if earlier failures are waiting to be reported,
 * the connection is clearly back, so send them now.
 */
export function flushErrorReports(): void {
  try {
    if (typeof window === "undefined") return;
    if (readQueue().length) void flush();
  } catch {
    // Best effort.
  }
}
