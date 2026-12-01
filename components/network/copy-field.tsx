"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** A read-only link with a copy button. Shows the full URL for the current site. */
export function CopyField({ label, path }: { label: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const full = () => `${window.location.origin}${path}`;
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-stretch overflow-hidden rounded-lg border border-[#C2CADD] bg-white ff-light">
        <code className="min-w-0 flex-1 truncate px-3 py-2.5 font-mono text-[13px] text-[#26345F]">{path}</code>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(full());
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="flex items-center gap-1.5 border-l border-[#C2CADD] px-3 text-sm font-semibold hover:bg-[#F0F3FA]"
        >
          {copied ? <Check className="h-4 w-4 text-[#2F7A36]" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
