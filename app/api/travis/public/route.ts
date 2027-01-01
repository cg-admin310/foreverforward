// The "Ask Travis" chat on the public pages. No sign-in, nothing saved.

import type { NextRequest } from "next/server";
import { PUBLIC_SYSTEM, PUBLIC_TOOLS } from "@/lib/travis/public";
import { lulaToday } from "@/lib/travis/today";
import { visitorChat } from "@/lib/travis/visitor-chat";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  return visitorChat(request, { name: "Travis", system: PUBLIC_SYSTEM, tools: PUBLIC_TOOLS, facts: lulaToday });
}
