import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "./signup-form";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a free Forever Forward member account for self-paced courses. Accounts are for adults; teens join through the Learning Network with a parent or guardian's OK.",
};

export default function MemberSignupPage() {
  // Sign-up is closed: people are added by staff and sign in from the login page.
  if (!SELF_SIGNUP_OPEN) redirect("/portal/login");
  return <SignupForm />;
}
