import { redirect } from "next/navigation";
import { Hub } from "@/components/lula/tracks/hub";
import { isSignedIn } from "@/lib/lula/server";
import { PICK } from "@/lib/lula/tracks/track";
import { generateSiteMetadata } from "@/lib/seo/metadata";
import "../../tracks.css";

export const metadata = generateSiteMetadata({ title: "My lessons", description: "The lessons your grown-up picked for you.", path: "/lula/little/tracks", noIndex: true });

export default async function LittleTracksPage() {
  // Picking is for grown-ups, on their own side.
  if (!(await isSignedIn())) redirect(PICK);
  return <Hub little levels={["1", "2"]} />;
}
