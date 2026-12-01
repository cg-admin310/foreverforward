"use client";

// Accessible form fields for light (ff-light) surfaces.
//
// Every control gets a <label htmlFor> tied to its id, says "required" or
// "optional" in text, and points aria-describedby at its hint and error. When
// `error` is set the control gets aria-invalid and the error renders right under
// it. Keyboard focus uses the site-wide :focus-visible ring (never removed here).

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const controlClass =
  "block w-full min-h-11 rounded-lg border border-[#CBD2E3] bg-white ff-light px-3 py-2 text-base text-[#0F1E45] placeholder:text-[var(--ff-subtle)] aria-[invalid=true]:border-2 aria-[invalid=true]:border-destructive";

type FieldBase = {
  id: string;
  label: ReactNode;
  /** Shows "(required)" after the label and sets the native required flag. */
  required?: boolean;
  /** Show "(optional)" after the label. Defaults to !required. */
  showOptional?: boolean;
  hint?: ReactNode;
  error?: string;
  className?: string;
};

export function fieldErrorId(id: string) {
  return `${id}-error`;
}

function describedBy(id: string, hint: ReactNode, error: string | undefined) {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(fieldErrorId(id));
  return ids.length > 0 ? ids.join(" ") : undefined;
}

function FieldShell({
  id,
  label,
  required,
  showOptional,
  hint,
  error,
  className,
  children,
}: FieldBase & { children: ReactNode }) {
  const optionalNote = showOptional ?? !required;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-[#0F1E45] mb-1">
        {label}
        {required ? (
          <span className="ml-1.5 text-xs font-normal text-[var(--ff-muted)]">(required)</span>
        ) : optionalNote ? (
          <span className="ml-1.5 text-xs font-normal text-[var(--ff-muted)]">(optional)</span>
        ) : null}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-1.5 text-sm text-[var(--ff-muted)]">
          {hint}
        </p>
      )}
      {children}
      {error && <FieldError id={fieldErrorId(id)}>{error}</FieldError>}
    </div>
  );
}

/** Error text under a control or a group. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-destructive">
      <span className="sr-only">Error: </span>
      {children}
    </p>
  );
}

type TextFieldProps = FieldBase &
  Omit<ComponentProps<"input">, "id" | "className" | "required" | "aria-invalid" | "aria-describedby">;

export function TextField({
  id,
  label,
  required,
  showOptional,
  hint,
  error,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      showOptional={showOptional}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...inputProps}
      />
    </FieldShell>
  );
}

type SelectFieldProps = FieldBase &
  Omit<ComponentProps<"select">, "id" | "className" | "required" | "aria-invalid" | "aria-describedby">;

export function SelectField({
  id,
  label,
  required,
  showOptional,
  hint,
  error,
  className,
  children,
  ...selectProps
}: SelectFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      showOptional={showOptional}
      hint={hint}
      error={error}
      className={className}
    >
      <select
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...selectProps}
      >
        {children}
      </select>
    </FieldShell>
  );
}

type TextAreaFieldProps = FieldBase &
  Omit<ComponentProps<"textarea">, "id" | "className" | "required" | "aria-invalid" | "aria-describedby">;

export function TextAreaField({
  id,
  label,
  required,
  showOptional,
  hint,
  error,
  className,
  ...textareaProps
}: TextAreaFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      showOptional={showOptional}
      hint={hint}
      error={error}
      className={className}
    >
      <textarea
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...textareaProps}
      />
    </FieldShell>
  );
}

export type FormErrorItem = { id: string; message: string };

/**
 * Lists a step's errors at the top when there's more than one. Each item links
 * to (and focuses) its field. Renders nothing for zero or one error: the single
 * error sits under its field, which already has focus.
 */
export function ErrorSummary({ errors, className }: { errors: FormErrorItem[]; className?: string }) {
  if (errors.length < 2) return null;
  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl border-2 border-destructive bg-white ff-light p-5 text-[#0F1E45]",
        className
      )}
    >
      <p className="font-semibold">
        Please fix {errors.length} things before you continue:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {errors.map((err) => (
          <li key={err.id}>
            <a
              href={`#${err.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(err.id)?.focus();
              }}
              className="font-medium text-destructive underline underline-offset-2"
            >
              {err.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
