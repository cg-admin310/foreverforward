import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { orgPath } from "@/lib/network/constants";
import { OrgMark } from "@/components/network/ui";
import { siteUrl } from "@/lib/site";

/** The branded window an org's members sign up and sign in through. */
export function AuthFrame({
  org,
  title,
  lead,
  children,
}: {
  org: { slug: string; name: string; logo_url: string | null; tagline: string | null };
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        className="flex flex-col justify-between gap-10 bg-[var(--org-primary)] px-6 py-8 text-[var(--org-on-primary)] sm:px-10 lg:py-12"
        style={{ "--ff-ring": "var(--org-on-primary)" } as React.CSSProperties}
      >
        <Link
          href={orgPath(org.slug)}
          className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-[var(--org-on-primary)] underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to {org.name}
        </Link>
        <div>
          <OrgMark org={org} size={56} />
          <p className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{org.name}</p>
          {org.tagline && (
            <p className="mt-3 max-w-sm text-lg leading-relaxed text-[var(--org-on-primary)]">{org.tagline}</p>
          )}
        </div>
        <p className="hidden text-sm text-[var(--org-on-primary)] lg:block">
          Part of the Forever Forward Learning Network
        </p>
      </aside>
      <main id="main" className="flex items-center bg-[#F5F7FC] ff-light px-6 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1E45]">{title}</h1>
          {lead && <p className="mt-2 text-[15px] text-[var(--ff-muted)]">{lead}</p>}
          <div className="mt-7">{children}</div>
          <p className="mt-10 flex gap-5 text-sm text-[var(--ff-muted)]">
            <a href={siteUrl("/privacy")} className="underline-offset-2 hover:underline">
              Privacy
            </a>
            <a href={siteUrl("/terms")} className="underline-offset-2 hover:underline">
              Terms
            </a>
            <a href={siteUrl("/accessibility")} className="underline-offset-2 hover:underline">
              Accessibility
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
