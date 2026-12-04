// The one-page PDF of a private page: a printer proposal, or a person's
// sponsorship packet (with the picks they made, from ?picks=id:qty,id:qty).
// Only for a live key.

import { getPacket, getPacketAmounts, getProposal } from "@/lib/proposals/data";
import { renderPacketSummary, renderProposalSummary } from "@/lib/pdf/proposal-summary";
import { SPONSOR_OPTIONS } from "@/lib/data/sponsorship";

const HEADERS = { "Content-Type": "application/pdf", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const p = await getProposal(key);
  if (p) {
    const pdf = await renderProposalSummary(p);
    const name = p.company.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return new Response(new Uint8Array(pdf), { headers: { ...HEADERS, "Content-Disposition": `attachment; filename="forever-forward-proposal-${name}.pdf"` } });
  }
  const k = await getPacket(key);
  if (!k) return new Response("Not found", { status: 404 });
  const raw = new URL(req.url).searchParams.get("picks") ?? "";
  const valid = new Set(SPONSOR_OPTIONS.map((o) => o.id));
  const picks = raw
    .split(",")
    .map((x) => x.split(":"))
    .map(([id, q]) => ({ id, qty: Math.max(1, Math.min(30, Number.parseInt(q ?? "1", 10) || 1)) }))
    .filter((x) => valid.has(x.id))
    .slice(0, 20);
  const pdf = await renderPacketSummary(k, await getPacketAmounts(), picks.length ? picks : k.interests.map((id) => ({ id, qty: 1 })));
  return new Response(new Uint8Array(pdf), { headers: { ...HEADERS, "Content-Disposition": 'attachment; filename="forever-forward-sponsorship-packet.pdf"' } });
}
