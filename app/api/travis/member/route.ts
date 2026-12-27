// A client's chat with Travis, from their account or from the private link in
// an email. Streams newline-delimited events.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientName, currentClient } from "@/lib/travis/client";
import { LA } from "@/lib/travis/labels";
import { DAILY_MESSAGES, MEMBER_SYSTEM, memberTools } from "@/lib/travis/member";
import { chatRows, chatKeys } from "@/lib/travis/chat";
import { runTravis, travisEnabled, travisResponse } from "@/lib/travis/run";
import type { ChatMessage } from "@/lib/travis/types";

export const maxDuration = 300;

const Body = z.object({ message: z.string().trim().min(1).max(5000), via: z.enum(["link", "account"]) });
const OFF = "Travis can't chat right now. You can still fill in the form and book a time yourself.";

export async function POST(request: NextRequest) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type a message (up to 5,000 characters)." }, { status: 400 });
  const db = createAdminClient();
  const client = await currentClient(parsed.data.via, db);
  if (!client) return NextResponse.json({ error: parsed.data.via === "link" ? "This page timed out. Open the link in your email again." : "Sign in again to talk with Travis." }, { status: 403 });
  if (!travisEnabled()) return NextResponse.json({ error: OFF }, { status: 503 });

  // Saved before the reply, so messages sent at the same time all count.
  const keys = chatKeys(client);
  const { data: mine, error } = await db.from("travis_member_messages").insert({ ...keys, role: "user", content: parsed.data.message }).select("id").single();
  if (error) return NextResponse.json({ error: OFF }, { status: 503 });
  const undo = () => db.from("travis_member_messages").delete().eq("id", mine.id);
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await chatRows(db, client, "id", { count: "exact", head: true }).eq("role", "user").gte("created_at", dayAgo);
  if ((count ?? 0) > DAILY_MESSAGES) {
    await undo();
    return NextResponse.json({ error: "That's a lot for one day. Travis will be back tomorrow. If you need someone now, email hello@4everforward.net, or call or text 988 in a crisis." }, { status: 429 });
  }

  const { data } = await chatRows(db, client, "role, content").neq("id", mine.id).order("created_at", { ascending: false }).limit(20);
  const history = ((data ?? []) as unknown as ChatMessage[]).reverse();
  while (history[0]?.role === "assistant") history.shift();

  const now = new Date().toLocaleString("en-US", { timeZone: LA, dateStyle: "full", timeStyle: "short" });
  const context = [
    `It is ${now} in Los Angeles.`,
    `You are talking with ${clientName(client) || "a member"}.`,
    client.via === "link"
      ? "They opened a private link from an email; they don't need an account. On this page they can fill in the intake, book a time and see their next steps."
      : "They're signed in to the Learning Network. On this page they can fill in the intake, book a time, see their next steps, and ask about their courses.",
  ].join("\n");

  return travisResponse(async (emit) => {
    try {
      // Not tied to the page staying open: a safety note must still go out.
      const reply = await runTravis({ system: MEMBER_SYSTEM, context, history, message: parsed.data.message, tools: memberTools(db, client, emit), emit });
      await db.from("travis_member_messages").insert({ ...keys, role: "assistant", content: reply });
    } catch (err) {
      await undo();
      throw err;
    }
  });
}
