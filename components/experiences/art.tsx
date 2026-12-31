// A moving picture for each program we bring out, all captured from the real
// games. None of them are photos of a visit, so don't call them that.

import { LoopVideo } from "@/components/site/loop-video";
import type { Experience } from "@/lib/data/experiences";
import { cn } from "@/lib/utils";

const clip = (src: string, label: string) => ({ src, poster: `${src}.jpg`, label });
const CLIPS: Record<Experience["id"], ReturnType<typeof clip>> = {
  bring_proving_ground: clip("/videos/proving-ground/data-center", "Footage from the Proving Ground data center: racks, cooling and backup power"),
  bring_story_time: clip("/videos/experiences/story-loop", "Footage from Story Time with Sprig: a smiling sea turtle waves on a bright reef while a shark, small fish and Sprig swim by"),
  bring_escape_tower: clip("/videos/experiences/tower-loop", "Footage from Escape Room Tower: a goofy purple monster gets pulled toward the drain as the flooded room empties"),
};

export function ExperienceArt({ id, className }: { id: Experience["id"]; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <LoopVideo {...CLIPS[id]} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
