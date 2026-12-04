import Image from "next/image";
import Link from "next/link";
import { MotionProvider } from "@/components/marketing/motion-provider";

// Private sponsor proposals: a bare frame (our logo, nothing else to click
// away to), so the page's one job, the reply, stays in front.
export default function ProposalLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center px-5 py-5 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFC85C]">
            <Image src="/images/brand/ff-logo-horizontal-dark-bg.svg" alt="Forever Forward" width={180} height={40} className="h-9 w-auto" priority />
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </MotionProvider>
  );
}
