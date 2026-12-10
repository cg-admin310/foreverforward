// One-page summary for funders and public agencies, built from the same data
// as the /for-funders page so the two never disagree. Server-only.

import path from "path";
import React from "react";
import { Document, Font, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { CHANGE, CURRICULUM, MEASURES, MEASURES_NOTE, STORY, STORY_TAKEAWAY, WHO_WE_SERVE, type SourcedFigure } from "@/lib/data/funders";
import { PUBLISHED_WORK } from "@/lib/data/work";
import { CONTACT_INFO, MISSION } from "@/lib/constants";
import { SITE_HOST, siteUrl } from "@/lib/site";

/** The comparison in words, from the text or else from the bars. */
const pdfCompare = (f: SourcedFigure) =>
  (f.compare && f.compare.charAt(0).toLowerCase() + f.compare.slice(1)) ||
  (f.bars ? `vs. ${f.bars.filter((b) => !b.ours).map((b) => `${b.label} ${b.display}`).join(", ")}` : "");

// No hyphenation: without this, react-pdf breaks long words and leaks stray
// hyphens (like "(-") into the text. Registered once, whichever font is used.
Font.registerHyphenationCallback((w) => [w]);

let fontsReady: boolean | null = null;
/** Brand faces from the installed font packages; falls back to Helvetica. */
function fonts(): { body: string; display: string } {
  if (fontsReady === null) {
    try {
      const dir = (pkg: string) => path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files");
      Font.register({
        family: "Poppins",
        fonts: [
          { src: path.join(dir("poppins"), "poppins-latin-400-normal.woff"), fontWeight: 400 },
          { src: path.join(dir("poppins"), "poppins-latin-600-normal.woff"), fontWeight: 600 },
        ],
      });
      Font.register({
        family: "Big Shoulders",
        fonts: [{ src: path.join(dir("big-shoulders"), "big-shoulders-latin-800-normal.woff"), fontWeight: 800 }],
      });
      fontsReady = true;
    } catch {
      fontsReady = false;
    }
  }
  return fontsReady ? { body: "Poppins", display: "Big Shoulders" } : { body: "Helvetica", display: "Helvetica-Bold" };
}

const C = { ink: "#0F1E45", muted: "#4A5677", line: "#CBD2E3", night: "#0A1533", gold: "#FFC85C" };

function Summary() {
  const f = fonts();
  const s = StyleSheet.create({
    page: { fontFamily: f.body, color: C.ink, fontSize: 7.8, lineHeight: 1.32, paddingBottom: 34 },
    band: { backgroundColor: C.night, paddingVertical: 16, paddingHorizontal: 36 },
    name: { color: C.gold, fontSize: 9, fontWeight: 600 },
    title: { color: "#FFFFFF", fontFamily: f.display, fontWeight: 800, fontSize: 21, lineHeight: 1.1, marginTop: 4 },
    lead: { color: "#E6E6E6", fontSize: 8.8, lineHeight: 1.4, marginTop: 6 },
    body: { paddingHorizontal: 36, paddingTop: 8 },
    row: { flexDirection: "row", gap: 18 },
    col: { flex: 1 },
    h: { fontSize: 9.5, fontWeight: 600, marginTop: 8, marginBottom: 3, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: C.line },
    item: { marginBottom: 1.8 },
    strong: { fontWeight: 600 },
    muted: { color: C.muted },
    foot: { position: "absolute", bottom: 16, left: 36, right: 36, fontSize: 7.5, color: C.muted, flexDirection: "row", justifyContent: "space-between" },
  });
  const partners = PUBLISHED_WORK.filter((w) => w.kind === "partner").map((w) => w.org);
  return (
    <Document title="Forever Forward: summary for funders" author="Forever Forward Foundation">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.name}>FOREVER FORWARD FOUNDATION · LOS ANGELES</Text>
          <Text style={s.title}>Summary for funders and public agencies</Text>
          <Text style={s.lead}>{MISSION.statement}</Text>
        </View>
        <View style={s.body}>
          <View>
            <Text style={s.h}>Why technology, and why here</Text>
            {STORY.map((part) => (
              <Text key={part.id} style={s.item}>
                <Text style={s.strong}>{part.title}.</Text>{" "}
                {part.figures
                  .filter((f) => f.pdf)
                  .map((f) => `${f.value} ${f.label}${pdfCompare(f) ? ` (${pdfCompare(f)})` : ""}`)
                  .join("; ")}
                .{" "}
                <Text style={s.muted}>
                  {[...new Set(part.figures.filter((f) => f.pdf).map((f) => `${f.source}, ${f.year}`))].join("; ")}.
                </Text>
              </Text>
            ))}
            <Text style={s.item}>{STORY_TAKEAWAY}</Text>
          </View>
          <View style={s.row}>
            <View style={s.col}>
              <Text style={s.h}>Who we serve</Text>
              {WHO_WE_SERVE.map((w) => (
                <Text key={w.group} style={s.item}>
                  <Text style={s.strong}>{w.group}.</Text> {w.detail}
                </Text>
              ))}
              <Text style={s.h}>How change happens</Text>
              {CHANGE.map((c, i) => (
                <Text key={c.step} style={s.item}>
                  <Text style={s.strong}>
                    {i + 1}. {c.step}.
                  </Text>{" "}
                  {c.detail}
                </Text>
              ))}
            </View>
            <View style={s.col}>
              <Text style={s.h}>What we measure</Text>
              {MEASURES.map((m) => (
                <Text key={m.outcome} style={s.item}>
                  <Text style={s.strong}>{m.outcome}:</Text> {m.measure} <Text style={s.muted}>({m.source})</Text>
                </Text>
              ))}
              <Text style={s.item}>
                {MEASURES_NOTE} Groups of fewer than five are hidden. No demographics are collected from anyone under 18.
              </Text>
              <Text style={s.h}>Curriculum</Text>
              {CURRICULUM.map((c) => (
                <Text key={c.href} style={s.item}>
                  <Text style={s.strong}>{c.name}.</Text> {c.detail}{" "}
                  <Link src={siteUrl(c.href)}>Syllabus</Link>
                </Text>
              ))}
              <Text style={s.item}>
                Aligned with the objectives validated by CompTIA Tech+, and with California career technical education standards;
                credentialed review in progress.
              </Text>
            </View>
          </View>
          <Text style={s.h}>Organizations we build with</Text>
          <Text>{partners.join(" · ")}</Text>
          <Text style={s.h}>Who&apos;s accountable</Text>
          <Text>
            Forever Forward Foundation, 501(c)(3), EIN {CONTACT_INFO.ein}. Founded 2023. Thomas &ldquo;TJ&rdquo; Wilform,
            founder and CEO. {CONTACT_INFO.address}. {CONTACT_INFO.email} · {CONTACT_INFO.phone}.
          </Text>
        </View>
        <View style={s.foot} fixed>
          <Text>{SITE_HOST}/for-funders</Text>
          <Text>Logic models, evaluation plan and a sample outcomes report on request.</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderFunderSummary(): Promise<Buffer> {
  return renderToBuffer(<Summary />);
}
