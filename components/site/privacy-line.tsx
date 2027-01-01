import Link from "next/link";
import { cn } from "@/lib/utils";

/** The line under a form's button: what the details are for, and where the policy is. */
export function PrivacyLine({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-sm text-[#4A5677]", className)}>
      {children ?? "We only use this to answer you."} See our{" "}
      <Link href="/privacy" className="underline underline-offset-4">
        privacy policy
      </Link>
      .
    </p>
  );
}
