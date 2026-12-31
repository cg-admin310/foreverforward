// The "Ask Travis" chat on the public pages. No sign-in, nothing saved: the
// page sends the conversation so far with each question. Limits are per server
// instance, so they slow a flood down; they aren't a wall.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { LA } from "@/lib/travis/labels";
import { PUBLIC_SYSTEM, PUBLIC_TOOLS } from "@/lib/travis/public";
import { runTravis, travisEnabled, travisResponse } from "@/lib/travis/run";

export const maxDuration = 120;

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

export async function POST(request: NextRequest) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type a question (up to 600 characters)." }, { status: 400 });
  if (!travisEnabled()) return NextResponse.json({ error: "Travis can't chat right now. Call us at (323) 970-7083 or email hello@4everforward.net." }, { status: 503 });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) return NextResponse.json({ error: "That's a lot of questions at once. Try again in a little while, or call us at (323) 970-7083." }, { status: 429 });

  const { message, history, page } = parsed.data;
  while (history[0]?.role === "assistant") history.shift();
  const now = new Date().toLocaleString("en-US", { timeZone: LA, dateStyle: "full", timeStyle: "short" });
  const context = `It is ${now} in Los Angeles.${page ? ` The visitor is looking at the page ${page}.` : ""}`;

  return travisResponse(async (emit) => {
    await runTravis({ system: PUBLIC_SYSTEM, context, history, message, tools: PUBLIC_TOOLS, emit, signal: request.signal, effort: "low", maxTokens: 4000 });
  });
}
