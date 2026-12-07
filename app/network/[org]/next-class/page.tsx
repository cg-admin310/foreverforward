// "Get on the list": the next class for each of the org's courses (its date
// may still be "to be announced") and a short form to say you're interested.
// While self sign-up is closed, every "start" button on the network leads here.

import type { Metadata } from "next";
import { getOrgAccess } from "@/lib/network/access";
import { loadInterestCourses } from "@/lib/actions/network/interest";
import { AuthFrame } from "@/components/network/auth-frame";
import { InterestForm } from "@/components/network/interest/interest-form";
import Link from "next/link";
import { orgPath } from "@/lib/network/constants";

export const metadata: Metadata = { title: "Get on the list for the next class" };
export const dynamic = "force-dynamic";

export default async function NextClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ course?: string }>;
}) {
  const { org: slug } = await params;
  const { course } = await searchParams;
  const { org, viewer } = await getOrgAccess(slug);
  const courses = org.status === "active" ? await loadInterestCourses(org.id) : [];

  return (
    <AuthFrame
      org={org}
      title="Get on the list for the next class"
      lead="Classes start when a group is ready. Tell us you're interested, and we'll email you an invitation when the next one is set."
    >
      <InterestForm orgSlug={org.slug} orgName={org.name} courses={courses} initialCourse={course} />
      <p className="mt-6 text-center text-sm text-[var(--ff-muted)]">
        {viewer ? (
          <Link href={orgPath(org.slug, "home")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
            Go to your home page
          </Link>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={orgPath(org.slug, "sign-in")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </AuthFrame>
  );
}
