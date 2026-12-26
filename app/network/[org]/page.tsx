// An organization's public landing page on the Learning Network
// (/network/<org>). Forever Forward links here from the main site; a partner
// can link straight to it, or to /join, from its own website.
// The page itself is components/network/org-landing.tsx.
//
// Forever Forward (the host org) has no separate landing: the Learning
// Network's front door (/network) is its page, so visitors go there and
// signed-in members go straight to their home.

import { redirect } from "next/navigation";
import { orgPath } from "@/lib/network/constants";
import { isLulaOrg } from "@/lib/lula/school";
import { getOrgAccess } from "@/lib/network/access";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { OrgLanding } from "@/components/network/org-landing";

export default async function OrgLandingPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await getOrgAccess(slug);
  const { org } = access;
  if (org.is_host) redirect(access.isActive ? orgPath(org.slug, "home") : "/network");
  // Lula has its own front door for kids and families.
  if (isLulaOrg(org.slug)) redirect(access.isActive ? orgPath(org.slug, "home") : "/lula/courses");
  const directory = await getNetworkDirectory();
  const courses = directory.courses.filter((c) => c.orgSlug === org.slug);
  const syllabi = await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId));
  return <OrgLanding org={org} courses={courses} syllabi={syllabi} signedIn={access.isActive} />;
}
