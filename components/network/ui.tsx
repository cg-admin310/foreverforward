// Small building blocks for the Learning Network. Everything colors itself
// from the org's CSS variables (set in app/network/[org]/layout.tsx), with
// Forever Forward's palette as the fallback.

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Tabs, Drawer, ConfirmDialog / useConfirm and PromptDialog / usePrompt live in
// a client module (they need state and effects); this file stays usable from
// server components.
export {
  ConfirmDialog,
  Drawer,
  PromptDialog,
  TabPanel,
  Tabs,
  tabId,
  tabPanelId,
  useConfirm,
  usePrompt,
  type ConfirmOptions,
  type PromptOptions,
  type TabItem,
} from "@/components/network/ui-client";

/**
 * The portal's neutral colors, as CSS custom properties. Set once on the portal
 * shell (components/network/org-shell.tsx) and the staff page; everything here
 * also falls back to the same values, so it reads the same outside them.
 *   --ff-ink            headings and body text on light surfaces
 *   --ff-line           panel and table borders
 *   --ff-line-soft      row dividers inside a panel
 *   --ff-line-strong    outline buttons, dashed empty states
 *   --ff-surface        the page behind panels
 *   --ff-surface-muted  quiet fills (neutral pills, inactive chips)
 */
export const networkTokens = {
  "--ff-ink": "#0F1E45",
  "--ff-line": "#D5DBEA",
  "--ff-line-soft": "#E9EDF6",
  "--ff-line-strong": "#C2CADD",
  "--ff-surface": "#F5F7FC",
  "--ff-surface-muted": "#EBEFF8",
} as React.CSSProperties;

/** A tab's look, shared by real tabs (Tabs) and tab-style navigation links (ManageNav). */
export function tabClass(active: boolean) {
  return cn(
    "-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--org-ink,#0F1E45)]",
    active
      ? "border-[var(--ff-ink,#0F1E45)] text-[var(--ff-ink,#0F1E45)]"
      : "border-transparent text-[var(--ff-subtle)] hover:text-[var(--ff-ink,#0F1E45)]"
  );
}

type ButtonVariant = "accent" | "primary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-[background-color,border-color,opacity,box-shadow] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--org-ink,#0F1E45)]";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  accent:
    "bg-[var(--org-accent,#F2A93B)] text-[var(--org-on-accent,#0F1E45)] hover:brightness-95 active:brightness-90",
  primary:
    "bg-[var(--org-primary,#0F1E45)] text-[var(--org-on-primary,#FFFFFF)] hover:opacity-90",
  outline:
    "border border-[var(--ff-line-strong,#C2CADD)] bg-white ff-light text-[var(--ff-ink,#0F1E45)] hover:border-[var(--ff-ink,#0F1E45)]/50",
  ghost: "text-[#26345F] hover:bg-[#0F1E45]/5",
  danger: "border border-[#E7C4BE] bg-white ff-light text-[#A3301F] hover:bg-[#FBEDEA]",
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-base",
};

export function buttonClass(variant: ButtonVariant = "accent", size: ButtonSize = "md", extra?: string) {
  return cn(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], extra);
}

export function Button({
  variant = "accent",
  size = "md",
  busy = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  busy?: boolean;
}) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || busy}
      {...rest}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "accent",
  size = "md",
  className,
  children,
  ...rest
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

export const inputClass =
  "w-full rounded-lg border border-[#6B7695] bg-white ff-light px-3 py-2.5 text-[15px] text-[var(--ff-ink,#0F1E45)] placeholder:text-[var(--ff-subtle)] focus:border-[var(--org-ink,#0F1E45)] focus:outline-none focus:ring-2 focus:ring-[var(--org-ink,#0F1E45)]";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-[var(--ff-ink,#0F1E45)]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-[var(--ff-subtle)]">{hint}</span>}
    </label>
  );
}

export function Panel({
  className,
  children,
  ...rest
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("rounded-xl border border-[var(--ff-line,#D5DBEA)] bg-white ff-light", className)} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ff-ink,#0F1E45)] sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-[var(--ff-muted)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type Tone = "neutral" | "good" | "warn" | "bad" | "accent";
const TONE: Record<Tone, string> = {
  neutral: "bg-[var(--ff-surface-muted,#EBEFF8)] ff-light text-[var(--ff-muted)]",
  good: "bg-[#E6F2E4] text-[#27562A]",
  warn: "bg-[#FBF0D6] text-[var(--ff-accent)]",
  bad: "bg-[#FBE7E3] text-[#96291A]",
  accent: "bg-[var(--org-primary,#0F1E45)] text-[var(--org-on-primary,#FFFFFF)]",
};

export function Pill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon: Icon,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  icon?: React.ElementType;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--ff-line-strong,#C2CADD)] px-6 py-12 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-7 w-7 text-[var(--ff-subtle)]" aria-hidden />}
      <p className="font-semibold text-[var(--ff-ink,#0F1E45)]">{title}</p>
      {body && <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ff-muted)]">{body}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Notice({
  tone = "bad",
  children,
}: {
  tone?: "bad" | "good" | "warn";
  children: React.ReactNode;
}) {
  const cls =
    tone === "good"
      ? "border-[#BBD9B7] bg-[#EEF7EC] text-[#27562A]"
      : tone === "warn"
        ? "border-[#EBD9A6] bg-[#FDF6E3] text-[#6B4F0A]"
        : "border-[#EBC2BA] bg-[#FDF0ED] text-[#96291A]";
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cn("rounded-lg border px-3.5 py-2.5 text-sm", cls)}>
      {children}
    </div>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--org-primary,#0F1E45)] font-semibold text-[var(--org-on-primary,#FFFFFF)]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {initials || "?"}
    </span>
  );
}

export function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#E3E8F3] ff-light", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className="h-full rounded-full bg-[var(--org-accent,#F2A93B)] transition-[width] duration-500"
        style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
      />
    </div>
  );
}

export function OrgMark({
  org,
  size = 36,
}: {
  org: { name: string; logo_url: string | null };
  size?: number;
}) {
  if (org.logo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={org.logo_url}
        alt=""
        style={{ height: size, maxWidth: size * 3.2 }}
        className="w-auto rounded-md object-contain"
      />
    );
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[var(--org-accent,#F2A93B)] font-bold text-[var(--org-on-accent,#0F1E45)]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.44) }}
    >
      {org.name.trim()[0]?.toUpperCase() ?? "•"}
    </span>
  );
}

/* --------------------------------------------------------------------------
 * Dates
 * ------------------------------------------------------------------------ */

export function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "Tue, Dec 9" from a YYYY-MM-DD date (kept in local terms, no timezone shift). */
export function formatDay(date: string): string {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
