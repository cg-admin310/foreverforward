"use client";

// The two short request forms: bring a program to us, and work with us.

import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { askToJoinTeam, requestVisit, type RequestResult, type TeamInput, type VisitInput } from "@/lib/actions/site-requests";
import { EXPERIENCES } from "@/lib/data/experiences";
import { TEAM_ROLES } from "@/lib/data/team-roles";

function useRequest<T extends Record<string, string>>(start: T, send: (v: T) => Promise<RequestResult>, prefix: string) {
  const [values, setValues] = useState(start);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [wrong, setWrong] = useState<{ field?: string; error: string } | null>(null);
  const bind = (k: keyof T & string) => ({
    id: `${prefix}-${k}`,
    name: k,
    value: values[k],
    error: wrong?.field === k ? wrong.error : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = e.target.value;
      setValues((v) => ({ ...v, [k]: value }));
      setWrong((w) => (w?.field === k ? null : w));
    },
  });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setWrong(null);
    const res = await send(values).catch((): RequestResult => ({ success: false, error: "That didn't go through, and nothing was sent. Check your connection and try again." }));
    setBusy(false);
    if (res.success) return setSent(true);
    setWrong(res);
    if (res.field) document.getElementById(`${prefix}-${res.field}`)?.focus();
  };
  return { values, bind, submit, busy, sent, wrong };
}

function Shell({ onSubmit, busy, sent, wrong, button, done, after, trap, children }: { onSubmit: (e: FormEvent) => void; busy: boolean; sent: boolean; wrong: { field?: string; error: string } | null; button: string; done: { title: string; body: string }; after: string; trap: ReturnType<ReturnType<typeof useRequest>["bind"]>; children: ReactNode }) {
  if (sent) {
    return (
      <div role="status" className="rounded-2xl bg-[#FEF4E2] p-6 ff-light sm:p-8">
        <p className="text-2xl font-extrabold tracking-tight text-[#0F1E45]">{done.title}</p>
        <p className="mt-2 max-w-md leading-relaxed text-[#33405F]">{done.body}</p>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl border border-[#CBD2E3] bg-white p-5 ff-light sm:grid-cols-2 sm:p-8">
      {children}
      {/* Left empty by people; bots fill it. */}
      <div className="hidden" aria-hidden>
        <label htmlFor={trap.id}>Website</label>
        <input id={trap.id} name={trap.name} value={trap.value} onChange={trap.onChange} tabIndex={-1} autoComplete="off" />
      </div>
      {wrong && !wrong.field && (
        <p role="alert" className="rounded-xl bg-[#FEF3F2] px-4 py-3 font-medium text-[#B42318] sm:col-span-2">
          {wrong.error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#F2A93B] px-7 font-semibold text-[#0F1E45] hover:bg-[#FFC85C] disabled:opacity-60 sm:w-auto">
          {busy ? "Sending…" : button}
        </button>
        <p className="mt-3 text-sm text-[#4A5677]">{after}</p>
      </div>
    </form>
  );
}

export function VisitForm({ program = "" }: { program?: string }) {
  const f = useRequest<VisitInput>({ name: "", email: "", phone: "", organization: "", program, room: "", dates: "", size: "", ages: "", message: "", website: "" }, requestVisit, "visit");
  return (
    <Shell
      onSubmit={f.submit}
      busy={f.busy}
      sent={f.sent}
      wrong={f.wrong}
      trap={f.bind("website")}
      button="Ask for a visit"
      done={{ title: "We got your request.", body: "We'll reach out within a few business days to talk through your group, your space and your dates. Check your email for a copy." }}
      after="We reply within a few business days. Asking doesn't commit you to anything."
    >
      <SelectField label="Which program?" required className="sm:col-span-2" {...f.bind("program")}>
        <option value="">Pick one</option>
        {EXPERIENCES.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </SelectField>
      {f.values.program === "bring_escape_tower" && (
        <SelectField label="Ready-made or custom?" className="sm:col-span-2" {...f.bind("room")}>
          <option value="">Pick one</option>
          <option value="ready">Ready-made: we pick from your rooms</option>
          <option value="custom">Custom: made for our lesson</option>
          <option value="unsure">Not sure yet</option>
        </SelectField>
      )}
      <TextField label="Your name" required autoComplete="name" {...f.bind("name")} />
      <TextField label="School or organization" required autoComplete="organization" {...f.bind("organization")} />
      <TextField label="Email" required type="email" autoComplete="email" {...f.bind("email")} />
      <TextField label="Phone" type="tel" autoComplete="tel" {...f.bind("phone")} />
      <TextField label="How many people?" placeholder="For example, 24" {...f.bind("size")} />
      <TextField label="Ages or grades" placeholder="For example, 5th grade" {...f.bind("ages")} />
      <TextField label="When are you thinking?" className="sm:col-span-2" placeholder="For example, a Friday in March" {...f.bind("dates")} />
      <TextAreaField label="Anything else we should know?" className="sm:col-span-2" rows={3} {...f.bind("message")} />
    </Shell>
  );
}

export function TeamForm({ role = "" }: { role?: string }) {
  const f = useRequest<TeamInput>({ name: "", email: "", phone: "", role, message: "", website: "" }, askToJoinTeam, "team");
  return (
    <Shell
      onSubmit={f.submit}
      busy={f.busy}
      sent={f.sent}
      wrong={f.wrong}
      trap={f.bind("website")}
      button="Send it"
      done={{ title: "Thank you. We got it.", body: "A person on our team will read it and reach out within a week. Check your email for what happens next." }}
      after="A person reads every one. We reply within a week."
    >
      <SelectField label="Which role?" required className="sm:col-span-2" {...f.bind("role")}>
        <option value="">Pick one</option>
        {TEAM_ROLES.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Your name" required className="sm:col-span-2" autoComplete="name" {...f.bind("name")} />
      <TextField label="Email" required type="email" autoComplete="email" {...f.bind("email")} />
      <TextField label="Phone" type="tel" autoComplete="tel" {...f.bind("phone")} />
      <TextAreaField
        label="Tell us about yourself"
        required
        className="sm:col-span-2"
        rows={5}
        hint="What have you done that fits this work, and when are you free? A few sentences is plenty. You can add a link to a resume or a profile."
        {...f.bind("message")}
      />
    </Shell>
  );
}
