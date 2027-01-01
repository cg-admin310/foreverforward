"use client";

import { cloneElement, isValidElement, use, type ReactElement, type ReactNode } from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent text-sm font-semibold whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--ff-ring)] focus-visible:ring-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Primary: Gold fill, black text
        default:
          "bg-[#F2A93B] text-[#0F1E45] hover:bg-[#D98A1C] shadow-sm hover:shadow-md",
        // Secondary: Olive border, olive text, fills on hover
        secondary:
          "border-2 border-[#2B4C9B] text-[var(--ff-secondary)] bg-transparent hover:bg-[#2B4C9B] hover:text-white",
        // Outline: Black border with hover effect
        outline:
          "border border-[#CBD2E3] bg-transparent text-[#0F1E45] hover:bg-[#ECEFF7] hover:border-[#F2A93B]",
        // Ghost: Gold text with underline hover
        ghost:
          "text-[var(--ff-accent)] bg-transparent hover:bg-[#FEF4E2] underline-offset-4 hover:underline",
        // Link: Simple text link
        link: "text-[var(--ff-accent)] underline-offset-4 hover:underline bg-transparent",
        // Destructive: Red variant
        destructive:
          "bg-red-600 text-white hover:bg-red-700 shadow-sm hover:shadow-md",
        // On dark background: Gold fill, black text (same as default)
        dark: "bg-[#F2A93B] text-[#0F1E45] hover:bg-[#FFC85C] shadow-sm hover:shadow-md",
        // Black fill variant
        black:
          "bg-[#0F1E45] ff-dark text-white hover:bg-[#1B2D5C] shadow-sm hover:shadow-md",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-8 text-base",
        xl: "h-14 px-10 text-lg",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {
  /** The one thing inside (a link, say) becomes the button, instead of sitting inside one. */
  asChild?: boolean;
}

/**
 * A link handed over from a server page can arrive still loading (React wraps it
 * as a lazy element). Waiting for it here keeps the server and the browser drawing
 * the same thing: a real link, not a link inside a button.
 */
const LAZY = Symbol.for("react.lazy");
function useLoaded(node: ReactNode): ReactNode {
  const lazy = node as { $$typeof?: symbol; _payload?: unknown } | null;
  if (lazy && typeof lazy === "object" && lazy.$$typeof === LAZY && lazy._payload && typeof (lazy._payload as PromiseLike<unknown>).then === "function") return use(lazy._payload as PromiseLike<ReactNode>);
  return node;
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: ButtonProps) {
  const only = useLoaded(props.children);
  if (asChild && isValidElement(only)) {
    const { children: _children, ...rest } = props;
    const child = only as ReactElement<{ className?: string }>;
    return cloneElement(child, {
      "data-slot": "button",
      ...rest,
      className: cn(buttonVariants({ variant, size }), className as string | undefined, child.props.className),
    } as Partial<{ className?: string }>);
  }
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
