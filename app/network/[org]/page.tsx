// An organization's public landing page on the Learning Network
// (/network/<org>). Forever Forward links here from the main site; a partner
// can link straight to it, or to /join, from its own website.
// The page itself is components/network/org-landing.tsx.

import { getOrgAccess } from "@/lib/network/access";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { OrgLanding } from "@/components/network/org-landing";

export default async function OrgLandingPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await getOrgAccess(slug);
  const { org } = access;
  const directory = await getNetworkDirectory();
  const courses = directory.courses.filter((c) => c.orgSlug === org.slug);
  const syllabi = await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId));
  return <OrgLanding org={org} courses={courses} syllabi={syllabi} signedIn={access.isActive} />;
}
