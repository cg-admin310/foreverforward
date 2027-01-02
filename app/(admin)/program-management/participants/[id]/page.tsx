import { notFound } from "next/navigation";
import { getParticipantWithAllData, listCaseManagers } from "@/lib/actions/participants";
import { getCohorts } from "@/lib/actions/cohorts";
import { ParticipantDetailClient } from "./participant-detail-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ParticipantDetailPage({ params }: PageProps) {
  const { id } = await params;

  const result = await getParticipantWithAllData(id);

  if (!result.success || !result.data) {
    notFound();
  }

  const {
    participant,
    checkins,
    activities,
    documents,
    travisConversations,
    cohort,
    caseWorker,
  } = result.data;

  // Fetch available cohorts for the participant's program
  const cohortsResult = await getCohorts({ program: participant.program });
  const availableCohorts = cohortsResult.success ? cohortsResult.data || [] : [];
  // Empty unless an admin is looking: only an admin moves a case.
  const caseManagers = (await listCaseManagers()) ?? [];

  return (
    <ParticipantDetailClient
      participant={participant}
      checkins={checkins}
      activities={activities}
      documents={documents}
      travisConversations={travisConversations}
      cohort={cohort}
      caseWorker={caseWorker}
      availableCohorts={availableCohorts}
      caseManagers={caseManagers}
    />
  );
}
