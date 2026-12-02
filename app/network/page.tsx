import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { formatPrice, orgPath, orgThemeVars } from "@/lib/network/constants";
import { OrgMark } from "@/components/network/ui";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { pageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/network");

/** The network's front door: every organization, and every course they offer. */
export default async function NetworkHomePage() {
  const { orgs, courses } = await getNetworkDirectory();
  const syllabi = await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId));

  return (
    <div>
      <header className="bg-[#0A1533] ff-dark text-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
          <Link href="/" className="text-lg font-bold">
            <span className="text-[var(--ff-accent)]">Forever</span>Forward
          </Link>
          <h1 className="mt-14 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-[56px]">
            Learn it the way you understand it.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
            The Learning Network brings together courses from Forever Forward and our partner organizations.
            Every lesson can be rewritten around what you already know, whether that&apos;s sports, nursing,
            trucking, or something else entirely.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight">Find your organization</h2>
        <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
          Members sign up and sign in through their organization&apos;s page.
        </p>
        {orgs.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-[#C2CADD] px-6 py-10 text-center text-[var(--ff-muted)]">
            The first organizations are being set up. Check back soon.
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((org) => (
              <li key={org.id} style={orgThemeVars(org) as React.CSSProperties}>
                <Link
                  href={orgPath(org.slug)}
                  className="group flex h-full flex-col rounded-xl border border-[#D5DBEA] bg-white ff-light transition-colors hover:border-[#0F1E45]/40"
                >
                  <span className="flex items-center gap-3 rounded-t-xl bg-[var(--org-primary)] px-5 py-4 text-[var(--org-on-primary)]">
                    <OrgMark org={org} size={36} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{org.name}</span>
                    <ArrowUpRight className="h-4 w-4 opacity-60 transition-opacity group-hover:opacity-100" aria-hidden />
                  </span>
                  <span className="flex-1 px-5 py-4 text-[15px] text-[var(--ff-muted)]">
                    {org.tagline || "Courses and community for members."}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {courses.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold tracking-tight">Courses on the network</h2>
            <div className="mt-6 overflow-x-auto rounded-xl border border-[#D5DBEA] bg-white ff-light">
              <table className="w-full min-w-[640px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                    <th className="px-5 py-3 font-medium">Course</th>
                    <th className="px-5 py-3 font-medium">For</th>
                    <th className="px-5 py-3 font-medium">Offered by</th>
                    <th className="px-5 py-3 font-medium">Format</th>
                    <th className="px-5 py-3 text-right font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.offeringId} className="border-b border-[#E9EDF6] last:border-0">
                      <td className="px-5 py-3.5">
                        <span className="font-semibold">{c.title}</span>
                        {syllabi.has(c.offeringId) && (
                          <Link
                            href={`/network/courses/${syllabi.get(c.offeringId)}`}
                            className="mt-0.5 block text-sm font-medium text-[var(--ff-muted)] underline underline-offset-4 hover:text-[#0F1E45]"
                          >
                            See the syllabus
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-[var(--ff-muted)]">{c.audience ?? "Everyone"}</td>
                      <td className="px-5 py-3.5">
                        <Link href={orgPath(c.orgSlug)} className="underline-offset-4 hover:underline">
                          {c.orgName}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-[var(--ff-muted)]">
                        {c.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium">{formatPrice(c.priceCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="mt-16 grid gap-6 border-t border-[#D5DBEA] pt-10 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Bring your organization onto the network</h2>
            <p className="mt-2 max-w-2xl text-[15px] text-[var(--ff-muted)]">
              Partner organizations get their own branded member site: courses, a private wall, discussions, and a
              shared calendar. Forever Forward sets it up with you.
            </p>
          </div>
          <Link
            href="/get-involved/partner"
            className="inline-flex w-fit items-center rounded-lg bg-[#0F1E45] ff-dark px-5 py-3 font-semibold text-white hover:opacity-90"
          >
            Partner with us
          </Link>
        </section>
      </main>
    </div>
  );
}
