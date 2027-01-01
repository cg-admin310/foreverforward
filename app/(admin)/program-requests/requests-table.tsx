"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, X, UserCheck, ChevronDown, ChevronUp } from "lucide-react";
import { decideProgramRequest, type ProgramRequestRow } from "@/lib/actions/program-requests";
import { lmsProgramLabel } from "@/lib/lms";

// Human labels for the application fields captured from the website form.
const DETAIL_FIELDS: [string, string][] = [
  ["phone", "Phone"],
  ["dateOfBirth", "Date of birth"],
  ["address", "Address"],
  ["city", "City"],
  ["state", "State"],
  ["zip", "ZIP"],
  ["employmentStatus", "Employment"],
  ["itExperience", "IT experience"],
  ["schoolName", "School"],
  ["gradeLevel", "Grade"],
  ["otherChildren", "Also signed up"],
  ["earlierAnswers", "From an earlier sign-up"],
  ["parentGuardianName", "Guardian"],
  ["parentGuardianPhone", "Guardian phone"],
  ["parentGuardianEmail", "Guardian email"],
  ["emergencyContactName", "Emergency contact"],
  ["emergencyContactPhone", "Emergency phone"],
  ["howDidYouHear", "How they heard"],
  ["goals", "Goals"],
  ["barriers", "Barriers"],
  ["referralAgency", "Referred by (agency)"],
  ["referralName", "Referrer's name"],
  ["referralEmail", "Referrer's email"],
];

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-[#FEF4E2] ff-light text-[var(--ff-accent)] border-[#F2A93B]/40",
  approved: "bg-[#E8EEFB] ff-light text-[var(--ff-secondary)] border-[#5B7FD1]/40",
  waitlisted: "bg-[#F0F4F8] text-[#3B5B78] border-[#93b0c8]/40",
  denied: "bg-[#FBEBEB] text-[#9B3B3B] border-[#d99]/40",
};

export function RequestsTable({ requests }: { requests: ProgramRequestRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState("pending");
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = requests.filter((r) => filter === "all" || r.status === filter);

  const decide = async (
    id: string,
    decision: "approved" | "waitlisted" | "denied"
  ) => {
    setBusyId(id);
    await decideProgramRequest(id, decision);
    setBusyId(null);
    startTransition(() => router.refresh());
  };

  return (
    <div className="rounded-2xl border border-[#CBD2E3] bg-white ff-light overflow-hidden">
      <div className="flex flex-wrap gap-2 p-4 border-b border-[#CBD2E3]">
        {["pending", "approved", "waitlisted", "denied", "all"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === f
                ? "bg-[#0F1E45] ff-dark text-white"
                : "bg-[#ECEFF7] ff-light text-[var(--ff-muted)] hover:bg-[#EEEEEE]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center text-[var(--ff-subtle)]">
          <UserCheck className="mx-auto h-8 w-8 text-[var(--ff-accent)]/50" />
          <p className="mt-3">Nothing here.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#EEEEEE]">
          {filtered.map((r) => (
            <div key={r.id} className="p-4">
             <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0F1E45]">
                    {r.member_name || r.member_email}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      STATUS_STYLES[r.status]
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="text-sm text-[var(--ff-subtle)]">
                  {lmsProgramLabel(r.program)} · {r.member_email}
                  {r.member_phone ? ` · ${r.member_phone}` : ""}
                  <span className="ml-2 rounded-full bg-[#ECEFF7] ff-light px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">
                    {r.source === "website" ? "Website" : "Portal"}
                  </span>
                </p>
                {r.status === "approved" && !r.hasLogin && (
                  <p className="mt-1 text-xs text-[var(--ff-accent)]">
                    Approved — access starts when they create a login with this email.
                  </p>
                )}
                {r.message && (
                  <p className="mt-1 whitespace-pre-line text-sm text-[var(--ff-muted)] italic">
                    {/* With brothers and sisters on one request, say whose note it is. */}
                    {Array.isArray(r.details?.otherChildren) && typeof r.details?.firstName === "string" ? `${r.details.firstName}: ` : ""}
                    &ldquo;{r.message}&rdquo;
                  </p>
                )}
                {r.details && Object.keys(r.details).length > 0 && (
                  <button
                    onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--ff-secondary)] hover:text-[var(--ff-secondary)]"
                  >
                    {expandedId === r.id ? (
                      <>
                        Hide application <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        View full application <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={busyId === r.id || r.status === "approved"}
                  onClick={() => decide(r.id, "approved")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEFB] ff-light px-3 py-2 text-sm font-semibold text-[var(--ff-secondary)] border border-[#5B7FD1]/40 disabled:opacity-40 hover:bg-[#e2ecd9]"
                >
                  <Check className="h-4 w-4" /> Approve
                </button>
                <button
                  disabled={busyId === r.id || r.status === "waitlisted"}
                  onClick={() => decide(r.id, "waitlisted")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F0F4F8] px-3 py-2 text-sm font-semibold text-[#3B5B78] border border-[#93b0c8]/40 disabled:opacity-40 hover:bg-[#e4edf4]"
                >
                  <Clock className="h-4 w-4" /> Waitlist
                </button>
                <button
                  disabled={busyId === r.id || r.status === "denied"}
                  onClick={() => decide(r.id, "denied")}
                  className="inline-flex items-center gap-1 rounded-lg bg-white ff-light px-3 py-2 text-sm font-semibold text-[#9B3B3B] border border-[#d99]/40 disabled:opacity-40 hover:bg-[#FBEBEB]"
                >
                  <X className="h-4 w-4" /> Deny
                </button>
              </div>
             </div>
             {expandedId === r.id && r.details && (
               <div className="mt-3 rounded-xl border border-[#EEEEEE] bg-[#F5F7FC] ff-light p-4">
                 <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                   {DETAIL_FIELDS.map(([key, label]) => {
                     const v = r.details?.[key];
                     if (v === undefined || v === null || v === "") return null;
                     return (
                       <div key={key} className="text-sm">
                         <span className="text-[var(--ff-subtle)]">{label}: </span>
                         <span className="text-[#0F1E45]">{Array.isArray(v) ? v.join(" | ") : String(v)}</span>
                       </div>
                     );
                   })}
                 </div>
               </div>
             )}
            </div>
          ))}
        </div>
      )}
      {pending && <div className="p-2 text-center text-xs text-[var(--ff-subtle)]">Updating…</div>}
    </div>
  );
}
