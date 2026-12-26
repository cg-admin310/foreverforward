// An adult member's chat with Travis. Streams newline-delimited events.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getOptionalMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { LA } from "@/lib/travis/labels";
import { DAILY_MESSAGES, isAdult, MEMBER_SYSTEM, memberTools } from "@/lib/travis/member";
import { runTravis, travisEnabled, travisResponse } from "@/lib/travis/run";
import type { ChatMessage } from "@/lib/travis/types";

export const maxDuration = 300;

const Body = z.object({ message: z.string().trim().min(1).max(5000) });

export async function POST(request: NextRequest) {
  const member = await getOptionalMember();
  if (!member || !member.is_active || !isAdult(member)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type a message (up to 5,000 characters)." }, { status: 400 });
  if (!travisEnabled()) return NextResponse.json({ error: "Travis isn't on yet. You can still fill in the form yourself." }, { status: 503 });

  const db = createAdminClient();
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  // Saved before the reply, so messages sent at the same time all count.
  const { data: mine, error } = await db.from("travis_member_messages").insert({ member_id: member.id, role: "user", content: parsed.data.message }).select("id").single();
  if (error) return NextResponse.json({ error: "Travis isn't on yet. You can still fill in the form yourself." }, { status: 503 });
  const undo = () => db.from("travis_member_messages").delete().eq("id", mine.id);
  const { count } = await db.from("travis_member_messages").select("id", { count: "exact", head: true }).eq("member_id", member.id).eq("role", "user").gte("created_at", dayAgo);
  if ((count ?? 0) > DAILY_MESSAGES) {
    await undo();
    return NextResponse.json({ error: "That's a lot for one day. Travis will be back tomorrow. If you need someone now, email hello@4everforward.net, or call or text 988 in a crisis." }, { status: 429 });
  }

  const { data } = await db.from("travis_member_messages").select("role, content").eq("member_id", member.id).neq("id", mine.id).order("created_at", { ascending: false }).limit(20);
  const history = ((data ?? []) as ChatMessage[]).reverse();
  while (history[0]?.role === "assistant") history.shift();

  const now = new Date().toLocaleString("en-US", { timeZone: LA, dateStyle: "full", timeStyle: "short" });
  const context = `It is ${now} in Los Angeles.\nYou are talking with ${member.full_name?.trim() || "a member"}.`;

  return travisResponse(async (emit) => {
    try {
      // Not tied to the page staying open: a safety note must still go out.
      const reply = await runTravis({ system: MEMBER_SYSTEM, context, history, message: parsed.data.message, tools: memberTools(db, member, emit), emit });
      await db.from("travis_member_messages").insert({ member_id: member.id, role: "assistant", content: reply });
    } catch (err) {
      await undo();
      throw err;
    }
  });
}
