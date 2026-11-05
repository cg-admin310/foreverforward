import type { Metadata } from "next";

// The assessment page is a client component, so its metadata lives here.
export const metadata: Metadata = {
  title: "Program-Fit Quiz | Find Your Path Forward",
  description:
    "Answer a few honest questions and Forever Forward will point you to the right free program: Career Forward tech and trades training for adults, Future Tech Sessions for everyone, or Tech-Ready Youth for kids and teens.",
  alternates: {
    canonical: "/get-involved/assess",
  },
};

export default function AssessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
