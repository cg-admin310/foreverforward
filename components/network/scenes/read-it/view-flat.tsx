"use client";

// The document, printed on a sheet of paper on the stage. Every line is a
// button: tap it to open it, then make the call in the bar along the bottom
// of the stage. A line that's been called shows a word and an icon (never
// color alone), and a mistake that's been fixed shows what it should say.

import { Check, CircleAlert, PenLine } from "lucide-react";
import type { ScenePalette } from "../theme";
import { isCalled, type DocLine, type ReadSetting } from "./model";
import { COPY } from "./copy";

export interface ReadViewProps {
  setting: ReadSetting;
  palette: ScenePalette;
  openId: string | null;
  /** The reason each line was finally called with (only once called right). */
  called: Record<string, string>;
  /** Lines that got a wrong call first. */
  missed: Record<string, boolean>;
  /** The draft chosen to sign, if any. */
  picked: string | null;
  /** A line "Show me" pointed at. */
  hinted: string | null;
  onOpen: (id: string) => void;
}

// Paper and ink, the same in every theme: a document should look like one.
const PAPER = "#FBFAF6";
const INK = "#1F2433";
const FAINT = "#5B6175";
const RULE = "#E2DFD5";
const OK = "#1F7A45";
const MISS = "#A04A12";

const coarse = "[@media(pointer:coarse)]:min-h-11";

export function ReadFlat({ setting, palette, openId, called, missed, picked, hinted, onOpen }: ReadViewProps) {
  return (
    <div className="p-3 sm:p-5" style={{ background: palette.bg }}>
      <article
        className="mx-auto max-w-2xl rounded-lg px-4 py-5 shadow-lg sm:px-7 sm:py-6"
        style={{ background: PAPER, color: INK }}
        aria-label={setting.docTitle}
      >
        <header className="border-b pb-3" style={{ borderColor: RULE }}>
          <p className="text-lg font-bold leading-snug sm:text-xl">{setting.docTitle}</p>
          <p className="mt-0.5 text-[13px]" style={{ color: FAINT }}>
            {setting.docSubtitle}
          </p>
        </header>

        {setting.sections.map((sec) => {
          const chosen = picked === sec.id;
          return (
            <section key={sec.id} className="mt-4" aria-label={sec.heading}>
              <h3
                className="flex flex-wrap items-center gap-2 text-[13px] font-bold uppercase tracking-wide"
                style={{ color: FAINT }}
              >
                {sec.heading}
                {chosen && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] normal-case tracking-normal"
                    style={{ background: OK, color: PAPER }}
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden />
                    You&apos;d sign this one
                  </span>
                )}
              </h3>
              <ul className="mt-1.5 space-y-1.5">
                {sec.lines.map((line) => (
                  <li key={line.id}>
                    <LineButton
                      line={line}
                      open={openId === line.id}
                      done={isCalled(line, called)}
                      missed={!!missed[line.id] || (!!line.same && !!missed[line.same])}
                      hinted={hinted === line.id}
                      palette={palette}
                      onOpen={onOpen}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </article>
    </div>
  );
}

function LineButton({
  line,
  open,
  done,
  missed,
  hinted,
  palette,
  onOpen,
}: {
  line: DocLine;
  open: boolean;
  done: boolean;
  missed: boolean;
  hinted: boolean;
  palette: ScenePalette;
  onOpen: (id: string) => void;
}) {
  const problem = line.answer !== "right";
  const status = done ? (problem ? COPY.status.found : COPY.status.right) : null;
  const fixed = done && !!line.fix;
  return (
    <button
      type="button"
      onClick={() => onOpen(line.id)}
      aria-pressed={open}
      aria-label={`${line.text}${line.detail ? `. ${line.detail}` : ""}${status ? `. ${status}` : ""}${missed ? `. ${COPY.status.missed}` : ""}`}
      className={`block w-full rounded-md border-2 px-3 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${coarse}`}
      style={{
        borderColor: open ? palette.signal : hinted ? palette.signal : done ? (problem ? MISS : OK) : RULE,
        borderStyle: hinted && !open ? "dashed" : "solid",
        background: open ? "#FFF6E0" : "transparent",
        outlineColor: palette.signal,
      }}
    >
      <span className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <span
            className="block text-[15px] font-semibold leading-snug"
            style={fixed ? { textDecoration: "line-through", color: FAINT } : undefined}
          >
            {line.text}
          </span>
          {fixed && (
            <span className="mt-0.5 block text-[15px] font-semibold leading-snug" style={{ color: OK }}>
              {line.fix}
            </span>
          )}
          {line.detail && (
            <span className="mt-0.5 block text-[13px] leading-snug" style={{ color: FAINT }}>
              {line.detail}
            </span>
          )}
        </span>
        {status && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold"
            style={{ background: problem ? MISS : OK, color: PAPER }}
          >
            {problem ? <CircleAlert className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
            {status}
          </span>
        )}
      </span>
    </button>
  );
}
