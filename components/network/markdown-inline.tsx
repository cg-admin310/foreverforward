// Inline Markdown for lessons and posts: **bold**, *italic*, `code`, and
// links. Builds React elements only, so nothing a member types is run as HTML.

import { Fragment } from "react";

// Links: https addresses open in a new tab and are marked so search engines
// don't treat them as endorsements (members can write them). Paths on this
// site ("/programs/…") open in place.
const LINK = /\[([^\]\n]+)\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/;

export function inline(text: string): React.ReactNode {
  const parts = text.split(/(\[[^\]\n]+\]\((?:https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g);
  return parts.map((part, i) => {
    const link = LINK.exec(part);
    if (link && link[0] === part && link[2].startsWith("/")) {
      return (
        <a
          key={i}
          href={link[2]}
          className="font-medium text-[var(--md-link,var(--org-ink,#7A5F1A))] underline underline-offset-2 hover:no-underline"
        >
          {link[1]}
        </a>
      );
    }
    if (link && link[0] === part) {
      return (
        <a
          key={i}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          className="font-medium text-[var(--md-link,var(--org-ink,#7A5F1A))] underline underline-offset-2 hover:no-underline"
        >
          {link[1]}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      );
    }
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <strong key={i} className="font-semibold text-[var(--md-strong,#0F1E45)]">
          {/* A bold link is still a link. */}
          {inline(part.slice(2, -2))}
        </strong>
      );
    }
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code key={i} className="rounded bg-[var(--md-soft,#EBEFF8)] px-1.5 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
