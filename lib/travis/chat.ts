import "server-only";
// Where a client's chat is kept. The emailed link and the account have
// separate chats, so a forwarded link never shows what was said while signed in.

import type { AdminClient } from "@/lib/supabase/admin";
import type { Client } from "@/lib/travis/client";
import type { ChatMessage } from "@/lib/travis/types";

export const chatKeys = (c: Client) => (c.via === "link" ? { participant_id: c.person!.id, member_id: null } : { participant_id: null, member_id: c.member!.id });

export function chatRows(db: AdminClient, c: Client, cols: string, opts?: { count: "exact"; head: true }) {
  const q = db.from("travis_member_messages").select(cols, opts);
  return c.via === "link" ? q.eq("participant_id", c.person!.id) : q.eq("member_id", c.member!.id);
}

export async function chatHistory(db: AdminClient, c: Client): Promise<ChatMessage[]> {
  const { data } = await chatRows(db, c, "role, content").order("created_at", { ascending: false }).limit(40);
  return ((data ?? []) as unknown as ChatMessage[]).reverse();
}
