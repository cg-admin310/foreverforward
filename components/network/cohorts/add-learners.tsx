"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { addToClass } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import {
  CLASS_LIST_MAX,
  parseClassList,
  type AddOutcome,
  type AddToClassResult,
  type ParsedClassListLine,
} from "@/lib/network/cohorts";
import { Button, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const PROBLEM: Record<NonNullable<ParsedClassListLine["problem"]>, string> = {
  no_email: "No email",
  bad_email: "Email doesn't look right",
  duplicate: "Listed twice",
};

const OUTCOME: Record<AddOutcome, { label: string; tone: "good" | "warn" | "bad" | "neutral" }> = {
  added: { label: "Added", tone: "good" },
  moved: { label: "Moved in", tone: "good" },
  invited: { label: "Invited", tone: "good" },
  link: { label: "Send link", tone: "warn" },
  waiting: { label: "Waiting", tone: "warn" },
  already: { label: "Already in", tone: "neutral" },
  skipped: { label: "Skipped", tone: "bad" },
};

function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AddLearners({ orgId, classId, closed }: { orgId: string; classId: string; closed: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AddToClassResult | null>(null);

  const parsed = parseClassList(text);
  const ready = parsed.filter((r) => !r.problem);
  const problems = parsed.filter((r) => r.problem);
  const tooMany = ready.length > CLASS_LIST_MAX;

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > 1_000_000) {
      setError("That file is too big. Save it as a CSV with just names and emails.");
      return;
    }
    try {
      setText(await file.text());
      setFileName(file.name);
    } catch {
      setError("Couldn't read that file. Save it as a CSV and try again.");
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await attempt(() =>
      addToClass(
        orgId,
        classId,
        ready.map((r) => ({ fullName: r.fullName, email: r.email }))
      )
    );
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not add the list. Check your connection and try again. Nobody added so far is lost.");
      return;
    }
    setResult(res.data);
    router.refresh();
  };

  if (result) {
    const c = result.counts;
    const summary = [
      c.added + c.moved ? `${c.added + c.moved} added` : null,
      c.invited ? `${c.invited} invited by email` : null,
      c.link ? `${c.link} need a link from you` : null,
      c.waiting ? `${c.waiting} waiting` : null,
      c.already ? `${c.already} already in` : null,
      c.skipped ? `${c.skipped} skipped` : null,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <div className="space-y-4">
        <Notice tone={c.skipped || c.link ? "warn" : "good"}>{summary || "Nothing to add."}</Notice>
        {result.linksCsv && (
          <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm text-[var(--ff-muted)]">
              Some invites couldn&apos;t be emailed. Each link signs in one person once, so send them soon.
            </p>
            <Button variant="outline" size="sm" onClick={() => downloadText(result.linksCsv ?? "", "invite-links.csv")}>
              <Download className="h-4 w-4" aria-hidden />
              Download invite links
            </Button>
          </Panel>
        )}
        <div className="overflow-x-auto rounded-lg border border-[#D5DBEA] bg-white ff-light">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#D5DBEA] text-[var(--ff-subtle)]">
                <th className="px-4 py-2.5 font-medium">Person</th>
                <th className="px-4 py-2.5 font-medium">Result</th>
                <th className="px-4 py-2.5 font-medium">What happened</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r, i) => (
                <tr key={`${r.email}-${i}`} className="border-b border-[#E9EDF6] align-top last:border-0">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{r.fullName || r.email}</p>
                    {r.fullName && <p className="text-[var(--ff-muted)]">{r.email}</p>}
                  </td>
                  <td className="px-4 py-2.5">
                    <Pill tone={OUTCOME[r.outcome].tone}>{OUTCOME[r.outcome].label}</Pill>
                  </td>
                  <td className="px-4 py-2.5 text-[#26345F]">
                    {r.note}
                    {r.inviteLink && (
                      <input
                        className={cn(inputClass, "mt-1.5 font-mono text-xs")}
                        value={r.inviteLink}
                        readOnly
                        aria-label={`Invite link for ${r.fullName || r.email}`}
                        onFocus={(e) => e.currentTarget.select()}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setResult(null);
            setText("");
            setFileName(null);
          }}
        >
          Add more
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {closed && <Notice tone="warn">This class is closed. Reopen it (Overview, Edit) to add people.</Notice>}
      {error && <Notice>{error}</Notice>}
      <Panel className="space-y-3 p-5">
        <div>
          <h2 className="font-semibold">Paste a class list</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">
            One person per line: name and email, separated by a comma or a tab. Copying two columns from a spreadsheet
            works. Up to {CLASS_LIST_MAX} at a time.
          </p>
        </div>
        <textarea
          className={cn(inputClass, "min-h-[160px] resize-y font-mono text-sm")}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setFileName(null);
          }}
          placeholder={"Ana Ruiz, ana@example.org\nMarcus Hill, marcus@example.org"}
          aria-label="Class list"
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#C2CADD] bg-white ff-light px-3 py-1.5 text-sm font-semibold hover:border-[#0F1E45]/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]">
            <Upload className="h-4 w-4" aria-hidden />
            Upload a CSV
            <input
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="sr-only"
              onChange={(e) => {
                void readFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {fileName && <span className="text-sm text-[var(--ff-muted)]">{fileName}</span>}
        </div>
        <p className="text-xs leading-relaxed text-[var(--ff-subtle)]">
          New people get an email invite to set a password. People under 13 can&apos;t be added. Teens join only if your
          organization accepts them, once a parent or guardian agrees.
        </p>
      </Panel>

      {parsed.length > 0 && (
        <Panel className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">
              {ready.length} {ready.length === 1 ? "person" : "people"} to add
              {problems.length > 0 && <span className="font-normal text-[#96291A]">, {problems.length} to fix</span>}
            </h2>
            <Button busy={busy} onClick={submit} disabled={closed || ready.length === 0 || tooMany}>
              Add {ready.length} to the class
            </Button>
          </div>
          {tooMany && (
            <Notice tone="warn">
              That&apos;s more than {CLASS_LIST_MAX}. Add the first {CLASS_LIST_MAX}, then paste the rest.
            </Notice>
          )}
          <div className="max-h-[360px] overflow-auto rounded-lg border border-[#D5DBEA]">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white ff-light">
                <tr className="border-b border-[#D5DBEA] text-[var(--ff-subtle)]">
                  <th className="px-3 py-2 font-medium">Line</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">
                    <span className="sr-only">Problem</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((r) => (
                  <tr key={r.line} className={cn("border-b border-[#E9EDF6] last:border-0", r.problem && "bg-[#FDF0ED]")}>
                    <td className="px-3 py-1.5 tabular-nums text-[var(--ff-subtle)]">{r.line}</td>
                    <td className="px-3 py-1.5">{r.fullName || <span className="text-[var(--ff-subtle)]">No name</span>}</td>
                    <td className="px-3 py-1.5">{r.email || "–"}</td>
                    <td className="px-3 py-1.5">{r.problem && <Pill tone="bad">{PROBLEM[r.problem]}</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
