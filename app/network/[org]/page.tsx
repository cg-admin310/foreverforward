import Link from "next/link";
import { Check, Clock, Users } from "lucide-react";
import { getOrgAccess } from "@/lib/network/access";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { NETWORK_BASE, formatPrice, orgPath } from "@/lib/network/constants";
import { LinkButton, OrgMark } from "@/components/network/ui";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";

/**
 * An org's public landing page. Forever Forward can link to it from the main
 * site, or the org can link straight to /join from its own website.
 */
export default async function OrgLandingPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await getOrgAccess(slug);
  const { org } = access;
  const directory = await getNetworkDirectory();
  const courses = directory.courses.filter((c) => c.orgSlug === org.slug);
  const syllabi = await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId));
  const signedIn = access.isActive;

  const headline = org.landing_headline || `Welcome to ${org.name}`;
  const body =
    org.landing_body ||
    org.tagline ||
    "Join our member community to take courses, keep up with events, and stay connected.";

  return (
    <div className="min-h-screen bg-[#F5F7FC] ff-light">
      <section className="bg-[var(--org-primary)] text-[var(--org-on-primary)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <OrgMark org={org} size={40} />
            <span className="truncate text-base font-semibold">{org.name}</span>
          </div>
          {signedIn ? (
            <LinkButton href={orgPath(org.slug, "home")} size="sm">
              Open member home
            </LinkButton>
          ) : (
            <Link
              href={orgPath(org.slug, "sign-in")}
              className="rounded-md px-3 py-2 text-sm font-semibold text-[var(--org-on-primary)] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          )}
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pb-20 lg:pt-12">
          <div>
            <h1 className="max-w-xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--org-on-primary)]/80">{body}</p>
            {org.status === "active" ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {signedIn ? (
                  <LinkButton href={orgPath(org.slug, "courses")} size="lg">
                    Go to my courses
                  </LinkButton>
                ) : (
                  <>
                    <LinkButton href={orgPath(org.slug, "join")} size="lg">
                      Join {org.name}
                    </LinkButton>
                    <Link
                      href={orgPath(org.slug, "sign-in")}
                      className="rounded-lg border border-[var(--org-on-primary)]/30 px-5 py-3 font-semibold hover:bg-[var(--org-on-primary)]/10"
                    >
                      I already have an account
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <p className="mt-8 rounded-lg bg-[var(--org-on-primary)]/10 px-4 py-3 text-sm">
                This member site is paused right now. Please check back soon.
              </p>
            )}
          </div>

          {org.hero_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={org.hero_image_url}
              alt=""
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          ) : (
            org.landing_points.length > 0 && (
              <ul className="space-y-4 rounded-2xl bg-[var(--org-on-primary)]/[0.07] p-6 sm:p-8">
                {org.landing_points.map((point) => (
                  <li key={point} className="flex gap-3 text-[17px] leading-snug">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--org-accent)] text-[var(--org-on-accent)]">
                      <Check className="h-4 w-4" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {org.hero_image_url && org.landing_points.length > 0 && (
          <ul className="grid gap-x-10 gap-y-4 border-b border-[#D5DBEA] py-10 sm:grid-cols-2">
            {org.landing_points.map((point) => (
              <li key={point} className="flex gap-3 text-[17px] leading-snug text-[#1B2D5C]">
                <Check className="mt-1 h-5 w-5 shrink-0 text-[var(--org-ink)]" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        )}

        {courses.length > 0 && (
          <section className="py-12">
            <h2 className="text-2xl font-bold tracking-tight">Courses for members</h2>
            <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
              Each lesson can be rewritten to match how you learn. Same ideas, your way.
            </p>
            <ul className="mt-6 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA]">
              {courses.map((c) => (
                <li key={c.offeringId} className="grid gap-2 py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
                  <div>
                    <h3 className="text-lg font-semibold">{c.title}</h3>
                    {c.summary && <p className="mt-1 max-w-2xl text-[15px] text-[var(--ff-muted)]">{c.summary}</p>}
                    {syllabi.has(c.offeringId) && (
                      <Link
                        href={`/network/courses/${syllabi.get(c.offeringId)}`}
                        className="mt-1.5 inline-block text-sm font-semibold text-[var(--org-ink)] underline-offset-4 hover:underline"
                      >
                        See the syllabus
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--ff-muted)]">
                    {c.audience && (
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4" aria-hidden />
                        {c.audience}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4" aria-hidden />
                      {c.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}
                    </span>
                    <span className="font-semibold text-[#0F1E45]">{formatPrice(c.priceCents)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {org.about && (
          <section className="border-t border-[#D5DBEA] py-12">
            <h2 className="text-2xl font-bold tracking-tight">About {org.name}</h2>
            <p className="mt-4 max-w-3xl whitespace-pre-line text-[17px] leading-relaxed text-[#1B2D5C]">
              {org.about}
            </p>
            {org.website_url && (
              <a
                href={org.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block font-semibold text-[var(--org-ink)] underline-offset-4 hover:underline"
              >
                Visit our website
              </a>
            )}
          </section>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5DBEA] py-8 text-sm text-[var(--ff-subtle)]">
          <span>
            {org.name} is part of the{" "}
            <Link href={NETWORK_BASE} className="font-medium text-[#0F1E45] underline-offset-4 hover:underline">
              Forever Forward Learning Network
            </Link>
            .
          </span>
          {org.contact_email && <a href={`mailto:${org.contact_email}`}>{org.contact_email}</a>}
        </footer>
      </div>
    </div>
  );
}
