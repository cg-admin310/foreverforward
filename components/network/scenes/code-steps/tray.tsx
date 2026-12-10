"use client";

// The card tray: the program as a list of instruction cards. Plain DOM, the
// same in the 3D view and the diagram, so every edit works by keyboard:
// change a card with its menu, reorder with the arrows (or drag, with a
// mouse), remove it, and add new ones from the row of buttons underneath.
// Run and Step live on the stage, next to the robot.
//
// On a touch screen, drag-and-drop doesn't work (iOS has no HTML5 drag for
// touch), so the move and remove buttons grow to a full 44px instead.

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, X } from "lucide-react";
import type { ScenePalette } from "../theme";
import { BASIC_KINDS, CARD_KINDS, MAX_CARDS, MAX_INSIDE, edit, sameAt, type At, type BasicKind, type Card, type CardKind } from "./model";
import { COPY } from "./copy";

const T = COPY.tray;

export interface TrayProps {
  program: Card[];
  palette: ScenePalette;
  /** The card running now. */
  activeAt: At | null;
  /** The card where the run went wrong. */
  failAt: At | null;
  locked: boolean;
  /** What to say while the tray is locked (the default: start the clock). */
  lockedText?: string;
  /** The card a hint points at: it glows while the program is still as it was handed over. */
  hintAt?: { card: number; inner: number | null } | null;
  onChange: (next: Card[]) => void;
}

/** A touch screen: no drag, bigger buttons. */
function isCoarse(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/** 44px on touch. */
const TOUCH = "[@media(pointer:coarse)]:min-h-11";

export function CardTray({
  program,
  palette,
  activeAt,
  failAt,
  locked,
  lockedText,
  hintAt = null,
  onChange,
}: TrayProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  // Drag to reorder is for a mouse; touch uses the arrow buttons.
  const [coarse] = useState(isCoarse);
  const canDrag = !locked && !coarse;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-base font-bold" style={{ color: palette.text }}>
          {T.heading}
        </p>
        <span className="text-[13px] tabular-nums" style={{ color: palette.muted }}>
          {COPY.toolbar.cards(program.length)}
        </span>
      </div>

      {locked && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {lockedText ?? T.locked}
        </p>
      )}

      {program.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm" style={{ borderColor: palette.line, color: palette.muted }}>
          {T.empty}
        </p>
      ) : (
        <ol className="space-y-1.5" aria-label={T.heading}>
          {program.map((c, i) => {
            const n = i + 1;
            const active = !!activeAt && activeAt.card === i;
            const failed = !!failAt && failAt.card === i && failAt.inner === null;
            const failedInside = !!failAt && failAt.card === i;
            const hinted = !active && !failedInside && !!hintAt && hintAt.card === i && hintAt.inner === null;
            return (
              <li
                key={c.id}
                draggable={canDrag}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                  setDragFrom(i);
                }}
                onDragOver={(e) => {
                  if (dragFrom === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFrom !== null) onChange(edit.move(program, dragFrom, i));
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                className="rounded-lg border transition-shadow"
                style={{
                  borderColor: failedInside ? palette.danger : active || hinted ? palette.signal : palette.line,
                  background: active || failedInside || hinted ? palette.raised : palette.panel,
                  boxShadow:
                    active && !failedInside
                      ? `0 0 0 1px ${palette.signal}, 0 0 14px ${palette.signal}55`
                      : hinted
                        ? `0 0 0 2px ${palette.signal}, 0 0 18px ${palette.signal}`
                        : undefined,
                  opacity: dragFrom === i ? 0.5 : 1,
                }}
              >
                <div className="flex items-center gap-1 py-1 pl-1 pr-1">
                  {canDrag && (
                    <span className="flex h-8 w-5 shrink-0 cursor-grab items-center justify-center" title={T.drag} aria-hidden style={{ color: palette.muted }}>
                      <GripVertical className="h-4 w-4" />
                    </span>
                  )}
                  {/* The card running now shows a play mark, not only a glow. */}
                  <span
                    className="w-5 shrink-0 pl-1 text-[13px] font-semibold tabular-nums"
                    style={{ color: active && !failedInside ? palette.signal : palette.muted }}
                    aria-hidden
                  >
                    {active && !failedInside ? "▶" : n}
                  </span>
                  <CardMenu
                    label={T.cardLabel(n)}
                    kind={c.kind}
                    kinds={CARD_KINDS}
                    palette={palette}
                    disabled={locked}
                    onPick={(k) => onChange(edit.change(program, i, k))}
                  />
                  {active && !failedInside && <span className="sr-only">{T.now}</span>}
                  <IconButton palette={palette} label={T.moveUp(n)} disabled={locked || i === 0} onClick={() => onChange(edit.move(program, i, i - 1))}>
                    <ArrowUp className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    palette={palette}
                    label={T.moveDown(n)}
                    disabled={locked || i === program.length - 1}
                    onClick={() => onChange(edit.move(program, i, i + 1))}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <IconButton palette={palette} label={T.remove(n)} disabled={locked} onClick={() => onChange(edit.remove(program, i))}>
                    <X className="h-4 w-4" aria-hidden />
                  </IconButton>
                </div>

                {c.kind === "repeat" && (
                  <div className="mb-1.5 ml-8 mr-1.5 space-y-1 border-l-2 pl-2" style={{ borderColor: active ? palette.signal : palette.line }}>
                    <p className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: palette.muted }}>
                      {T.inside}
                    </p>
                    {c.body.map((b, j) => {
                      const k = j + 1;
                      const on = sameAt(activeAt, i, j);
                      const bad = sameAt(failAt, i, j);
                      const hint = !on && !bad && sameAt(hintAt, i, j);
                      return (
                        <div
                          key={b.id}
                          className="flex items-center gap-1 rounded-md border py-0.5 pl-1.5 pr-0.5"
                          style={{
                            borderColor: bad ? palette.danger : on || hint ? palette.signal : palette.line,
                            boxShadow: on && !bad ? `0 0 10px ${palette.signal}55` : hint ? `0 0 0 1px ${palette.signal}, 0 0 14px ${palette.signal}` : undefined,
                          }}
                        >
                          <CardMenu
                            label={T.innerLabel(n, k)}
                            kind={b.kind}
                            kinds={BASIC_KINDS}
                            palette={palette}
                            disabled={locked}
                            onPick={(kind) => onChange(edit.changeInner(program, i, j, kind as BasicKind))}
                          />
                          {bad && <span className="sr-only">{T.wrong}</span>}
                          <IconButton palette={palette} label={T.innerUp(n, k)} disabled={locked || j === 0} onClick={() => onChange(edit.moveInner(program, i, j, j - 1))}>
                            <ArrowUp className="h-4 w-4" aria-hidden />
                          </IconButton>
                          <IconButton
                            palette={palette}
                            label={T.innerDown(n, k)}
                            disabled={locked || j === c.body.length - 1}
                            onClick={() => onChange(edit.moveInner(program, i, j, j + 1))}
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden />
                          </IconButton>
                          <IconButton palette={palette} label={T.innerRemove(n, k)} disabled={locked} onClick={() => onChange(edit.removeInner(program, i, j))}>
                            <X className="h-4 w-4" aria-hidden />
                          </IconButton>
                        </div>
                      );
                    })}
                    {c.body.length < MAX_INSIDE && (
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => onChange(edit.addInner(program, i))}
                        className={`inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-[13px] font-semibold underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 disabled:opacity-40 ${TOUCH}`}
                        style={{ color: palette.signal, outlineColor: palette.signal }}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                        {T.addInside}
                      </button>
                    )}
                  </div>
                )}

                {(failed || (failedInside && c.kind !== "repeat")) && (
                  <p className="flex items-center gap-1 px-2 pb-1.5 text-[13px] font-semibold" style={{ color: palette.danger }}>
                    <X className="h-3.5 w-3.5" aria-hidden />
                    {T.wrong}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <p className="mb-1.5 text-sm font-semibold" style={{ color: palette.muted }}>
          {T.add}
        </p>
        {program.length >= MAX_CARDS ? (
          <p className="text-sm" style={{ color: palette.muted }}>
            {T.full}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {CARD_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                disabled={locked}
                onClick={() => onChange(edit.add(program, k))}
                className={`flex min-h-9 items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[13px] font-semibold leading-tight transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 ${TOUCH} ${
                  k === "ifBlocked" ? "col-span-2" : ""
                }`}
                style={{ borderColor: palette.line, color: palette.text, outlineColor: palette.signal }}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden style={{ color: palette.signal }} />
                {COPY.cards[k]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A card's name, which is also the menu to change it: a native select laid
 * invisibly over the visible label, so long names can wrap and the menu still
 * works by keyboard and screen reader.
 */
function CardMenu({
  label,
  kind,
  kinds,
  palette,
  disabled,
  onPick,
}: {
  label: string;
  kind: CardKind;
  kinds: CardKind[];
  palette: ScenePalette;
  disabled: boolean;
  onPick: (kind: CardKind) => void;
}) {
  return (
    <span
      className={`relative flex min-w-0 flex-1 items-center rounded-md px-1.5 py-1 focus-within:outline focus-within:outline-2 ${TOUCH}`}
      style={{ outlineColor: palette.signal }}
    >
      <span className="block text-sm font-semibold leading-snug" style={{ color: palette.text }} aria-hidden>
        {COPY.cards[kind]}
        {kind === "repeat" ? ":" : ""}
      </span>
      <select
        aria-label={label}
        value={kind}
        disabled={disabled}
        onChange={(e) => onPick(e.target.value as CardKind)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      >
        {kinds.map((k) => (
          <option key={k} value={k} style={{ background: palette.panel, color: palette.text }}>
            {COPY.cards[k]}
          </option>
        ))}
      </select>
    </span>
  );
}

function IconButton({
  palette,
  label,
  disabled,
  onClick,
  children,
}: {
  palette: ScenePalette;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-30 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
      style={{ color: palette.muted, outlineColor: palette.signal }}
    >
      {children}
    </button>
  );
}
