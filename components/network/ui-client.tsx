"use client";

// Interactive building blocks for the Learning Network: tabs, a side drawer,
// and confirm / prompt dialogs. Dialogs use the native <dialog> element opened
// with showModal(), so the rest of the page can't be reached while one is
// open, Escape cancels, and focus goes back to where it was on close.
// Re-exported from components/network/ui, so import them from there.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, inputClass, tabClass } from "@/components/network/ui";

/* --------------------------------------------------------------------------
 * Tabs: an accessible tablist (arrow keys, Home and End move between tabs)
 * ------------------------------------------------------------------------ */

export interface TabItem<T extends string> {
  id: T;
  label: React.ReactNode;
}

export const tabId = (base: string, id: string) => `${base}-tab-${id}`;
export const tabPanelId = (base: string, id: string) => `${base}-panel-${id}`;

export function Tabs<T extends string>({
  label,
  idBase,
  items,
  value,
  onChange,
  className,
}: {
  /** What the tabs are for, read out by screen readers. */
  label: string;
  /** Prefix for the tab and panel ids (pair with TabPanel's idBase). */
  idBase: string;
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = items.findIndex((t) => t.id === value);
    let next = -1;
    if (e.key === "ArrowRight") next = (at + 1) % items.length;
    else if (e.key === "ArrowLeft") next = (at - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const id = items[next].id;
    onChange(id);
    refs.current.get(id)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        "flex gap-1 overflow-x-auto border-b border-[var(--ff-line,#D5DBEA)] [scrollbar-width:none]",
        className
      )}
    >
      {items.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              if (el) refs.current.set(t.id, el);
              else refs.current.delete(t.id);
            }}
            type="button"
            role="tab"
            id={tabId(idBase, t.id)}
            aria-selected={selected}
            aria-controls={tabPanelId(idBase, t.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(tabClass(selected), "flex items-center gap-1.5")}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({
  idBase,
  id,
  className,
  children,
}: {
  idBase: string;
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={tabPanelId(idBase, id)}
      aria-labelledby={tabId(idBase, id)}
      tabIndex={0}
      className={cn("outline-none focus-visible:ring-2 focus-visible:ring-[var(--org-ink,#0F1E45)]", className)}
    >
      {children}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * The shared modal behavior
 * ------------------------------------------------------------------------ */

/**
 * Opens a <dialog> as a modal while it's mounted. Escape (or anything else that
 * closes it natively) calls onCancel; unmounting closes it and returns focus.
 */
function useModal(onCancel: () => void, onOpen?: (el: HTMLDialogElement) => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef(onCancel);
  const openRef = useRef(onOpen);
  useEffect(() => {
    cancelRef.current = onCancel;
    openRef.current = onOpen;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!el.open) el.showModal();
    openRef.current?.(el);
    const onClose = () => cancelRef.current();
    el.addEventListener("close", onClose);
    return () => {
      el.removeEventListener("close", onClose);
      if (el.open) el.close();
      if (back?.isConnected) back.focus();
    };
  }, []);

  // A click on the backdrop lands on the <dialog> itself (the content fills it).
  const downOnBackdrop = useRef(false);
  const backdropProps = {
    onPointerDown: (e: React.PointerEvent) => {
      downOnBackdrop.current = e.target === e.currentTarget;
    },
    onClick: (e: React.MouseEvent) => {
      if (downOnBackdrop.current && e.target === e.currentTarget) cancelRef.current();
      downOnBackdrop.current = false;
    },
  };
  return { ref, backdropProps };
}

const DIALOG_BASE =
  "ff-light m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border-0 bg-white p-0 text-[var(--ff-ink,#0F1E45)] shadow-[0_24px_48px_-16px_rgba(15,30,69,0.35)] backdrop:bg-[#0F1E45]/40";

/* --------------------------------------------------------------------------
 * Drawer: a panel from the right edge
 * ------------------------------------------------------------------------ */

export function Drawer({
  title,
  description,
  onClose,
  children,
  className,
}: {
  /** Shown as the drawer's heading and used as its accessible name. */
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const descId = useId();
  const { ref, backdropProps } = useModal(onClose);
  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...backdropProps}
      className={cn(
        "ff-light fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl border-0 bg-white p-0 text-[var(--ff-ink,#0F1E45)] shadow-xl backdrop:bg-[#0F1E45]/40",
        className
      )}
    >
      <div className="h-full overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-semibold">
              {title}
            </h2>
            {description && (
              <div id={descId} className="text-sm text-[var(--ff-muted)]">
                {description}
              </div>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* --------------------------------------------------------------------------
 * ConfirmDialog and useConfirm
 * ------------------------------------------------------------------------ */

export interface ConfirmOptions {
  title: string;
  body?: React.ReactNode;
  /** The button that goes ahead. Defaults to "OK". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" for removing or ending something. */
  tone?: "primary" | "danger";
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
}: ConfirmOptions & { onConfirm: () => void; onCancel: () => void }) {
  const titleId = useId();
  const bodyId = useId();
  const { ref, backdropProps } = useModal(onCancel);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={body ? bodyId : undefined}
      {...backdropProps}
      className={DIALOG_BASE}
    >
      <div className="p-5">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        {body && (
          <div id={bodyId} className="mt-2 text-[15px] leading-relaxed text-[var(--ff-muted)]">
            {body}
          </div>
        )}
        {/* Cancel comes first, so it has focus when the dialog opens. */}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/**
 * `const [confirm, confirmDialog] = useConfirm();` then render `{confirmDialog}`
 * and `if (!(await confirm({ title: "…" }))) return;`
 */
export function useConfirm(): [(options: ConfirmOptions) => Promise<boolean>, React.ReactNode] {
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending((prev) => {
          prev?.resolve(false);
          return { ...options, resolve };
        });
      }),
    []
  );
  const settle = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const node = pending ? (
    <ConfirmDialog
      title={pending.title}
      body={pending.body}
      confirmLabel={pending.confirmLabel}
      cancelLabel={pending.cancelLabel}
      tone={pending.tone}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
    />
  ) : null;
  return [confirm, node];
}

/* --------------------------------------------------------------------------
 * PromptDialog and usePrompt: one text field
 * ------------------------------------------------------------------------ */

export interface PromptOptions {
  title: string;
  /** The field's label. */
  label: string;
  hint?: string;
  initialValue?: string;
  confirmLabel?: string;
  maxLength?: number;
}

export function PromptDialog({
  title,
  label,
  hint,
  initialValue = "",
  confirmLabel = "Save",
  maxLength,
  onSubmit,
  onCancel,
}: PromptOptions & { onSubmit: (value: string) => void; onCancel: () => void }) {
  const titleId = useId();
  const fieldId = useId();
  const hintId = useId();
  const [value, setValue] = useState(initialValue);
  const { ref, backdropProps } = useModal(onCancel, (el) => {
    const input = el.querySelector("input");
    input?.focus();
    input?.select();
  });
  return (
    <dialog ref={ref} aria-modal="true" aria-labelledby={titleId} {...backdropProps} className={DIALOG_BASE}>
      <form method="post"
        className="p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onSubmit(value.trim());
        }}
      >
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <label htmlFor={fieldId} className="mb-1.5 mt-3 block text-sm font-medium">
          {label}
        </label>
        <input
          id={fieldId}
          className={inputClass}
          value={value}
          maxLength={maxLength}
          required
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => setValue(e.target.value)}
        />
        {hint && (
          <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-[var(--ff-subtle)]">
            {hint}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!value.trim()}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

/** Like useConfirm: resolves to the trimmed text, or null if cancelled. */
export function usePrompt(): [(options: PromptOptions) => Promise<string | null>, React.ReactNode] {
  const [pending, setPending] = useState<(PromptOptions & { resolve: (v: string | null) => void }) | null>(null);
  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        setPending((prev) => {
          prev?.resolve(null);
          return { ...options, resolve };
        });
      }),
    []
  );
  const settle = (v: string | null) => {
    pending?.resolve(v);
    setPending(null);
  };
  const node = pending ? (
    <PromptDialog {...pending} onSubmit={(v) => settle(v)} onCancel={() => settle(null)} />
  ) : null;
  return [prompt, node];
}
