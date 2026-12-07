import type { Metadata } from "next";
import { EnrollContent } from "./enroll-content";
import { resolveProgramParam } from "./enrollable-programs";
import { getOpenClasses } from "@/lib/network/open-classes";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/enroll");

// `?program=<slug>` preselects a program (and skips to the details step);
// `?program=<umbrella>` shows only that umbrella's programs. Unknown values fall
// back to the normal chooser. `?track=course` opens on the courses side, with
// the open classes from the Learning Network.
export default async function EnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const { program, umbrella } = resolveProgramParam(params.program);
  const initialTrack = params.track === "course" ? "course" : undefined;
  const openClasses = await getOpenClasses();
  // Keyed so a client-side hop to a different ?program= starts the form fresh.
  return (
    <EnrollContent
      key={`${program ?? umbrella?.name ?? "all"}-${initialTrack ?? ""}`}
      initialProgram={program}
      umbrella={umbrella}
      initialTrack={initialTrack}
      openClasses={openClasses}
    />
  );
}
