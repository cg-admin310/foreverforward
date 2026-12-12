// Sends every email the site sends, with sample details, to one inbox, so you
// can see them as people will. Reads RESEND_API_KEY from .env.local.
//
//   npx tsx scripts/email/send-test.ts                      all of them, to hello@4everforward.net
//   npx tsx scripts/email/send-test.ts you@example.com      all of them, to that address
//   npx tsx scripts/email/send-test.ts you@example.com contact,event-paid   just those (names from email-previews/)
//
// Sending to hello@ also tests Cloudflare forwarding: they should land in the
// Gmail inbox. Subjects start with "[Test]" so they're easy to find and delete.

import { existsSync } from "node:fs";

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is empty. Paste the key into .env.local (RESEND_API_KEY=re_...) and run this again.");
    process.exit(1);
  }

  // Imported after the env file loads: lib/resend reads the key when it loads.
  const { SAMPLES } = await import("./samples");
  const { sendEmail } = await import("@/lib/resend");

  const to = process.argv[2] || "hello@4everforward.net";
  const only = process.argv[3]?.split(",").map((s) => s.trim()).filter(Boolean);
  const picked = only?.length ? SAMPLES.filter(([file]) => only.includes(file)) : SAMPLES;
  if (!picked.length) {
    console.error(`None of those names match. Pick from: ${SAMPLES.map(([f]) => f).join(", ")}`);
    process.exit(1);
  }

  console.log(`Sending ${picked.length} test email${picked.length === 1 ? "" : "s"} to ${to}\n`);
  let ok = 0;
  for (const [file, who, email] of picked) {
    const res = await sendEmail({
      to,
      subject: `[Test] ${email.subject}`,
      html: email.html,
      text: email.text || undefined,
      tags: [{ name: "kind", value: "test" }],
    });
    console.log(`${res.success ? "sent  " : "FAILED"}  ${file.padEnd(20)} ${who.padEnd(7)} ${email.subject}${res.success ? "" : `  (${res.error})`}`);
    if (res.success) ok++;
    // Resend allows a few requests a second; stay under it.
    await new Promise((r) => setTimeout(r, 600));
  }
  console.log(`\n${ok} of ${picked.length} sent. Check the inbox (and spam, the first time).`);
  if (ok < picked.length) process.exit(1);
}

main();
