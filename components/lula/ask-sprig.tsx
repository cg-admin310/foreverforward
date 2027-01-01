"use client";

// Sprig helps grown-ups in LULA. He flies in to check on you, asks if you need a
// hand, then tucks himself away as a small button. He never comes while you're
// typing, and once you've talked with him he waits to be asked.

import dynamic from "next/dynamic";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatWindow } from "@/components/travis/window";

const TravisChat = dynamic(() => import("@/components/travis/chat").then((m) => m.TravisChat), { ssr: false });

const OPEN = "lula:ask-sprig";
/** Link here from anywhere to open the chat on arrival. */
export const ASK_SPRIG = "/lula/grown-ups#ask-sprig";
/** Where somebody who isn't signed in may be a parent looking around. */
const PAGES = ["/lula/grown-ups", "/lula/family", "/lula/sign-in"];
export const sprigIsHere = (path: string) => path === "/lula" || PAGES.some((p) => path.startsWith(p));
export const openSprig = () => window.dispatchEvent(new Event(OPEN));

const NEW = ["How do I get started?", "Is it really free?", "How do you keep my kid safe?", "What's here for my kid's grade?"];
const FAMILY = ["How do I get a tutor?", "My kid forgot their password", "How do I pick a daily track?", "How do I invite another parent?"];
const HELLOS = ["Just checking on you. Need a hand?", "Still good? I can help.", "I'm right here if you need me."];
/** Seconds: before the first visit, between visits, and how long he stays. */
const FIRST = 6;
const AWAY = 75;
const STAY = 7;
const typing = () => !!document.activeElement?.matches("input, textarea, select, [contenteditable]");

export function AskSprig({ here, family }: { /** This page is one he helps on. */ here: boolean; /** They have a family page. */ family: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [visit, setVisit] = useState(0);
  const [out, setOut] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  const show = () => {
    setStarted(true);
    setOut(false);
    setOpen(true);
  };
  useEffect(() => {
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);
  useEffect(() => {
    if (location.hash !== "#ask-sprig") return;
    history.replaceState(history.state, "", path);
    openSprig();
  }, [path]);

  const quiet = !here || started || visit >= HELLOS.length || path === "/lula/sign-in";
  useEffect(() => {
    if (quiet) return;
    const t = setTimeout(
      () => {
        if (out) {
          setOut(false);
          setVisit((v) => v + 1);
        } else if (typing() || document.hidden) setVisit((v) => v + 1);
        else setOut(true);
      },
      (out ? STAY : visit ? AWAY : FIRST) * 1000
    );
    return () => clearTimeout(t);
  }, [quiet, out, visit]);

  if (!here && !open) return null;
  const said = out && !quiet;
  return (
    <div className="print:hidden">
      {!open && (
        <div className="ask-sprig" data-out={said || undefined}>
          {said && <p className="ask-sprig-say" role="status">{HELLOS[visit]}</p>}
          <button ref={opener} type="button" onClick={show}>
            <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={397} unoptimized />
            <span>{family ? "Ask Sprig" : "Grown-ups: ask Sprig"}</span>
          </button>
        </div>
      )}
      {started && (
        <ChatWindow
          name="Sprig"
          open={open}
          onHide={(back) => {
            setOpen(false);
            if (back) requestAnimationFrame(() => opener.current?.focus());
          }}
          headClass="bg-[#BFF0A8] text-[#101D38]"
          closeClass="text-[#101D38] hover:bg-[#A5E088]"
          title={
            <p className="flex items-center gap-2.5 text-lg font-bold">
              <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={397} unoptimized className="h-10 w-auto" />
              <span>
                Sprig <span className="text-sm font-medium">AI helper for grown-ups</span>
              </span>
            </p>
          }
        >
          <TravisChat
            name="Sprig"
            endpoint="/api/travis/sprig"
            body={{ page: /^\/[\w\-/]{0,199}$/.test(path) ? path : undefined }}
            initial={[]}
            sendHistory
            maxLength={600}
            suggestions={family ? FAMILY : NEW}
            intro={<p>Hi, I&apos;m Sprig. Ask me anything about LULA and I&apos;ll show you where to go. I keep it short.</p>}
            placeholder="What do you need?"
          />
        </ChatWindow>
      )}
    </div>
  );
}
