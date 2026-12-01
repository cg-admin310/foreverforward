import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a free Forever Forward member account for self-paced courses. Accounts are for adults; teens join through the Learning Network with a parent or guardian's OK.",
};

export default function MemberSignupPage() {
  return <SignupForm />;
}
