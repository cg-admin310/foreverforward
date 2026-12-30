import { ComicMaker } from "@/components/lula/little/deck/comic";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/make/comic");

export default function ComicPage() {
  return <ComicMaker />;
}
