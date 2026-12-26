"use client";

import { Volume2 } from "lucide-react";
import { say } from "@/lib/lula/little/say";

export function SayButton({ text, label = "Hear it again" }: { text: string; label?: string }) {
  return (
    <button type="button" className="little-round" aria-label={label} onClick={() => say(text, true)}>
      <Volume2 className="h-7 w-7" aria-hidden />
    </button>
  );
}
