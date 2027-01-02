"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setMyName } from "@/lib/actions/staff-team";

/** Your own name, which you can fix yourself. */
export function MyName({ name }: { name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const result = await setMyName(value);
    setNote({ ok: result.ok, text: result.message });
    if (result.ok) router.refresh();
    setBusy(false);
  };

  return (
    <form onSubmit={save} className="ff-light rounded-xl border border-[#CBD2E3] bg-white p-4">
      <label htmlFor="my-name" className="block text-sm font-medium text-[#0F1E45]">
        Your name, as staff and families see it
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          id="my-name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={80}
          autoComplete="name"
          className="min-w-[14rem] flex-1 rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45]"
        />
        <button
          type="submit"
          disabled={busy || value.trim() === name.trim() || value.trim().length < 2}
          className="rounded-lg bg-[#0F1E45] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save name"}
        </button>
      </div>
      {note && (
        <p role={note.ok ? "status" : "alert"} className={`mt-2 text-sm ${note.ok ? "text-[#1B6B3A]" : "text-[#B42318]"}`}>
          {note.text}
        </p>
      )}
    </form>
  );
}
