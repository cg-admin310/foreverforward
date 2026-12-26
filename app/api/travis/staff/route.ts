// A case manager's chat with Travis. Streams newline-delimited events.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getOptionalStaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUseTravis, getCaseParticipant } from "@/lib/travis/cases";
import { runTravis, travisEnabled, travisResponse } from "@/lib/travis/run";
import { STAFF_SYSTEM, staffTools } from "@/lib/travis/staff";
import { LA } from "@/lib/travis/labels";
import type { ChatMessage } from "@/lib/travis/types";

export const maxDuration = 300;

const Body = z.object({ message: z.string().trim().min(1).max(5000), caseId: z.uuid().nullable() });

export async function POST(request: NextRequest) {
  const staff = await getOptionalStaffUser();
  if (!staff || !canUseTravis(staff)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type a message (up to 5,000 characters)." }, { status: 400 });
  if (!travisEnabled()) {
    return NextResponse.json({ error: "Travis isn't connected yet. Add ANTHROPIC_API_KEY to the site's settings to turn on the chat. Your cases still work." }, { status: 503 });
  }

  const { message, caseId } = parsed.data;
  const db = createAdminClient();
  const open = caseId ? await getCaseParticipant(db, staff, caseId) : null;
  if (caseId && !open) return NextResponse.json({ error: "That case isn't assigned to you." }, { status: 404 });

  let q = db.from("travis_staff_messages").select("role, content").eq("staff_id", staff.id);
  q = caseId ? q.eq("participant_id", caseId) : q.is("participant_id", null);
  const { data } = await q.order("created_at", { ascending: false }).limit(20);
  const history = ((data ?? []) as ChatMessage[]).reverse();
  while (history[0]?.role === "assistant") history.shift();

  const now = new Date().toLocaleString("en-US", { timeZone: LA, dateStyle: "full", timeStyle: "short" });
  const context = [
    `It is ${now} in Los Angeles.`,
    `You are talking with ${staff.full_name ?? "a case manager"}.`,
    open ? `The open case is ${open.first_name} ${open.last_name} (case_id ${open.id}). "He", "she", "they" and "this case" mean this person.` : "No single case is open; they're looking at their whole caseload.",
  ].join("\n");

  return travisResponse(async (emit) => {
    const reply = await runTravis({ system: STAFF_SYSTEM, context, history, message, tools: staffTools(db, staff, emit), emit, signal: request.signal });
    // Two inserts, so the timestamps keep the order.
    await db.from("travis_staff_messages").insert({ staff_id: staff.id, participant_id: caseId, role: "user", content: message });
    await db.from("travis_staff_messages").insert({ staff_id: staff.id, participant_id: caseId, role: "assistant", content: reply });
  });
}
