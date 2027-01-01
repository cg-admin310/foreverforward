"use client";

// A map or video from another company. It can set that company's own cookies,
// so nothing is requested from them until the visitor taps the button.

import { useState } from "react";

// Keeps a keyboard user's place: the button they pressed is gone.
const focus = (el: HTMLIFrameElement | null) => el?.focus();

export function OutsideFrame({ src, title, from, button, ...frame }: { src: string; title: string; from: string; button: string } & Pick<React.ComponentProps<"iframe">, "allow" | "referrerPolicy">) {
  const [open, setOpen] = useState(false);
  if (open) {
    return <iframe {...frame} ref={focus} src={src} title={title} allowFullScreen className="absolute inset-0 h-full w-full border-0" />;
  }
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0F1E45] p-4 text-center text-white ff-dark">
      <button type="button" onClick={() => setOpen(true)} className="min-h-12 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
        {button}
      </button>
      <p className="text-sm text-white/85">It comes from {from}, which may set its own cookies.</p>
    </div>
  );
}
