// The link in a client's email. Trades the key for a cookie and moves on to
// /my, so the key isn't left in the address bar or passed to other sites.

import { NextResponse, type NextRequest } from "next/server";
import { getOptionalMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { CLIENT_COOKIE, readKey } from "@/lib/travis/links";

export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  // A relative address, so it works on whatever host the link was opened on.
  const res = new NextResponse(null, { status: 303, headers: { Location: "/my" } });
  const id = readKey(key);
  if (!id) return res;
  const db = createAdminClient();
  const { data } = await db.from("client_links").select("id, participant:participants(id, email)").eq("id", id).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
  const p = data?.participant as unknown as { id: string; email: string } | undefined;
  if (!p) return res;
  res.cookies.set(CLIENT_COOKIE, key, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 12 * 60 * 60 });
  await db.from("client_links").update({ opened_at: new Date().toISOString() }).eq("id", id);
  // Opening the email while signed in under the same address proves it's
  // theirs, so the account can be connected to the case.
  const member = await getOptionalMember();
  if (member && !member.participant_id && member.email.toLowerCase() === p.email.trim().toLowerCase()) {
    await db.from("members").update({ participant_id: p.id }).eq("id", member.id).is("participant_id", null);
  }
  return res;
}
