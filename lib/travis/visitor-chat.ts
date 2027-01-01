import "server-only";
// The chats anyone can open without signing in: Travis on the main site and
// Sprig in LULA. Nothing is saved: the page sends the conversation so far with
// each question. Limits are per server instance, so they slow a flood down;
// they aren't a wall.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { CONTACT_INFO } from "@/lib/constants";
import { LA } from "@/lib/travis/labels";
import { runTravis, travisEnabled, travisResponse, type TravisTool } from "@/lib/travis/run";

const Body = z.object({
  message: z.string().trim().min(1).max(600),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) })).max(12),
  page: z.string().max(200).regex(/^\/[\w\-/]*$/).optional(),
});

const MINUTE = 60_000;
const DAY = 86_400_000;
const PER_MINUTE = 6;
const PER_DAY = 60;
const EVERYONE_PER_DAY = 1500;
const visits = new Map<string, number[]>();
let everyone: number[] = [];

function allowed(key: string): boolean {
  const now = Date.now();
  everyone = everyone.filter((t) => now - t < DAY);
  const mine = (visits.get(key) ?? []).filter((t) => now - t < DAY);
  if (everyone.length >= EVERYONE_PER_DAY || mine.length >= PER_DAY || mine.filter((t) => now - t < MINUTE).length >= PER_MINUTE) return false;
  everyone.push(now);
  if (visits.size > 5000) visits.clear();
  visits.set(key, [...mine, now]);
  return true;
}

export async function visitorChat(request: NextRequest, who: { name: string; system: string; tools: TravisTool[]; /** Facts that change, like what's open today. */ facts?: () => Promise<string> }): Promise<Response> {
  const reach = `call us at ${CONTACT_INFO.phone} or email ${CONTACT_INFO.email}`;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type a question (up to 600 characters)." }, { status: 400 });
  if (!travisEnabled()) return NextResponse.json({ error: `${who.name} can't chat right now. You can ${reach}.` }, { status: 503 });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) return NextResponse.json({ error: `That's a lot of questions at once. Try again in a little while, or ${reach}.` }, { status: 429 });

  const { message, history, page } = parsed.data;
  while (history[0]?.role === "assistant") history.shift();
  const now = new Date().toLocaleString("en-US", { timeZone: LA, dateStyle: "full", timeStyle: "short" });
  const facts = await who.facts?.();
  const context = [`It is ${now} in Los Angeles.`, page && `They are looking at the page ${page}.`, facts].filter(Boolean).join("\n");
  return travisResponse(async (emit) => {
    await runTravis({ system: who.system, context, history, message, tools: who.tools, emit, signal: request.signal, effort: "low", maxTokens: 4000 });
  }, who.name);
}
