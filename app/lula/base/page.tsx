import { Base } from "@/components/lula/base/base";
import { getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/base");

export default async function BasePage() {
  return <Base high={(await getSchool()) === "high"} />;
}
