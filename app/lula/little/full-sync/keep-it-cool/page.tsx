import Link from "next/link";
import { CoolFrame } from "@/components/lula/little/cool-game";
import { COOL_BACK } from "@/lib/lula/little/full-sync";
import { generateSiteMetadata } from "@/lib/seo/metadata";

export const metadata = generateSiteMetadata({ title: "Keep It Cool, a free Full Sync game", description: "Pick a SOLO, fly the aisles of a data center and free the fans so the servers stay cool. Try it with no sign-in. No ads.", path: "/lula/little/full-sync/keep-it-cool" });

export default function KeepItCoolPage() {
  return (
    <div className="flex h-[calc(100dvh-8rem)] min-h-[30rem] flex-col bg-[#0b1a44] md:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">Keep It Cool</h1>
      <CoolFrame
        back={
          <Link href="/lula/little/full-sync" className={COOL_BACK}>
            Back to Full Sync
          </Link>
        }
      />
    </div>
  );
}
