import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "./signup-form";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";

export const metadata: Metadata = {
  title: "Sign in to the Learning Network",
  description:
    "Forever Forward accounts are set up by invitation. See the free courses in the Learning Network and get on the list for the next class.",
};

export default function MemberSignupPage() {
  // Sign-up is closed: people are added by staff and sign in from the login page.
  if (!SELF_SIGNUP_OPEN) redirect("/portal/login");
  return <SignupForm />;
}
