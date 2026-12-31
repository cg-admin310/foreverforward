import type { Show } from "./shows";
import type { getTutorFeed } from "./tutors";

/** What plays in Theater 2. Forever Forward has watched every one of these. */
export function theaterShows(feed: Awaited<ReturnType<typeof getTutorFeed>>): Show[] {
  const who = new Map(feed.tutors.map((t) => [t.member_id, t.display_name]));
  return feed.videos.flatMap((v): Show[] => (v.src && v.seconds >= 5 ? [{ title: `${v.title}, with ${who.get(v.tutor_id)}`, secs: v.seconds, src: v.src, words: v.words }] : []));
}
