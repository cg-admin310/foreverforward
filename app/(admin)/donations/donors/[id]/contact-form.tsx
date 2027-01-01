"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveDonorContact } from "@/lib/actions/donors";

interface Start {
  first_name: string;
  last_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  preferred_contact_method: "email" | "phone" | "mail";
  notes: string;
}

const FIELDS: [keyof Start, string][] = [
  ["first_name", "First name"], ["last_name", "Last name"], ["phone", "Phone"], ["address_line1", "Address"],
  ["address_line2", "Apartment or suite"], ["city", "City"], ["state", "State"], ["zip_code", "ZIP code"],
];

export function ContactForm({ id, hasEmail, start: initial }: { id: string; hasEmail: boolean; start: Start }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const set = (k: keyof Start, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <form method="post"
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveDonorContact(id, { ...form, email }).catch(() => null);
          setNote(res?.success ? "Saved." : res?.error ?? "That didn't save. Please try again.");
          if (res?.success) router.refresh();
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([k, label]) => (
          <label key={k} className="text-sm font-medium">
            {label}
            <Input className="mt-1" value={form[k]} onChange={(e) => set(k, e.target.value)} required={k === "first_name"} />
          </label>
        ))}
        {!hasEmail && (
          <label className="text-sm font-medium">
            Email, if you have it now
            <Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        <label className="text-sm font-medium">
          Best way to reach them
          <select value={form.preferred_contact_method} onChange={(e) => set("preferred_contact_method", e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#CBD2E3] bg-white ff-light px-3 text-sm">
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="mail">Mail</option>
          </select>
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium">
        Notes, for staff only
        <Textarea className="mt-1" rows={4} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="How you met, calls you've had, what they care about" />
      </label>
      <div className="mt-4 flex items-center gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save details"}</Button>
        <p role="status" className="text-sm text-[#5A6688]">{note}</p>
      </div>
    </form>
  );
}
