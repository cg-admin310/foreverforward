import { getVersionsOverview } from "@/lib/actions/network/versions";
import { VersionsReview } from "./versions-review";

export const dynamic = "force-dynamic";

export default async function LessonVersionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const res = await getVersionsOverview(page);
  return (
    <VersionsReview
      overview={res.data ?? null}
      error={res.success ? null : res.error ?? "Could not load lesson versions."}
    />
  );
}
