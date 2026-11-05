import type { Metadata } from "next";
import { VolunteerContent } from "./volunteer-content";

export const metadata: Metadata = {
  title: "Volunteer | Share Your Skills & Time",
  description:
    "Volunteer with Forever Forward: teach a hands-on tech session, mentor learners of all ages, crew community events like Movies on the Menu and Future Tech Sessions, or lend your tech and trade skills across Greater Los Angeles.",
  keywords: [
    "volunteer Los Angeles",
    "nonprofit volunteering",
    "tech mentor volunteer",
    "career mentor volunteer",
    "teach STEM volunteer",
    "community event volunteer",
    "skilled trades volunteer",
    "youth mentorship",
  ],
  openGraph: {
    title: "Volunteer with Forever Forward",
    description:
      "Teach a session, mentor a learner of any age, crew a community event, or lend your tech and trade skills.",
    type: "website",
    url: "/get-involved/volunteer",
  },
  twitter: {
    card: "summary",
    title: "Volunteer with Forever Forward",
    description:
      "Share your skills to help adults, kids, and families in Los Angeles move forward.",
  },
  alternates: {
    canonical: "/get-involved/volunteer",
  },
};

export default function VolunteerPage() {
  return <VolunteerContent />;
}
