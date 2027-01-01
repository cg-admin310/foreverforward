// "Ask Sprig" in LULA: help for parents and guardians. No sign-in needed and
// nothing saved. A kid who's signed in can't use it, whatever the page shows.

import { NextResponse, type NextRequest } from "next/server";
import { getLulaPlayer, hasFamily } from "@/lib/lula/server";
import { SPRIG_SYSTEM, SPRIG_TOOLS, sprigFacts } from "@/lib/travis/sprig";
import { lulaToday } from "@/lib/travis/today";
import { visitorChat } from "@/lib/travis/visitor-chat";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const [player, family] = await Promise.all([getLulaPlayer(), hasFamily()]);
  if (player?.school) return NextResponse.json({ error: "Sprig's help desk is for grown-ups. Ask your parent or guardian to come look." }, { status: 403 });
  return visitorChat(request, { name: "Sprig", system: SPRIG_SYSTEM, tools: SPRIG_TOOLS, facts: async () => `${sprigFacts(family)}\n${await lulaToday()}` });
}
