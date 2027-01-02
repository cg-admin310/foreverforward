"use client";

import type { Ref } from "react";

/**
 * A field people never see and never reach with the Tab key. Bots that fill in
 * every box fill this one too, and the server then saves and sends nothing.
 * Read its value when the form is sent and pass it along as `fax_number`
 * (or the action's `trap`).
 */
export function Trap({ ref }: { ref: Ref<HTMLInputElement> }) {
  return <input ref={ref} type="text" name="fax_number" defaultValue="" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px" />;
}
