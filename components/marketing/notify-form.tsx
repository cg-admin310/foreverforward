"use client";

import { useId, useRef, useState } from "react";
import { Trap } from "@/components/forms/trap";
import { subscribeToNewsletter } from "@/lib/actions/newsletter";
import { cn } from "@/lib/utils";

/**
 * "Tell me when it's ready": one email field with a real label, inline
 * errors and a status message screen readers announce. Saves to the
 * newsletter list tagged with `source`.
 */
export function NotifyForm({
  source,
  label = "Your email",
  button = "Tell me when it's ready",
  light = false,
  inline = false,
}: {
  source: string;
  label?: string;
  button?: string;
  light?: boolean;
  /** Keep the field and button on one row even on phones. */
  inline?: boolean;
}) {
  const id = useId();
  const trap = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setState("error");
      setMessage("Enter an email address like name@example.com.");
      return;
    }
    setState("sending");
    setMessage("");
    const result = await subscribeToNewsletter(value.toLowerCase(), source, trap.current?.value || undefined);
    if (result.success) {
      setState("done");
      setMessage("You're on the list. We'll email you when it's ready. Unsubscribe any time.");
      setEmail("");
    } else {
      setState("error");
      setMessage("That didn't go through. Try again in a moment.");
    }
  }

  const errorId = `${id}-msg`;
  return (
    <form method="post" onSubmit={onSubmit} noValidate className="w-full max-w-md">
      <label htmlFor={`${id}-email`} className={cn("block text-sm font-semibold", light ? "text-white" : "text-[#0F1E45]")}>
        {label}
      </label>
      <div className={cn("mt-2 flex gap-2", inline ? "flex-row" : "flex-col sm:flex-row")}>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state === "error"}
          aria-describedby={message ? errorId : undefined}
          className={cn(
            "min-h-11 min-w-0 min-w-0 flex-1 rounded-xl border px-4 text-base",
            light
              ? "border-white/40 bg-white/5 text-white placeholder:text-white/60"
              : "border-[#0F1E45]/40 bg-white ff-light text-[#0F1E45] placeholder:text-[var(--ff-subtle)]"
          )}
        />
        <Trap ref={trap} />
        <button
          type="submit"
          disabled={state === "sending"}
          className="min-h-11 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-5 font-semibold text-[#0F1E45] disabled:opacity-60"
        >
          {state === "sending" ? "Saving…" : button}
        </button>
      </div>
      <p
        id={errorId}
        role="status"
        aria-live="polite"
        className={cn("mt-2 min-h-5 text-sm", light ? "text-white/85" : "text-[#0F1E45]")}
      >
        {message}
      </p>
    </form>
  );
}
