// Sponsor videos: which links we accept and how we embed them.
//
// Only YouTube and Vimeo, so every video plays in a player we know has
// captions and a privacy-enhanced mode:
//   youtube.com/watch?v=<id>, youtu.be/<id>, youtube.com/shorts/<id>
//   vimeo.com/<id> (and vimeo.com/<id>/<hash> for unlisted videos)
// We store the link as entered and build the embed when we show it.
// Safe to import from client and server code.

export type ParsedVideo =
  | { provider: "youtube"; id: string }
  | { provider: "vimeo"; id: string; hash: string | null };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{4,12}$/;
const VIMEO_HASH = /^[A-Za-z0-9]{6,20}$/;

/** Read a YouTube or Vimeo link. Anything else, or a malformed link, is null. */
export function parseVideoUrl(raw: string | null | undefined): ParsedVideo | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);

  if (host === "youtube.com") {
    const id = parts[0] === "watch" && parts.length === 1 ? u.searchParams.get("v") : parts[0] === "shorts" ? parts[1] : null;
    return id && YOUTUBE_ID.test(id) ? { provider: "youtube", id } : null;
  }
  if (host === "youtu.be") {
    const id = parts[0];
    return id && YOUTUBE_ID.test(id) ? { provider: "youtube", id } : null;
  }
  if (host === "vimeo.com") {
    const [id, hash] = parts;
    if (!id || !VIMEO_ID.test(id) || parts.length > 2) return null;
    if (hash && !VIMEO_HASH.test(hash)) return null;
    return { provider: "vimeo", id, hash: hash ?? u.searchParams.get("h") ?? null };
  }
  return null;
}

/** The privacy-enhanced player for a link, or null when it isn't one we accept. */
export function videoEmbedUrl(raw: string | null | undefined): string | null {
  const video = parseVideoUrl(raw);
  if (!video) return null;
  if (video.provider === "youtube") return `https://www.youtube-nocookie.com/embed/${video.id}`;
  const hash = video.hash && VIMEO_HASH.test(video.hash) ? `&h=${video.hash}` : "";
  return `https://player.vimeo.com/video/${video.id}?dnt=1${hash}`;
}
