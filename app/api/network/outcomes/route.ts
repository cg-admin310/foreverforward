// Outcomes downloads: the per-learner CSV and the one-page summary PDF.
//
//   /api/network/outcomes?view=org&org=<org id>&course=&class=&from=&to=&format=csv|pdf
//     An organization's own report. Admins of that org (and Forever Forward
//     staff, who are admins everywhere). CSV has names and adult survey
//     comments; never demographic answers.
//   /api/network/outcomes?view=network&org=&course=&class=&from=&to=&format=csv|pdf
//     Forever Forward's combined report. Staff only. No names, no comments.
//
// The PDF's numbers are computeOutcomes(); the CSV's rows are
// outcomeLearnerRows(). Both read the same SQL, so they agree.

import { authorizeOrg, authorizeStaff, getViewer } from "@/lib/network/access";
import {
  computeOutcomes,
  csvLookups,
  describeFilters,
  filtersFromParams,
  outcomeLearnerRows,
  outcomesCsv,
} from "@/lib/network/outcomes-core";
import { renderOutcomesSummary } from "@/lib/network/pdf-outcomes";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

function fileName(base: string, f: { from?: string; to?: string }, ext: string): string {
  const range = f.from || f.to ? `-${f.from ?? "start"}-to-${f.to ?? "today"}` : "";
  return `${base}-outcomes${range}.${ext}`.replace(/[^a-z0-9.-]+/gi, "-").toLowerCase();
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const view = url.searchParams.get("view") === "network" ? "network" : "org";
  const format = url.searchParams.get("format") === "pdf" ? "pdf" : "csv";
  const filters = filtersFromParams(url.searchParams);

  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download this report.", { status: 401 });

  let heading: string;
  let base: string;
  if (view === "org") {
    if (!filters.orgId) return new Response("Pick an organization.", { status: 400 });
    const access = await authorizeOrg(filters.orgId, "admin");
    if (!access) return new Response("Only an admin of this organization can download its reports.", { status: 403 });
    heading = access.org.name;
    base = access.org.slug;
  } else {
    if (!(await authorizeStaff())) return new Response("Only Forever Forward staff can download this report.", { status: 403 });
    heading = "Learning Network";
    base = "network";
  }

  const db = createAdminClient();
  try {
    if (format === "pdf") {
      const [report, filterLines] = await Promise.all([computeOutcomes(db, filters), describeFilters(db, filters)]);
      const pdf = await renderOutcomesSummary({ heading, filterLines, report });
      return new Response(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${fileName(base, filters, "pdf")}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    // Comments only ever in an organization's own CSV.
    const rows = await outcomeLearnerRows(db, filters, { comments: view === "org" });
    const look = await csvLookups(db, rows, view);
    return new Response(outcomesCsv(rows, view, look), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName(base, filters, "csv")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Could not build the report. Try again in a minute.", { status: 500 });
  }
}
