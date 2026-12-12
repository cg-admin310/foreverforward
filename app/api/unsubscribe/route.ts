// One-click unsubscribe (RFC 8058): Gmail and Apple Mail POST here from their
// own "Unsubscribe" button, using the List-Unsubscribe header on our emails.
// A plain visit (GET) goes to the page, which asks before doing anything, so
// link scanners can't unsubscribe people.

import { unsubscribe } from "@/lib/actions/unsubscribe";

export async function POST(req: Request) {
  const q = new URL(req.url).searchParams;
  const res = await unsubscribe(q.get("list") ?? "", q.get("e") ?? "", q.get("t") ?? "");
  return new Response(res.success ? "Unsubscribed." : res.error, { status: res.success ? 200 : 400 });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  url.pathname = "/unsubscribe";
  return Response.redirect(url, 303);
}
