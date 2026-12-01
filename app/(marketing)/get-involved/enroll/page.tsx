import type { Metadata } from "next";
import { EnrollContent } from "./enroll-content";
import { resolveProgramParam } from "./enrollable-programs";

export const metadata: Metadata = {
  title: "Enroll | Start Your Path Forward",
  description:
    "Apply for free Forever Forward programs: Career Forward IT training toward your CompTIA Tech+ for adults, Future Tech Sessions for everyone, and Tech-Ready Youth and Stories from My Future for kids and teens.",
  keywords: [
    "free IT training Los Angeles",
    "CompTIA Tech+ training Los Angeles",
    "Career Forward enroll",
    "adult career training",
    "Future Tech Sessions",
    "youth robotics program apply",
    "STEM program kids",
  ],
  openGraph: {
    title: "Enroll in Forever Forward Programs",
    description:
      "Career training for adults, future tech for everyone, and programs for kids and teens. It costs nothing but the decision.",
    type: "website",
    url: "/get-involved/enroll",
  },
  twitter: {
    card: "summary",
    title: "Enroll in Forever Forward Programs",
    description:
      "Apply for free career training, future tech sessions, and youth programs.",
  },
  alternates: {
    canonical: "/get-involved/enroll",
  },
};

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
