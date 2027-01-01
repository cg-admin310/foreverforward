"use client";

// The reply on a sponsorship packet page: "Let's do it" or "I have a
// question", with what they built carried in.

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { requestPacketReply } from "@/lib/actions/proposals";
import type { Picks } from "./packet-builder";
import { cn } from "@/lib/utils";

const label = "mb-1.5 block text-sm font-semibold text-white";
const field =
  "w-full rounded-xl border border-white/20 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/70 focus:border-[#FFC85C] focus:outline-none focus:ring-2 focus:ring-[#FFC85C]/40";

export function PacketReplyForm({ packetKey, picks, total, lines }: { packetKey: string; picks: Picks; total: string | null; lines: string[] }) {
  const [intent, setIntent] = useState<"yes" | "question">("yes");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border border-[#FFC85C]/40 bg-[#FFC85C]/[0.06] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#FFC85C]" aria-hidden />
        <p className="mt-4 text-xl font-semibold text-white">Thank you. TJ will reply within two business days.</p>
        <p className="mx-auto mt-2 max-w-md leading-relaxed text-white/75">
          {intent === "yes" ? "He'll send the next steps and how to give." : "He'll answer your question, and suggest a call if it helps."}
        </p>
      </div>
    );
  }

  return (
    <form method="post"
      noValidate
      className="space-y-5 rounded-2xl border border-white/15 bg-white/[0.03] p-6 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await requestPacketReply({
            key: packetKey,
            intent,
            email,
            message: message || undefined,
            website,
            picks: Object.entries(picks)
              .filter(([, q]) => q > 0)
              .map(([id, qty]) => ({ id, qty })),
          });
          if (res.success) setSent(true);
          else setError(res.error);
        } catch {
          setError("That didn't go through. Please try again, or email TJ directly.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="text-lg font-semibold text-white">Your reply</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["yes", "Let's do it"],
              ["question", "I have a question"],
            ] as const
          ).map(([id, text]) => (
            <label
              key={id}
              className={cn(
                "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-4 font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFC85C]",
                intent === id ? "border-[#FFC85C] bg-[#FFC85C]/[0.08] text-white" : "border-white/20 text-white/80"
              )}
            >
              <input type="radio" name="intent" value={id} checked={intent === id} onChange={() => setIntent(id)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="rounded-xl bg-white/[0.04] p-4 text-sm text-white/80">
        {lines.length ? (
          <>
            <p className="font-semibold text-white">What you built{total ? `: ${total}` : ""}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {lines.map((l) => (
                <li key={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>Nothing picked yet. That&apos;s fine: tell us what you have in mind.</p>
        )}
      </div>
      <div>
        <label htmlFor="pk-email" className={label}>
          Your email
        </label>
        <input id="pk-email" type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <div>
        <label htmlFor="pk-message" className={label}>
          {intent === "yes" ? "Anything we should know" : "Your question"} <span className="font-normal text-white/60">{intent === "yes" ? "(optional)" : ""}</span>
        </label>
        <textarea id="pk-message" rows={4} className={field} value={message} onChange={(e) => setMessage(e.target.value)} />
      </div>
      <div className="hidden" aria-hidden>
        <label htmlFor="pk-website">Website</label>
        <input id="pk-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-[#F97066]/40 bg-[#F97066]/10 px-4 py-3 text-sm font-medium text-[#FDA29B]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !email.trim() || (intent === "question" && !message.trim())}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 font-semibold text-[#0F1E45] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {busy ? "Sending…" : intent === "yes" ? "Send my yes" : "Send my question"}
      </button>
    </form>
  );
}
