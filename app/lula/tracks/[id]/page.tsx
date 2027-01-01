import { notFound, redirect } from "next/navigation";
import { TrackPage } from "@/components/lula/tracks/track";
import { getLulaPlayer, isSignedIn } from "@/lib/lula/server";
import { isTrackId, trackName } from "@/lib/lula/tracks/track";
import { generateSiteMetadata } from "@/lib/seo/metadata";
import "../../tracks.css";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return isTrackId(id) ? generateSiteMetadata({ title: `${trackName(id)} track`, description: "One short lesson a day, with a check every week.", path: `/lula/tracks/${id}`, noIndex: true }) : {};
}
export default async function TeenTrackPage({ params }: Props) {
  const { id } = await params;
  if (!isTrackId(id) || !id.endsWith("9")) notFound();
  if (!(await isSignedIn())) redirect("/lula/tracks");
  return <TrackPage key={id} id={id} little={false} mayListen={!!(await getLulaPlayer())?.listen} back="/lula/tracks" />;
}
