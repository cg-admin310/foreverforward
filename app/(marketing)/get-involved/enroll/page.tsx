import type { Metadata } from "next";
import { EnrollContent } from "./enroll-content";
import { resolveProgramParam } from "./enrollable-programs";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/enroll");

// `?program=<slug>` preselects a program (and skips to the details step);
// `?program=<umbrella>` shows only that umbrella's programs. Unknown values fall
// back to the normal chooser.
export default async function EnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { program, umbrella } = resolveProgramParam((await searchParams).program);
  // Keyed so a client-side hop to a different ?program= starts the form fresh.
  return (
    <EnrollContent
      key={program ?? umbrella?.name ?? "all"}
      initialProgram={program}
      umbrella={umbrella}
    />
  );
}
