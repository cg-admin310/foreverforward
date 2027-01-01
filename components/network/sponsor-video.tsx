import { videoEmbedUrl } from "@/lib/network/video";
import { OutsideFrame } from "@/components/site/outside-frame";
import { cn } from "@/lib/utils";

/**
 * A sponsor's video in a 16:9 frame: YouTube without cookies or Vimeo with
 * do-not-track. Nothing loads until the viewer presses play. Renders nothing
 * when the link isn't one we accept.
 */
export function SponsorVideo({ name, url, className }: { name: string; url: string | null | undefined; className?: string }) {
  const src = videoEmbedUrl(url);
  if (!src) return null;
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden rounded-xl bg-black", className)}>
      <OutsideFrame
        src={src}
        title={`A message from ${name}`}
        from={src.includes("vimeo") ? "Vimeo" : "YouTube"}
        button="Load the video"
        allow="encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
