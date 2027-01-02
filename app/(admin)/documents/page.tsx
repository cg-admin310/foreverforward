import Link from "next/link";
import { RecordEmpty, RecordError, RecordPage, recordCard, recordTag } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { EVENT_TIMEZONE } from "@/lib/event-time";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Documents" };

const TYPES: Record<string, string> = {
  proposal: "Proposal",
  contract: "Contract",
  certificate: "Certificate",
  assessment: "Assessment",
  qbr_report: "Quarterly review",
  invoice: "Invoice",
  other: "Other",
};

interface Row {
  id: string;
  title: string;
  document_type: string;
  status: string;
  created_at: string;
  client: { id: string; organization_name: string } | null;
  participant: { id: string; first_name: string; last_name: string } | null;
}

export default async function DocumentsPage() {
  await getStaffFor("/documents");
  const db = await createServerSupabaseClient();
  const { data, error } = await db
    .from("documents")
    .select(
      "id, title, document_type, status, created_at, client:msp_clients(id, organization_name), participant:participants(id, first_name, last_name)"
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) console.error("Error loading documents:", error);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <RecordPage title="Documents" intro="Proposals, contracts and other files saved for clients and participants, newest first.">
      {error ? (
        <RecordError>The documents didn&apos;t load. Refresh the page to try again.</RecordError>
      ) : rows.length === 0 ? (
        <RecordEmpty title="No documents yet">
          Open a client and choose Documents to write a proposal or contract. It will show up here.
        </RecordEmpty>
      ) : (
        <>
        {rows.length >= 200 && <p className="text-sm font-medium text-[#8A5A00]">Only the newest 200 documents load here. Open a client or a participant to see all of theirs.</p>}
        <div className={`${recordCard} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#CBD2E3] bg-[#F5F7FC] text-[var(--ff-muted)]">
              <tr>
                {["Document", "Type", "For", "Status", "Created"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD2E3]">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium text-[#0F1E45]">{row.title}</td>
                  <td className="px-4 py-3 text-[var(--ff-muted)]">{TYPES[row.document_type] ?? row.document_type}</td>
                  <td className="px-4 py-3">
                    {row.client ? (
                      <Link href={`/clients/${row.client.id}`} className="text-[var(--ff-accent)] underline-offset-2 hover:underline">
                        {row.client.organization_name}
                      </Link>
                    ) : row.participant ? (
                      <Link
                        href={`/program-management/participants/${row.participant.id}`}
                        className="text-[var(--ff-accent)] underline-offset-2 hover:underline"
                      >
                        {row.participant.first_name} {row.participant.last_name}
                      </Link>
                    ) : (
                      <span className="text-[var(--ff-subtle)]">Not linked</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`${recordTag} capitalize`}>{row.status}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[var(--ff-muted)]">
                    {new Date(row.created_at).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: EVENT_TIMEZONE })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </RecordPage>
  );
}
