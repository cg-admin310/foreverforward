import type { Metadata } from "next";
import { requireOrgMember } from "@/lib/network/access";
import { getLearnerProfile } from "@/lib/actions/network/learning";
import { getMyPeopleSettings } from "@/lib/actions/network/people";
import { ProfileForm } from "@/components/network/profile-form";
import { PageHeader } from "@/components/network/ui";
import { DemographicsCard, RemindersCard, RemoveDemographicsCard } from "./people-settings";

export const metadata: Metadata = { title: "My settings" };

export default async function ProfilePage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgMember(slug);
  const [res, people] = await Promise.all([getLearnerProfile(), getMyPeopleSettings(access.org.id)]);
  const p = people.data;
  // Both optional cards are for members 18 and over only (by the birth date
  // on file). Minors and unknown ages see neither; the actions refuse them too.
  const askDemographics = !!p && p.adult && p.orgAsks;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="My settings" description="How your lessons open, and the other choices that are yours to make." />
      <section aria-labelledby="how-i-learn">
        <h2 id="how-i-learn" className="text-lg font-bold tracking-tight text-[var(--ff-ink,#0F1E45)]">
          How I learn
        </h2>
        <p className="mb-3 mt-1 text-[15px] text-[var(--ff-muted)]">
          Lessons open this way by default. You can still switch on any single lesson.
        </p>
        <ProfileForm
          initial={res.data ?? { occupation: null, style: "standard", lens: "general", lensLabel: null, isSet: false }}
        />
      </section>
      {p?.adult && <RemindersCard initial={p.reminders} />}
      {p && askDemographics && <DemographicsCard orgId={access.org.id} orgName={access.org.name} initial={p.answers} />}
      {!askDemographics && p?.answers && <RemoveDemographicsCard />}
    </div>
  );
}
