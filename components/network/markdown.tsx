// A small Markdown renderer for lessons, course sections, and posts.
// It covers exactly what lesson authors and the lesson engine write:
// headings, paragraphs, bold/italic/code, https links [text](https://…),
// lists, tables, quotes, typed callouts ("> [!TIP] …", also NOTE, TRY and
// CAREFUL), and ```flow diagrams (one chain of boxes per line:
// "Phone -> Router -> Internet").
// It builds React elements only, so nothing a member types is run as HTML.

import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "para"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "flow"; chains: string[][] }
  | { type: "code"; text: string };

const CALLOUTS = {
  TIP: { label: "Tip", color: "#2E7D5B" },
  NOTE: { label: "Good to know", color: "#3A6EA5" },
  TRY: { label: "Try it", color: "#A0731B" },
  CAREFUL: { label: "Be careful", color: "#B4442F" },
} as const;

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(/^```\s*(\w*)\s*$/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // closing fence (or end of text while a lesson is still streaming in)
      if (fence[1].toLowerCase() === "flow") {
        const chains = body
          .map((l) => l.split(/\s*(?:->|→|=>)\s*/).map((s) => s.trim()).filter(Boolean))
          .filter((c) => c.length > 0);
        if (chains.length) blocks.push({ type: "flow", chains });
      } else {
        blocks.push({ type: "code", text: body.join("\n") });
      }
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }

    if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push({ type: "table", head, rows });
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ type: "quote", text: body.join(" ") });
      continue;
    }

    const bullet = /^\s*[-*•]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const marker = bullet.test(line) ? bullet : numbered;
      const items: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        if (marker.test(lines[i])) items.push(lines[i].replace(marker, ""));
        else if (bullet.test(lines[i]) || numbered.test(lines[i])) break;
        else items[items.length - 1] += " " + lines[i].trim(); // wrapped line
        i++;
      }
      blocks.push({ type: marker === bullet ? "ul" : "ol", items });
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|\s*>\s?|\s*[-*•]\s+|\s*\d+[.)]\s+)/.test(lines[i])
    ) {
      para.push(lines[i++].trim());
    }
    if (para.length) blocks.push({ type: "para", text: para.join(" ") });
    else i++;
  }
  return blocks;
}

// Links: https addresses open in a new tab and are marked so search engines
// don't treat them as endorsements (members can write them). Paths on this
// site ("/programs/…") open in place.
const LINK = /\[([^\]\n]+)\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/;

function inline(text: string): React.ReactNode {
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
        <strong key={i} className="font-semibold text-[var(--md-strong,#1A1A1A)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code key={i} className="rounded bg-[var(--md-soft,#F1EFE8)] px-1.5 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = parse(text ?? "");
  return (
    <div className={cn("space-y-4 text-[17px] leading-[1.7] text-[var(--md-text,#2B2A26)]", className)}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return block.level <= 2 ? (
              <h3 key={i} className="pt-3 text-xl font-bold leading-snug tracking-tight text-[var(--md-strong,#1A1A1A)]">
                {inline(block.text)}
              </h3>
            ) : (
              <h4 key={i} className="pt-1 text-base font-semibold text-[var(--md-strong,#1A1A1A)]">
                {inline(block.text)}
              </h4>
            );
          case "para":
            return <p key={i}>{inline(block.text)}</p>;
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-6 marker:text-[var(--org-ink,#A68A2E)]">
                {block.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-[var(--md-strong,#1A1A1A)]">
                {block.items.map((item, j) => (
                  <li key={j} className="pl-1">
                    {inline(item)}
                  </li>
                ))}
              </ol>
            );
          case "quote": {
            // Typed callouts: a quote that starts with [!TIP], [!NOTE],
            // [!TRY] or [!CAREFUL] gets a label and its own color.
            const typed = /^\[!(TIP|NOTE|TRY|CAREFUL)\]\s*/i.exec(block.text);
            if (typed) {
              const kind = typed[1].toUpperCase() as keyof typeof CALLOUTS;
              const look = CALLOUTS[kind];
              return (
                <aside
                  key={i}
                  className="rounded-lg border-l-4 px-4 py-3 text-[16px]"
                  style={{ borderColor: look.color, background: `color-mix(in srgb, ${look.color} 10%, var(--md-box, #FFFFFF))` }}
                >
                  <p className="mb-1 text-[13px] font-bold" style={{ color: look.color }}>
                    {look.label}
                  </p>
                  {inline(block.text.slice(typed[0].length))}
                </aside>
              );
            }
            return (
              <blockquote
                key={i}
                className="rounded-r-lg border-l-4 border-[var(--org-accent,#C9A84C)] bg-[var(--md-soft,#F7F5EE)] px-4 py-3 text-[16px]"
              >
                {inline(block.text)}
              </blockquote>
            );
          }
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-lg border border-[var(--md-line,#E4E1D8)]">
                <table className="w-full min-w-[420px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="bg-[var(--md-soft,#F7F5EE)]">
                      {block.head.map((h, j) => (
                        <th key={j} className="px-3.5 py-2.5 font-semibold text-[var(--md-strong,#1A1A1A)]">
                          {inline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t border-[var(--md-line,#E4E1D8)]">
                        {row.map((c, j) => (
                          <td key={j} className="px-3.5 py-2.5 align-top">
                            {inline(c)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "flow":
            return (
              <figure key={i} className="space-y-2.5 rounded-lg bg-[var(--md-soft,#F7F5EE)] p-4">
                {block.chains.map((chain, c) => (
                  <div key={c} className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
                    {chain.map((node, n) => (
                      <Fragment key={n}>
                        {n > 0 && <ArrowRight className="h-4 w-4 shrink-0 text-[var(--md-muted,#8A867A)]" aria-label="then" />}
                        <span className="rounded-md border border-[var(--md-line,#D8D5CC)] bg-[var(--md-box,#FFFFFF)] px-3 py-1.5 text-[15px] font-medium leading-snug text-[var(--md-strong,#1A1A1A)]">
                          {inline(node)}
                        </span>
                      </Fragment>
                    ))}
                  </div>
                ))}
              </figure>
            );
          case "code":
            return (
              <pre key={i} className="overflow-x-auto rounded-lg bg-[var(--md-soft,#F1EFE8)] p-4 font-mono text-sm">
                {block.text}
              </pre>
            );
        }
      })}
    </div>
  );
}
