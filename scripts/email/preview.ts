// Renders every email the site sends to HTML files, with sample details, so
// they can be checked in a browser before they reach anyone.
//
//   npx tsx scripts/email/preview.ts            writes to email-previews/
//   then open email-previews/index.html

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SAMPLES } from "./samples";

const OUT = join(process.cwd(), "email-previews");

mkdirSync(OUT, { recursive: true });
for (const [file, , e] of SAMPLES) {
  writeFileSync(join(OUT, `${file}.html`), e.html);
  if (e.text) writeFileSync(join(OUT, `${file}.txt`), `Subject: ${e.subject}\n\n${e.text}`);
}
writeFileSync(
  join(OUT, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>Email previews</title><body style="font-family:system-ui;padding:24px;max-width:720px;margin:auto"><h1>Forever Forward SAMPLES</h1><ul>${SAMPLES
    .map(([file, who, e]) => `<li style="margin:8px 0"><a href="${file}.html">${e.subject}</a> <small>(${who}${e.text ? `, <a href="${file}.txt">text</a>` : ""})</small></li>`)
    .join("")}</ul></body>`
);
console.log(`Wrote ${SAMPLES.length} previews to ${OUT}`);
