// The one-page PDF of a private sponsor proposal. Only for a live key.

import { getProposal } from "@/lib/proposals/data";
import { renderProposalSummary } from "@/lib/pdf/proposal-summary";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const p = await getProposal(key);
  if (!p) return new Response("Not found", { status: 404 });
  const pdf = await renderProposalSummary(p);
  const name = p.company.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="forever-forward-proposal-${name}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
