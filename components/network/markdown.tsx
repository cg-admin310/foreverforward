// A small Markdown renderer for lessons, course sections, and posts.
// It covers exactly what lesson authors and the lesson engine write:
// headings, paragraphs, bold/italic/code, https links [text](https://…),
// lists, tables, quotes, typed callouts ("> [!TIP] …"), and picture blocks
// written as fenced blocks of plain lines. Any line in a picture block may
// start with an icon, like "[phone] Your phone" (names in lesson-icons.ts):
//
//   ```glance     three or four big ideas, one per line
//   ```flow       one chain per line: "[phone] Phone -> [router] Router"; "# caption" adds a caption
//   ```hub        first line is the middle, the rest connect to it
//   ```compare    first line is the column titles, "A | B"; then one row per line
//   ```terms      "[lock] Password | plain meaning", one per line
//   ```steps      one action per line, with a box to tick off
//
// A "## Remember this" list becomes a recap card, and the numbered list under
// "## Try it" becomes a tick-off checklist.
// It builds React elements only, so nothing a member types is run as HTML.

import { BookOpen, Eye, Lightbulb, Info, Hand, TriangleAlert, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { splitIcon } from "@/lib/network/lesson-icons";
import { inline } from "@/components/network/markdown-inline";
import { Checklist, Compare, Flow, Glance, Hub, Recap, Terms, type IconItem } from "@/components/network/lesson-visuals";

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "para"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "flow"; chains: IconItem[][]; caption?: string }
  | { type: "glance"; items: IconItem[] }
  | { type: "hub"; center: IconItem; spokes: IconItem[] }
  | { type: "compare"; head: IconItem[]; rows: string[][] }
  | { type: "terms"; items: (IconItem & { meaning: string })[] }
  | { type: "steps"; items: IconItem[] }
  | { type: "recap"; title: string; items: string[] }
  | { type: "code"; text: string };

const CALLOUTS: Record<string, { label: string; color: string; icon: LucideIcon }> = {
  TIP: { label: "Tip", color: "#2E7D5B", icon: Sparkles },
  NOTE: { label: "Good to know", color: "#3A6EA5", icon: Info },
  TRY: { label: "Try it", color: "#A0731B", icon: Hand },
  CAREFUL: { label: "Be careful", color: "#B4442F", icon: TriangleAlert },
  LIKE: { label: "Think of it like", color: "#A0731B", icon: Lightbulb },
  FACT: { label: "The plain fact", color: "var(--md-strong, #0F1E45)", icon: BookOpen },
  IDEA: { label: "What's really happening", color: "#3A6EA5", icon: Eye },
};
const CALLOUT_RE = new RegExp(`^\\[!(${Object.keys(CALLOUTS).join("|")})\\]\\s*`, "i");

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

/** Turns the lines of a fenced block into a picture block (or code, for anything else). */
function fenced(kind: string, body: string[]): Block | null {
  const lines = body.map((l) => l.trim()).filter(Boolean);
  switch (kind) {
    case "flow": {
      const caption = lines.find((l) => l.startsWith("# "))?.slice(2).trim();
      const chains = lines
        .filter((l) => !l.startsWith("# "))
        .map((l) => l.split(/\s*(?:->|→|=>)\s*/).filter(Boolean).map(splitIcon).filter((n) => n.label))
        .filter((c) => c.length > 0);
      return chains.length ? { type: "flow", chains, caption } : null;
    }
    case "glance":
      return lines.length ? { type: "glance", items: lines.map(splitIcon).slice(0, 4) } : null;
    case "hub":
      return lines.length ? { type: "hub", center: splitIcon(lines[0]), spokes: lines.slice(1).map(splitIcon).slice(0, 8) } : null;
    case "compare": {
      if (!lines.length) return null;
      const head = cells(lines[0]).map(splitIcon);
      return { type: "compare", head, rows: lines.slice(1).map(cells) };
    }
    case "terms": {
      const items = lines.map((l) => {
        const at = l.indexOf("|");
        const term = splitIcon(at === -1 ? l : l.slice(0, at));
        return { ...term, meaning: at === -1 ? "" : l.slice(at + 1).trim() };
      });
      return items.length ? { type: "terms", items } : null;
    }
    case "steps":
      return lines.length ? { type: "steps", items: lines.map((l) => splitIcon(l.replace(/^\d+[.)]\s+/, ""))) } : null;
    default:
      return { type: "code", text: body.join("\n") };
  }
}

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
      const block = fenced(fence[1].toLowerCase(), body);
      if (block) blocks.push(block);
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
  return shape(blocks);
}

/** "## Remember this" + its list -> a recap card; the numbered list under "## Try it" -> a checklist. */
function shape(blocks: Block[]): Block[] {
  const out: Block[] = [];
  let section = "";
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const next = blocks[i + 1];
    if (b.type === "heading") {
      section = b.text.toLowerCase();
      if (/^remember this\b/.test(section) && next?.type === "ul") {
        out.push({ type: "recap", title: b.text, items: next.items });
        i++;
        continue;
      }
    }
    if (b.type === "ol" && /^try it\b/.test(section)) {
      out.push({ type: "steps", items: b.items.map(splitIcon) });
      continue;
    }
    out.push(b);
  }
  return out;
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = parse(text ?? "");
  return (
    <div className={cn("space-y-4 text-[17px] leading-[1.7] text-[var(--md-text,#1B2D5C)]", className)}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return block.level <= 2 ? (
              <h3 key={i} className="pt-3 text-xl font-bold leading-snug tracking-tight text-[var(--md-strong,#0F1E45)]">
                {inline(block.text)}
              </h3>
            ) : (
              <h4 key={i} className="pt-1 text-base font-semibold text-[var(--md-strong,#0F1E45)]">
                {inline(block.text)}
              </h4>
            );
          case "para":
            return <p key={i}>{inline(block.text)}</p>;
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-6 marker:text-[var(--org-ink,#0F1E45)]">
                {block.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-[var(--md-strong,#0F1E45)]">
                {block.items.map((item, j) => (
                  <li key={j} className="pl-1">
                    {inline(item)}
                  </li>
                ))}
              </ol>
            );
          case "quote": {
            // Typed callouts: a quote that starts with [!TIP], [!LIKE], [!FACT]
            // and so on gets a label, an icon and its own color.
            const typed = CALLOUT_RE.exec(block.text);
            if (typed) {
              const look = CALLOUTS[typed[1].toUpperCase()];
              const Icon = look.icon;
              return (
                <aside
                  key={i}
                  className="rounded-xl border-l-4 px-4 py-3 text-[16px]"
                  style={{ borderColor: look.color, background: `color-mix(in srgb, ${look.color} 10%, var(--md-box, #FFFFFF))` }}
                >
                  <p className="mb-1 flex items-center gap-1.5 text-[13px] font-bold" style={{ color: look.color }}>
                    <Icon aria-hidden className="h-4 w-4" strokeWidth={2.2} />
                    {look.label}
                  </p>
                  {inline(block.text.slice(typed[0].length))}
                </aside>
              );
            }
            return (
              <blockquote
                key={i}
                className="rounded-r-lg border-l-4 border-[var(--org-accent,#F2A93B)] bg-[var(--md-soft,#F0F3FA)] px-4 py-3 text-[16px]"
              >
                {inline(block.text)}
              </blockquote>
            );
          }
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-lg border border-[var(--md-line,#D5DBEA)]">
                <table className="w-full min-w-[420px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="bg-[var(--md-soft,#F0F3FA)]">
                      {block.head.map((h, j) => (
                        <th key={j} className="px-3.5 py-2.5 font-semibold text-[var(--md-strong,#0F1E45)]">
                          {inline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t border-[var(--md-line,#D5DBEA)]">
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
            return <Flow key={i} chains={block.chains} caption={block.caption} />;
          case "glance":
            return <Glance key={i} items={block.items} />;
          case "hub":
            return <Hub key={i} center={block.center} spokes={block.spokes} />;
          case "compare":
            return <Compare key={i} head={block.head} rows={block.rows} />;
          case "terms":
            return <Terms key={i} items={block.items} />;
          case "steps":
            return <Checklist key={i} items={block.items} />;
          case "recap":
            return <Recap key={i} title={block.title} items={block.items} />;
          case "code":
            return (
              <pre key={i} className="overflow-x-auto rounded-lg bg-[var(--md-soft,#EBEFF8)] p-4 font-mono text-sm">
                {block.text}
              </pre>
            );
        }
      })}
    </div>
  );
}
