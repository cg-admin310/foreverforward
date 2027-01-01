import { notFound, redirect } from "next/navigation";
import { TrackPage } from "@/components/lula/tracks/track";
import { getLulaPlayer, isSignedIn } from "@/lib/lula/server";
import { isTrackId, PICK, trackName } from "@/lib/lula/tracks/track";
import { generateSiteMetadata } from "@/lib/seo/metadata";
import "../../../tracks.css";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return isTrackId(id) ? generateSiteMetadata({ title: `${trackName(id)} track`, description: "One short lesson a day, with a check every week.", path: `/lula/little/tracks/${id}`, noIndex: true }) : {};
}
export default async function LittleTrackPage({ params }: Props) {
  const { id } = await params;
  if (!isTrackId(id) || id.endsWith("9")) notFound();
  if (!(await isSignedIn())) redirect(`${PICK}/${id}`);
  return <TrackPage key={id} id={id} little mayListen={!!(await getLulaPlayer())?.listen} back="/lula/little/tracks" />;
}
