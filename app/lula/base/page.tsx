import { Base } from "@/components/lula/base/base";
import { SignInFirst } from "@/components/lula/sign-in-first";
import { getLulaWho, getSchool, isSignedIn } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/base");

export default async function BasePage() {
  if (!(await isSignedIn())) return <SignInFirst parent={(await getLulaWho()) === "parent"} />;
  return <Base high={(await getSchool()) === "high"} />;
}
