import { SceneGallery } from "./scene-gallery";

export const metadata = { title: "Scene gallery" };

/** Staff-only: every interactive scene, one at a time, as members see it. */
export default async function SceneGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ scene?: string; preset?: string; theme?: string; brand?: string; bare?: string; fx?: string }>;
}) {
  const p = await searchParams;
  return (
    <SceneGallery
      fx={p.fx === "high" || p.fx === "medium" || p.fx === "low" ? p.fx : null}
      scene={p.scene ?? "network-map"}
      preset={Number.parseInt(p.preset ?? "0", 10) || 0}
      theme={p.theme === "orbit" ? "orbit" : "ember"}
      brand={p.brand ?? "ff"}
      bare={p.bare === "1"}
    />
  );
}
