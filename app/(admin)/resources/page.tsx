import { RecordEmpty, RecordError, RecordPage, recordCard, recordTag } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resources" };

interface Row {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  website: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  eligibility_requirements: string | null;
  is_verified: boolean | null;
}

/** Only real web addresses become links. */
const webLink = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null);

export default async function ResourcesPage() {
  await getStaffFor("/resources");
  const db = await createServerSupabaseClient();
  const { data, error } = await db
    .from("resources")
    .select(
      "id, name, category, description, contact_name, contact_phone, website, address_line1, city, state, zip_code, eligibility_requirements, is_verified"
    )
    .eq("is_active", true)
    .order("category")
    .order("name");
  if (error) console.error("Error loading resources:", error);
  const rows = (data ?? []) as Row[];

  return (
    <RecordPage title="Resources" intro="Places to send families for food, housing, childcare, work and more.">
      {error ? (
        <RecordError>The resources didn&apos;t load. Refresh the page to try again.</RecordError>
      ) : rows.length === 0 ? (
        <RecordEmpty title="No resources saved yet" />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const place = [row.address_line1, row.city, [row.state, row.zip_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
            const site = webLink(row.website);
            return (
              <li key={row.id} className={`${recordCard} space-y-3 p-4 text-sm`}>
                <div>
                  <h2 className="text-base font-semibold text-[#0F1E45]">{row.name}</h2>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {row.category && <span className={recordTag}>{row.category}</span>}
                    {!row.is_verified && <span className={recordTag}>Not checked yet</span>}
                  </div>
                </div>
                {row.description && <p className="text-[var(--ff-muted)]">{row.description}</p>}
                <div className="space-y-1 text-[var(--ff-muted)]">
                  {row.contact_name && <p>{row.contact_name}</p>}
                  {place && <p>{place}</p>}
                  {row.contact_phone && (
                    <a href={`tel:${row.contact_phone}`} className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.contact_phone}
                    </a>
                  )}
                  {site && (
                    <a href={site} target="_blank" rel="noopener noreferrer" className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      Website
                    </a>
                  )}
                </div>
                {row.eligibility_requirements && (
                  <p className="text-[var(--ff-muted)]">Who can use it: {row.eligibility_requirements}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </RecordPage>
  );
}
