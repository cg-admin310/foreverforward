// The one-page summary for funders, as a PDF. Public; built from the same data
// as /for-funders.

import { renderFunderSummary } from "@/lib/pdf/funder-summary";

export async function GET() {
  const pdf = await renderFunderSummary();
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="forever-forward-funder-summary.pdf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
