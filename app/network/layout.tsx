import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Forever Forward Learning Network",
    template: "%s | Forever Forward Learning Network",
  },
  description:
    "Courses from Forever Forward and partner organizations. Learn technology in plain language, in the way that works for you.",
};

export default function NetworkLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A]">{children}</div>;
}
