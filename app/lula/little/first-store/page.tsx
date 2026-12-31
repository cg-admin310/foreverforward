import { FirstStore } from "@/components/lula/little/store/store";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/first-store");

export default function FirstStorePage() {
  return <FirstStore />;
}
