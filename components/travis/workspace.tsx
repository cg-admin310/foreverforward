"use client";

// The case manager's desk: cases on the left, the open case in the middle,
// Travis on the right. On a phone, one at a time.

import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { clearChat, decideAction, loadCase, loadCaseload } from "@/lib/actions/travis";
import { whenLA } from "@/lib/travis/labels";
import type { CaseFile, CaseRow, ChatMessage, StaffDay, TravisAction } from "@/lib/travis/types";
import { ActionForm } from "./action-forms";
import { CaseView } from "./case-view";
import { TravisChat } from "./chat";
import { StaffHome } from "./staff-day";
import { AddPersonDialog, BookingDialog } from "./staff-dialogs";

interface Chat {
  /** Changes when a different chat is opened, so the chat starts fresh. */
  key: string;
  messages: ChatMessage[];
  actions: TravisAction[];
}

export function TravisWorkspace({
  staffFirstName,
  initialCases,
  initialDay,
  initialFile,
  initialChat,
}: {
  staffFirstName: string;
  initialCases: CaseRow[];
  initialDay: StaffDay;
  initialFile: CaseFile | null;
  initialChat: { messages: ChatMessage[]; actions: TravisAction[] };
}) {
  const [cases, setCases] = useState(initialCases);
  const [day, setDay] = useState(initialDay);
  const [dialog, setDialog] = useState<"booking" | "add" | null>(null);
  const [file, setFile] = useState(initialFile);
  const [chat, setChat] = useState<Chat>({ key: initialFile?.id ?? "all", ...initialChat });
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "attention">("all");
  const [tab, setTab] = useState<"cases" | "case" | "travis">("case");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.programLabel.toLowerCase().includes(q)) && (filter === "all" || c.attention.length));
  }, [cases, query, filter]);
  const needing = cases.filter((c) => c.attention.length).length;

  const open = useCallback(async (id: string | null) => {
    setLoading(true);
    if (id === null) {
      const r = await loadCaseload();
      if (r.success) {
        setFile(null);
        setCases(r.data.cases);
        setDay(r.data.day);
        setTab("case");
        setChat({ key: "all", messages: r.data.messages, actions: r.data.actions });
        window.history.replaceState(null, "", "/travis");
      } else toast.error(r.error);
    } else {
      const r = await loadCase(id);
      if (r.success) {
        setFile(r.data.file);
        setChat({ key: id, messages: r.data.messages, actions: r.data.actions });
        setTab("case");
        window.history.replaceState(null, "", `/travis?case=${id}`);
      } else toast.error(r.error);
    }
    setLoading(false);
  }, []);

  /** Reload the facts without touching the chat. */
  const refresh = useCallback(async () => {
    const [list, one] = await Promise.all([loadCaseload(), file ? loadCase(file.id) : null]);
    if (list.success) {
      setCases(list.data.cases);
      setDay(list.data.day);
    }
    if (one?.success) setFile(one.data.file);
  }, [file]);

  const removeAction = (id: string) => setChat((c) => ({ ...c, actions: c.actions.filter((a) => a.id !== id) }));
  const first = file?.name.split(" ")[0];

  return (
    <div className="flex h-[calc(100dvh-6rem)] min-h-[34rem] flex-col lg:h-[calc(100dvh-7rem)]">
      <div className="mb-3 flex gap-1 rounded-lg bg-[#E3E8F3] p-1 xl:hidden" role="tablist" aria-label="Case desk">
        {(["cases", "case", "travis"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn("min-h-10 flex-1 rounded-md text-sm font-semibold text-[#0F1E45] disabled:opacity-40", tab === t && "bg-white shadow-sm")}
          >
            {t === "cases" ? "Cases" : t === "case" ? (first ?? "Today") : "Travis"}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-xl border border-[#CBD2E3] bg-white ff-light xl:grid-cols-[17rem_minmax(0,1fr)_25rem]">
        {/* Cases */}
        <div className={cn("min-h-0 flex-col border-[#CBD2E3] xl:flex xl:border-r", tab === "cases" ? "flex" : "hidden")}>
          <div className="space-y-3 border-b border-[#CBD2E3] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F1E45]">Your cases</h2>
              {file && (
                <button type="button" onClick={() => open(null)} className="min-h-8 text-sm text-[var(--ff-secondary)] hover:underline">
                  Today
                </button>
              )}
            </div>
            <label className="relative block">
              <span className="sr-only">Search cases</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ff-subtle)]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or program" className="h-10 w-full rounded-lg border border-[#CBD2E3] pl-9 pr-3 text-sm text-[#0F1E45]" />
            </label>
            <div className="flex gap-4 text-sm">
              {(["all", "attention"] as const).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn("min-h-8 border-b-2 border-transparent text-[var(--ff-muted)]", filter === f && "border-[#F2A93B] font-semibold text-[#0F1E45]")}>
                  {f === "all" ? `All ${cases.length}` : `Need a look ${needing}`}
                </button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {shown.map((c) => (
              <li key={c.id} className="border-b border-[#E3E8F3]">
                <button
                  type="button"
                  onClick={() => open(c.id)}
                  aria-current={file?.id === c.id || undefined}
                  className={cn("w-full px-4 py-3 text-left hover:bg-[#F5F7FC]", file?.id === c.id && "bg-[#FEF4E2] hover:bg-[#FEF4E2]")}
                >
                  <span className="flex items-center gap-2 font-medium text-[#0F1E45]">
                    {c.attention.length > 0 && (
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", c.attention[0].level === "urgent" ? "bg-[#C2362B]" : "bg-[#F2A93B]")}>
                        <span className="sr-only">{c.attention[0].level === "urgent" ? "Urgent" : "Needs a look"}</span>
                      </span>
                    )}
                    {c.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">
                    {c.attention[0]?.text ?? (c.nextAppointment ? `Next: ${whenLA(c.nextAppointment)}` : c.programLabel)}
                  </span>
                </button>
              </li>
            ))}
            {shown.length === 0 && (
              <li className="p-4 text-sm text-[var(--ff-muted)]">
                {cases.length === 0 ? "No open cases yet. They show up here when a participant is assigned to you or sends in an intake." : "No cases match."}
              </li>
            )}
          </ul>
        </div>

        {/* The open case */}
        <div className={cn("min-h-0 overflow-y-auto xl:block", tab === "case" ? "block" : "hidden", loading && "opacity-60")}>
          {file ? (
            <CaseView key={file.id} file={file} onChanged={refresh} />
          ) : (
            <StaffHome name={staffFirstName} cases={cases} day={day} onOpen={open} onBooking={() => setDialog("booking")} onAdd={() => setDialog("add")} />
          )}
        </div>

        {/* Travis */}
        <div className={cn("min-h-0 flex-col border-[#CBD2E3] xl:flex xl:border-l", tab === "travis" ? "flex" : "hidden")}>
          <div className="flex min-h-14 items-center justify-between gap-2 border-b border-[#CBD2E3] px-4 py-2">
            <div className="min-w-0">
              <p className="font-semibold text-[#0F1E45]">Travis</p>
              <p className="truncate text-xs text-[var(--ff-muted)]">{file ? `Talking about ${file.name}` : "Talking about all your cases"}</p>
            </div>
            <div className="flex shrink-0 gap-3 text-sm">
              {file && (
                <button type="button" onClick={() => open(null)} className="inline-flex min-h-9 items-center gap-1 text-[var(--ff-secondary)] hover:underline">
                  <ArrowLeft className="h-4 w-4" /> All cases
                </button>
              )}
              <button
                type="button"
                className="min-h-9 text-[var(--ff-secondary)] hover:underline"
                onClick={async () => {
                  const r = await clearChat(file?.id ?? null);
                  if (r.success) setChat((c) => ({ ...c, key: `${file?.id ?? "all"}-${Date.now()}`, messages: [] }));
                  else toast.error(r.error);
                }}
              >
                New chat
              </button>
            </div>
          </div>
          <TravisChat
            key={chat.key}
            endpoint="/api/travis/staff"
            body={{ caseId: file?.id ?? null }}
            initial={chat.messages}
            placeholder={file ? `Ask about ${first}` : "Ask about your cases"}
            intro={
              file
                ? `I've got ${first}'s case open. I can look at where they are, help you plan, or draft something for you to approve.`
                : "Ask me who needs you today, or tell me what happened and I'll write it up."
            }
            suggestions={
              file
                ? [`Catch me up on ${first} before I call.`, file.intakeState === "sent" ? `Turn ${first}'s intake into three next steps.` : `Find a time this week to call ${first}.`, `Draft a friendly check-in email to ${first}.`]
                : ["Who should I reach out to first today?", "What's on my calendar today?", "Who still hasn't sent their intake?"]
            }
            onEvent={(e) => {
              if (e.t === "action") setChat((c) => ({ ...c, actions: [...c.actions, e.action] }));
            }}
            below={chat.actions.map((a) => (
              <ActionForm
                key={a.id}
                kind={a.kind}
                personName={a.participantName}
                initial={a.payload}
                drafted
                onCancel={async () => {
                  const r = await decideAction(a.id, "dismiss");
                  if (!r.success) toast.error(r.error);
                  removeAction(a.id);
                }}
                onGo={async (payload) => {
                  const r = await decideAction(a.id, "approve", payload);
                  if (!r.success) return r.error;
                  toast.success(r.data);
                  removeAction(a.id);
                  refresh();
                  return null;
                }}
              />
            ))}
          />
        </div>
      </div>
      <BookingDialog open={dialog === "booking"} onClose={() => setDialog(null)} onSaved={refresh} />
      <AddPersonDialog open={dialog === "add"} onClose={() => setDialog(null)} onAdded={(id) => { void refresh(); void open(id); }} />
    </div>
  );
}
