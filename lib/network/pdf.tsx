// PDFs for the learning network: the completion certificate, the member's
// plan, the public syllabus, the facilitator guide and the worksheets.
// Server-only: rendered in route handlers that check who's asking first.
//
// Type: Big Shoulders for display, Poppins for body (docs/ART_DIRECTION.md),
// read from the @fontsource packages on disk so nothing is downloaded while
// rendering. If the files are missing or can't be read, the PDF is drawn in
// Helvetica instead of failing.

import fs from "node:fs";
import path from "node:path";
import React from "react";
import { Document, Font, Link, Page, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Styles } from "@react-pdf/renderer";
import type { JournalData } from "@/lib/actions/network/learning";
import type { Syllabus, SyllabusChapter } from "@/lib/network/syllabus";
import type { ChapterGuide, GuidePlanRow, GuideWorksheet, GuideWorksheetPrompt } from "@/lib/network/types";
import {
  FIRST_SESSION_CHECKLIST,
  ROOM_TECH_CHECK,
  TROUBLESHOOTING,
  aboutHours,
  checkedDate,
  groupTesting,
  leadsToCareers,
  measurement,
  REVIEWER_PENDING,
  sessionCount,
  stageLook,
  stepChip,
  type CourseExtras,
  type StageLook,
} from "@/components/network/syllabus/data";
import { CAREER_ROLES, LA_HELP_DESK, TECH_PLUS } from "@/scripts/network-content/career-facts";

/* ----------------------------------------------------------------------------
 * Fonts
 * ------------------------------------------------------------------------- */

type Style = Styles[string];

interface FontSet {
  body: string;
  display: string;
  mono: string;
}

// Family names are our own so they never collide with another module that
// registers "Poppins" from elsewhere (lib/pdf/document-generator.tsx does).
const BRAND: FontSet = { body: "FF Poppins", display: "FF Big Shoulders", mono: "Courier" };
const FALLBACK: FontSet = { body: "Helvetica", display: "Helvetica", mono: "Courier" };

let brandFonts: "unknown" | "ready" | "failed" = "unknown";

function fontFile(pkg: string, file: string): string {
  return path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files", file);
}

function registerBrandFonts(): boolean {
  if (brandFonts !== "unknown") return brandFonts === "ready";
  try {
    const poppins = [400, 600, 700].map((w) => ({ src: fontFile("poppins", `poppins-latin-${w}-normal.woff`), fontWeight: w }));
    const shoulders = [400, 700, 800].map((w) => ({
      src: fontFile("big-shoulders", `big-shoulders-latin-${w}-normal.woff`),
      fontWeight: w,
    }));
    if (![...poppins, ...shoulders].every((f) => fs.existsSync(f.src))) {
      brandFonts = "failed";
      return false;
    }
    Font.register({ family: BRAND.body, fonts: poppins });
    Font.register({ family: BRAND.display, fonts: shoulders });
    brandFonts = "ready";
  } catch (error) {
    console.error("[network pdf] brand fonts could not be registered; using Helvetica", error);
    brandFonts = "failed";
  }
  return brandFonts === "ready";
}

/**
 * Renders in the brand fonts. If that fails and the same document renders in
 * Helvetica, the fonts were the problem: they're switched off for this
 * process and the Helvetica copy is returned. Any other failure is thrown.
 */
async function render(build: (f: FontSet) => React.JSX.Element): Promise<Buffer> {
  if (!registerBrandFonts()) return renderToBuffer(build(FALLBACK));
  try {
    return await renderToBuffer(build(BRAND));
  } catch (error) {
    const plain = await renderToBuffer(build(FALLBACK));
    console.error("[network pdf] brand fonts failed while rendering; using Helvetica", error);
    brandFonts = "failed";
    return plain;
  }
}

/* ----------------------------------------------------------------------------
 * Shared look
 * ------------------------------------------------------------------------- */

const C = {
  ink: "#0F1E45",
  gold: "#F2A93B",
  paper: "#FBFAF6",
  muted: "#4A5677",
  soft: "#5B6785",
  line: "#D5DBEA",
  rule: "#BDB8AB",
  night: "#0F1E45",
  white: "#FFFFFF",
};

const MARGIN = 56;

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function base(f: FontSet) {
  return {
    page: { backgroundColor: C.white, fontFamily: f.body, fontSize: 10, color: C.ink, paddingTop: MARGIN, paddingBottom: 64, paddingHorizontal: MARGIN, lineHeight: 1.45 } as Style,
    kicker: { fontFamily: f.body, fontWeight: 600, fontSize: 9, color: C.muted, letterSpacing: 0.4, marginBottom: 6 } as Style,
    h1: { fontFamily: f.display, fontWeight: 800, fontSize: 34, lineHeight: 1.05, marginBottom: 14 } as Style,
    h2: { fontFamily: f.display, fontWeight: 800, fontSize: 20, lineHeight: 1.1, marginTop: 14, marginBottom: 8 } as Style,
    h3: { fontFamily: f.body, fontWeight: 600, fontSize: 11, marginTop: 10, marginBottom: 4 } as Style,
    p: { fontSize: 10, lineHeight: 1.5, marginBottom: 6 } as Style,
    small: { fontSize: 8.5, color: C.muted, lineHeight: 1.45 } as Style,
    bold: { fontWeight: 600 } as Style,
    bullet: { flexDirection: "row", marginBottom: 3 } as Style,
    bulletMark: { width: 12, fontSize: 10 } as Style,
    bulletText: { flex: 1, fontSize: 10, lineHeight: 1.45 } as Style,
    link: { color: C.ink, textDecoration: "underline" } as Style,
  };
}

/** The signal-color line across the top of every reading page. */
function TopLine({ look }: { look: StageLook }) {
  return <View fixed style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, backgroundColor: look.signal }} />;
}

function Footer({ f, left }: { f: FontSet; left: string }) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        bottom: 28,
        left: MARGIN,
        right: MARGIN,
        flexDirection: "row",
        justifyContent: "space-between",
        fontFamily: f.body,
        fontSize: 7.5,
        color: C.soft,
      }}
    >
      <Text>{left}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
    </View>
  );
}

function Bullets({ f, items, mark = "•" }: { f: FontSet; items: string[]; mark?: string }) {
  const s = base(f);
  return (
    <View>
      {items.map((item, i) => (
        <View key={i} style={s.bullet} wrap={false}>
          <Text style={s.bulletMark}>{mark === "#" ? `${i + 1}.` : mark}</Text>
          <Text style={s.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

interface Column {
  label: string;
  flex: number;
  mono?: boolean;
}

/** A plain table: header row, then rows that never split across pages. */
function Table({ f, cols, rows }: { f: FontSet; cols: Column[]; rows: string[][] }) {
  const cell = (c: Column, header: boolean): Style => ({
    flex: c.flex,
    paddingVertical: 5,
    paddingRight: 8,
    fontSize: header ? 8 : 9,
    fontFamily: c.mono && !header ? f.mono : f.body,
    fontWeight: header ? 600 : 400,
    color: header ? C.muted : C.ink,
    lineHeight: 1.4,
  });
  return (
    <View style={{ marginTop: 4, marginBottom: 10 }}>
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.ink }} wrap={false}>
        {cols.map((c) => (
          <Text key={c.label} style={cell(c, true)}>
            {c.label}
          </Text>
        ))}
      </View>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: "row", borderBottomWidth: 0.75, borderBottomColor: C.line }} wrap={false}>
          {cols.map((c, j) => (
            <Text key={c.label} style={cell(c, false)}>
              {row[j] ?? ""}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Full-width stage-colored cover band with the course's name. */
function CoverBand({
  f,
  look,
  kicker,
  title,
  tagline,
  height = 330,
}: {
  f: FontSet;
  look: StageLook;
  kicker: string;
  title: string;
  tagline?: string | null;
  height?: number;
}) {
  return (
    <View style={{ backgroundColor: look.stage, height, paddingHorizontal: MARGIN, paddingTop: 48, paddingBottom: 40, justifyContent: "space-between" }}>
      <Text style={{ fontFamily: f.body, fontWeight: 600, fontSize: 9, color: look.mutedOnStage, letterSpacing: 0.6 }}>
        FOREVER FORWARD LEARNING NETWORK
      </Text>
      <View>
        <Text style={{ fontFamily: f.body, fontWeight: 600, fontSize: 11, color: look.signal, marginBottom: 8 }}>{kicker}</Text>
        <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 46, lineHeight: 1, color: look.onStage }}>{title}</Text>
        {tagline ? (
          <Text style={{ fontFamily: f.body, fontSize: 13, lineHeight: 1.45, color: look.onStage, marginTop: 12, maxWidth: 420 }}>
            {tagline}
          </Text>
        ) : null}
        <View style={{ height: 3, width: 72, backgroundColor: look.signal, marginTop: 18 }} />
      </View>
    </View>
  );
}

/* ----------------------------------------------------------------------------
 * Certificate
 * ------------------------------------------------------------------------- */

export interface CertificateInput {
  memberName: string;
  courseTitle: string;
  orgName: string;
  /** Set when the course was made by another org (Forever Forward) and offered by this one. */
  madeBy: string | null;
  issuedAt: string;
  code: string;
  verifyUrl: string;
  /** net_certificates.contact_hours, when the course records it. */
  contactHours?: number | null;
  /** net_certificates.alignment_note: one "Aligned to ..." line. */
  alignmentNote?: string | null;
  /** net_courses.stage_theme; ember when not set. */
  stageTheme?: string | null;
  /** Interactive labs finished, of the course's labs. Left off when the course has none. */
  labs?: { finished: number; total: number } | null;
  /** Headset jobs the learner finished and an instructor confirmed. Left off at 0. */
  headsetJobs?: number;
  /** The hands-on check, when passed: the first name of the instructor who confirmed it. */
  handsOnBy?: string | null;
  /** Set when the hands-on check was passed. */
  handsOnPassed?: boolean;
}

/** The lines that say what the learner actually did. */
export function evidenceLines(d: Pick<CertificateInput, "labs" | "headsetJobs" | "handsOnBy" | "handsOnPassed">): string[] {
  const lines: string[] = [];
  if (d.labs && d.labs.total > 0) lines.push(`Interactive labs finished: ${d.labs.finished} of ${d.labs.total}`);
  if (d.headsetJobs && d.headsetJobs > 0) {
    lines.push(`Proving Ground headset practice: ${d.headsetJobs} ${d.headsetJobs === 1 ? "job" : "jobs"} confirmed by an instructor`);
  }
  if (d.handsOnPassed) lines.push(`Hands-on check: passed${d.handsOnBy ? `, confirmed by ${d.handsOnBy}` : ""}`);
  return lines;
}

function hoursLine(hours: number | null | undefined): string | null {
  if (typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0) return null;
  const h = Math.round(hours * 10) / 10;
  return `${h} ${h === 1 ? "hour" : "hours"} of instruction`;
}

function CertificateDoc({ d, f }: { d: CertificateInput; f: FontSet }) {
  const look = stageLook(d.stageTheme);
  const hours = hoursLine(d.contactHours);
  const note = (d.alignmentNote ?? "").trim();
  const evidence = evidenceLines(d);
  const label: Style = { fontSize: 7.5, color: C.muted, marginBottom: 3, fontWeight: 600, letterSpacing: 0.3 };
  return (
    <Document title={`${d.courseTitle} certificate`} author="Forever Forward">
      <Page size="LETTER" orientation="landscape" style={{ flexDirection: "row", backgroundColor: C.paper, fontFamily: f.body, color: C.ink }}>
        <View style={{ width: 160, backgroundColor: look.stage, padding: 28, justifyContent: "space-between" }}>
          <Text style={{ color: look.signal, fontFamily: f.display, fontWeight: 800, fontSize: 30 }}>FF</Text>
          <Text style={{ color: look.mutedOnStage, fontSize: 9, lineHeight: 1.5 }}>Forever Forward{"\n"}Learning Network</Text>
        </View>
        <View style={{ flex: 1, paddingVertical: 50, paddingHorizontal: 58, justifyContent: "space-between" }}>
          <View>
            <View style={{ height: 3, width: 64, backgroundColor: look.theme === "orbit" ? "#1FA9C4" : C.gold, marginBottom: 20 }} />
            <Text style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Certificate of Completion</Text>
            <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 38, lineHeight: 1.05 }}>{d.courseTitle}</Text>
            <Text style={{ fontFamily: f.display, fontWeight: 700, fontSize: 40, marginTop: 28, lineHeight: 1.05 }}>{d.memberName}</Text>
            <Text style={{ fontSize: 12.5, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>
              finished every chapter, lesson and exam of <Text style={{ fontWeight: 600, color: C.ink }}>{d.courseTitle}</Text>
              {d.madeBy ? `, a ${d.madeBy} course offered by ${d.orgName}.` : `, offered by ${d.orgName}.`}
            </Text>
            {hours || note ? (
              <View style={{ marginTop: 12 }}>
                {hours ? <Text style={{ fontSize: 11, fontWeight: 600 }}>{hours}</Text> : null}
                {note ? <Text style={{ fontSize: 9.5, color: C.muted, marginTop: 3, lineHeight: 1.45 }}>{note}</Text> : null}
              </View>
            ) : null}
            {evidence.length ? (
              <View style={{ marginTop: 10 }}>
                {evidence.map((line) => (
                  <Text key={line} style={{ fontSize: 10, marginTop: 2, lineHeight: 1.4 }}>
                    {line}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
            <View>
              <Text style={label}>ISSUED</Text>
              <Text style={{ fontSize: 10.5 }}>{day(d.issuedAt)}</Text>
            </View>
            <View>
              <Text style={label}>CERTIFICATE CODE</Text>
              <Text style={{ fontFamily: "Courier-Bold", fontSize: 12 }}>{d.code}</Text>
            </View>
            <View style={{ maxWidth: 230 }}>
              <Text style={label}>CHECK THAT IT&apos;S REAL</Text>
              <Text style={{ fontSize: 8.5 }}>{d.verifyUrl}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export function renderCertificate(d: CertificateInput): Promise<Buffer> {
  return render((f) => <CertificateDoc d={d} f={f} />);
}

/* ----------------------------------------------------------------------------
 * Plan: the member's reflections and missions, chapter by chapter, then a
 * portfolio page of the missions they finished
 * ------------------------------------------------------------------------- */

function PlanDoc({ data, generatedAt, f, look }: { data: JournalData; generatedAt: string; f: FontSet; look: StageLook }) {
  const s = base(f);
  const box: Style = { width: 10, height: 10, borderWidth: 1, borderColor: C.ink, marginRight: 8, marginTop: 2 };
  const boxOn: Style = { ...box, backgroundColor: C.ink };
  const entry: Style = { marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line };
  const missions = data.chapters.flatMap((ch) =>
    ch.entries.filter((e) => e.type === "action" && e.accepted).map((e) => ({ chapter: ch.title, e }))
  );

  return (
    <Document title={`${data.planTitle}: ${data.courseTitle}`} author={data.memberName}>
      <Page size="LETTER" style={{ backgroundColor: look.stage, fontFamily: f.body, padding: 60, justifyContent: "space-between" }}>
        <View>
          <Text style={{ color: look.signal, fontSize: 12, fontWeight: 600 }}>{data.courseTitle}</Text>
          <Text style={{ color: look.onStage, fontFamily: f.display, fontWeight: 800, fontSize: 52, marginTop: 14, lineHeight: 1 }}>
            {data.planTitle}
          </Text>
          <Text style={{ color: look.onStage, fontSize: 18, marginTop: 24 }}>{data.memberName}</Text>
          <View style={{ height: 3, width: 72, backgroundColor: look.signal, marginTop: 22 }} />
        </View>
        <Text style={{ color: look.mutedOnStage, fontSize: 10, lineHeight: 1.6, maxWidth: 360 }}>
          Everything you wrote and every mission you took on, in your own words. This plan is yours. Nobody else can see
          it unless you share it. Made {day(generatedAt)}.
        </Text>
      </Page>

      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        {data.chapters.map((ch) => (
          <View key={ch.title} wrap>
            <Text style={s.h2} minPresenceAhead={80}>
              {ch.title}
            </Text>
            {ch.entries.map((e) => (
              <View key={e.itemId} style={entry} wrap={e.answer.length > 1200}>
                <Text style={{ fontWeight: 600, fontSize: 10.5, color: C.muted, marginBottom: 5, lineHeight: 1.4 }}>
                  {e.type === "action" ? `Mission: ${e.title}` : e.prompt || e.title}
                </Text>
                {e.type === "reflection" ? (
                  e.answer.trim() ? (
                    <Text style={{ fontSize: 11, lineHeight: 1.6 }}>{e.answer.trim()}</Text>
                  ) : (
                    <Text style={{ fontSize: 10, color: C.soft }}>Not answered yet.</Text>
                  )
                ) : (
                  <View>
                    {e.checklist.map((c, i) => (
                      <View key={i} style={{ flexDirection: "row", marginBottom: 4 }}>
                        <View style={e.checked.includes(i) ? boxOn : box} />
                        <Text style={{ fontSize: 10.5, flex: 1, lineHeight: 1.4 }}>{c}</Text>
                      </View>
                    ))}
                    {!e.accepted && <Text style={{ fontSize: 10, color: C.soft }}>Not taken on yet.</Text>}
                  </View>
                )}
              </View>
            ))}
          </View>
        ))}
        <Footer f={f} left={`${data.planTitle}, ${data.memberName}`} />
      </Page>

      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        <Text style={s.kicker}>{data.courseTitle.toUpperCase()}</Text>
        <Text style={s.h1}>Portfolio</Text>
        <Text style={s.p}>
          The missions {data.memberName} finished in {data.courseTitle}, with what they did and what they wrote about it.
        </Text>
        {missions.length === 0 ? (
          <Text style={{ ...s.p, color: C.soft, marginTop: 10 }}>No missions finished yet.</Text>
        ) : (
          missions.map(({ chapter, e }) => {
            const done = e.checklist.filter((_, i) => e.checked.includes(i));
            const evidence = e.answer.trim();
            return (
              <View key={e.itemId} style={{ ...entry, marginTop: 6 }} wrap={evidence.length > 1200}>
                <Text style={{ fontSize: 8.5, color: C.muted }}>{chapter}</Text>
                <Text style={{ fontFamily: f.display, fontWeight: 700, fontSize: 16, marginTop: 2, marginBottom: 6 }}>{e.title}</Text>
                {e.checklist.length > 0 && (
                  <View style={{ marginBottom: 6 }}>
                    {e.checklist.map((c, i) => (
                      <View key={i} style={{ flexDirection: "row", marginBottom: 3 }}>
                        <View style={e.checked.includes(i) ? boxOn : box} />
                        <Text style={{ fontSize: 10, flex: 1, lineHeight: 1.4 }}>{c}</Text>
                      </View>
                    ))}
                    <Text style={{ fontSize: 8.5, color: C.muted, marginTop: 2 }}>
                      {done.length} of {e.checklist.length} done
                    </Text>
                  </View>
                )}
                {evidence ? (
                  <View style={{ borderLeftWidth: 2, borderLeftColor: C.rule, paddingLeft: 10, marginTop: 4 }}>
                    <Text style={{ fontSize: 8.5, fontWeight: 600, color: C.muted, marginBottom: 2 }}>In their words</Text>
                    <Text style={{ fontSize: 10.5, lineHeight: 1.6 }}>{evidence}</Text>
                  </View>
                ) : null}
                {e.updatedAt ? <Text style={{ fontSize: 8, color: C.soft, marginTop: 6 }}>Last updated {day(e.updatedAt)}</Text> : null}
              </View>
            );
          })
        )}
        <Footer f={f} left={`${data.planTitle}, ${data.memberName}: portfolio`} />
      </Page>
    </Document>
  );
}

export function renderPlan(data: JournalData, stageTheme?: string | null): Promise<Buffer> {
  const generatedAt = new Date().toISOString();
  const look = stageLook(stageTheme);
  return render((f) => <PlanDoc data={data} generatedAt={generatedAt} f={f} look={look} />);
}

/* ----------------------------------------------------------------------------
 * Syllabus
 * ------------------------------------------------------------------------- */

export interface SyllabusPdfInput {
  syllabus: Syllabus;
  extras: CourseExtras;
  /** The public page, printed in the footer. */
  pageUrl: string;
  /** Where an organization asks to join the network. */
  joinUrl: string;
}

function chapterSteps(ch: SyllabusChapter): string {
  return ch.steps
    .map(stepChip)
    .filter((x): x is string => !!x)
    .join(", ");
}

function SyllabusDoc({ d, f }: { d: SyllabusPdfInput; f: FontSet }) {
  const { syllabus: sy, extras } = d;
  const { course } = sy;
  const look = extras.look;
  const s = base(f);
  const sessions = sessionCount(sy);
  const selfPaced = aboutHours(course.selfPacedMinutes);
  const led = aboutHours(course.ledMinutes);
  const footer = `${course.title} syllabus${course.version ? `, version ${course.version}` : ""}. ${d.pageUrl}`;
  const facts = [
    sessions ? { big: `${sessions} sessions`, small: led ? `with an instructor, ${led} in all` : "with an instructor" } : null,
    selfPaced ? { big: selfPaced.charAt(0).toUpperCase() + selfPaced.slice(1), small: "of online steps and job simulators" } : null,
    { big: "Free", small: "for every partner organization" },
  ].filter((x): x is { big: string; small: string } => !!x);
  const measures = measurement(sy);
  const careers = leadsToCareers(look);

  return (
    <Document title={`${course.title} syllabus`} author="Forever Forward">
      {/* Cover */}
      <Page size="LETTER" style={{ backgroundColor: C.white, fontFamily: f.body, color: C.ink }}>
        <CoverBand f={f} look={look} kicker="Syllabus" title={course.title} tagline={course.tagline} height={360} />
        <View style={{ paddingHorizontal: MARGIN, paddingTop: 30 }}>
          {course.audience ? (
            <Text style={{ fontSize: 11, marginBottom: 18 }}>
              <Text style={{ fontWeight: 600 }}>For: </Text>
              {course.audience}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 12 }}>
            {facts.map((x) => (
              <View key={x.small} style={{ flex: 1, paddingRight: 20 }}>
                <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 21, lineHeight: 1.05 }}>{x.big}</Text>
                <Text style={{ fontSize: 9, color: C.muted, marginTop: 3 }}>{x.small}</Text>
              </View>
            ))}
          </View>
          {course.summary ? <Text style={{ ...s.p, fontSize: 10.5, marginTop: 22, lineHeight: 1.6 }}>{course.summary}</Text> : null}
        </View>
        <Footer f={f} left={footer} />
      </Page>

      {/* Objectives */}
      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        <Text style={s.kicker}>{course.title.toUpperCase()}</Text>
        <Text style={s.h1}>What you&apos;ll be able to do</Text>
        {sy.chapters.map((ch, i) => (
          <View key={ch.id} style={{ marginBottom: 8 }}>
            <Text style={s.h3} minPresenceAhead={40}>
              Chapter {i + 1}. {ch.title}
            </Text>
            {ch.objectives.length ? (
              ch.objectives.map((o, n) => (
                <View key={o.key} style={s.bullet} wrap={false}>
                  <Text style={{ width: 18, fontSize: 10 }}>{n + 1}.</Text>
                  <Text style={s.bulletText}>{o.text}</Text>
                  <Text style={{ width: 70, fontSize: 7.5, color: C.soft, fontFamily: f.mono, textAlign: "right" }}>{o.key}</Text>
                </View>
              ))
            ) : (
              <Text style={s.small}>Objectives for this chapter are being written.</Text>
            )}
          </View>
        ))}
        <Footer f={f} left={footer} />
      </Page>

      {/* How it's taught */}
      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        <Text style={s.kicker}>{course.title.toUpperCase()}</Text>
        <Text style={s.h1}>How it&apos;s taught</Text>
        <Text style={s.p}>
          Every chapter is taught as a class session by a trained instructor, from a partner organization or from Forever
          Forward. Learners do the chapter&apos;s online steps and Proving Ground job simulators in and around the session.
        </Text>
        <Table
          f={f}
          cols={[
            { label: "Chapter", flex: 2.2 },
            { label: "Online steps", flex: 0.8 },
            { label: "Session", flex: 0.7 },
            { label: "Steps", flex: 3.3 },
          ]}
          rows={sy.chapters.map((ch, i) => [
            `${i + 1}. ${ch.title}${ch.summary ? `\n${ch.summary}` : ""}`,
            ch.contactMinutes ? `${ch.contactMinutes} min` : "",
            ch.ledMinutes ? `${ch.ledMinutes} min` : "",
            chapterSteps(ch),
          ])}
        />
        <Footer f={f} left={footer} />
      </Page>

      {/* How we measure it */}
      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        <Text style={s.kicker}>{course.title.toUpperCase()}</Text>
        <Text style={s.h1}>How we measure it</Text>
        {measures.length ? (
          <Table
            f={f}
            cols={[
              { label: "What", flex: 1 },
              { label: "How", flex: 4 },
            ]}
            rows={measures.map((m) => [m.label, m.text])}
          />
        ) : (
          <Text style={s.p}>This course has no tests yet.</Text>
        )}

        <Text style={s.h2} minPresenceAhead={60}>
          Aligned to
        </Text>
        <Text style={s.p}>
          Which objective maps to which code is Forever Forward&apos;s own judgment. The course is aligned to these
          frameworks; it is not approved or certified by their publishers.
        </Text>
        {sy.standards.length === 0 ? <Text style={s.small}>No standards are mapped yet.</Text> : null}
        {sy.standards.map((fw) => (
          <View key={fw.id} style={{ marginTop: 6 }}>
            <Text style={s.h3} minPresenceAhead={50}>
              {fw.name}
            </Text>
            <Text style={s.small}>
              {[fw.publisher, fw.checked ? `checked ${checkedDate(fw.checked)}` : null].filter(Boolean).join(", ")}
              {fw.sourceUrl ? ". Source: " : ""}
              {fw.sourceUrl ? (
                <Link src={fw.sourceUrl} style={s.link}>
                  {fw.sourceUrl}
                </Link>
              ) : null}
            </Text>
            {fw.note ? <Text style={{ ...s.small, marginTop: 2 }}>{fw.note}</Text> : null}
            {fw.rows.length ? (
              <Table
                f={f}
                cols={[
                  { label: "Code", flex: 0.7, mono: true },
                  { label: "Label", flex: 3 },
                  { label: "Objectives", flex: 1.8, mono: true },
                ]}
                rows={fw.rows.map((r) => [r.code, r.label, r.objectives.join(", ")])}
              />
            ) : (
              <Text style={{ ...s.small, marginTop: 4, marginBottom: 6 }}>No objectives mapped to this framework yet.</Text>
            )}
          </View>
        ))}
        <Text style={{ fontSize: 10, marginTop: 10 }} wrap={false}>
          {extras.reviewer ? (
            <>
              <Text style={{ fontWeight: 600 }}>Mapping reviewed by: </Text>
              {extras.reviewer}
            </>
          ) : (
            REVIEWER_PENDING
          )}
        </Text>
        <Footer f={f} left={footer} />
      </Page>

      {/* Where this leads, and bringing it to an organization */}
      <Page size="LETTER" style={s.page} wrap>
        <TopLine look={look} />
        <Text style={s.kicker}>{course.title.toUpperCase()}</Text>
        <Text style={s.h1}>Where this leads</Text>
        {careers ? (
          <View>
            <Text style={s.p}>
              A common path into IT work. Figures are medians or averages from public sources, not a promise of pay.
            </Text>
            <Table
              f={f}
              cols={[
                { label: "Rung", flex: 1.3 },
                { label: "Federal occupation", flex: 1.6 },
                { label: "Pay", flex: 1.4 },
                { label: "Getting in", flex: 2.6 },
              ]}
              rows={CAREER_ROLES.map((r) => [
                r.rung,
                `${r.socTitle} (${r.soc})`,
                `${r.pay.value}\n${r.pay.label}${r.outlook ? `\nOutlook: ${r.outlook.value}` : ""}`,
                r.entry,
              ])}
            />
            <Text style={s.small}>
              {LA_HELP_DESK.label}: {LA_HELP_DESK.value}. {LA_HELP_DESK.publisher}.
            </Text>
            <Text style={{ ...s.h3, marginTop: 12 }}>Sources</Text>
            {[...new Map([...CAREER_ROLES.flatMap((r) => (r.outlook ? [r.pay, r.outlook] : [r.pay])), LA_HELP_DESK].map((x) => [x.source, x] as const)).values()].map(
              (x) => (
                <Text key={x.source} style={s.small}>
                  {x.publisher}, checked {checkedDate(x.checked)}:{" "}
                  <Link src={x.source} style={s.link}>
                    {x.source}
                  </Link>
                </Text>
              )
            )}
            <Text style={s.small}>{TECH_PLUS.next}</Text>
          </View>
        ) : (
          <Text style={s.p}>
            Finishing is a start. Learners leave with a certificate, a plan in their own words, and a next step to take.
          </Text>
        )}
        {course.alignment?.credential ? (
          <Text style={{ ...s.p, marginTop: 8 }}>
            <Text style={{ fontWeight: 600 }}>{course.alignment.credential.name}. </Text>
            {course.alignment.credential.note}
          </Text>
        ) : null}
        {extras.nextStepLabel ? (
          <Text style={{ ...s.p, marginTop: 8 }}>
            <Text style={{ fontWeight: 600 }}>Next step: </Text>
            {extras.nextStepLabel}
          </Text>
        ) : null}

        <Text style={{ ...s.h2, marginTop: 24 }} minPresenceAhead={80}>
          Bring it to your organization
        </Text>
        <Bullets
          f={f}
          items={[
            "Lead it yourself after a short facilitator course, or have one of our instructors teach it at your site.",
            "We'll send you a quote, and a sponsor can cover it. Your learners never pay.",
            "A facilitator guide and printable worksheets come with it.",
            "Your members sign up on your organization's own page. You see their progress and outcomes in your reports.",
          ]}
        />
        <Text style={{ ...s.p, marginTop: 6 }}>
          Ask to join: {d.joinUrl}
          {extras.ownerContactEmail ? `  Questions: ${extras.ownerContactEmail}` : ""}
        </Text>
        <Footer f={f} left={footer} />
      </Page>

      {/* Glossary */}
      {sy.glossary.length > 0 && (
        <Page size="LETTER" style={s.page} wrap>
          <TopLine look={look} />
          <Text style={s.kicker}>{course.title.toUpperCase()}</Text>
          <Text style={s.h1}>Glossary</Text>
          {sy.glossary.map((g) => (
            <View key={g.term} style={{ flexDirection: "row", marginBottom: 6 }} wrap={false}>
              <Text style={{ width: 130, fontWeight: 600, fontSize: 10, paddingRight: 10 }}>{g.term}</Text>
              <Text style={{ flex: 1, fontSize: 10, lineHeight: 1.45 }}>{g.meaning}</Text>
            </View>
          ))}
          <Footer f={f} left={footer} />
        </Page>
      )}
    </Document>
  );
}

export function renderSyllabus(d: SyllabusPdfInput): Promise<Buffer> {
  return render((f) => <SyllabusDoc d={d} f={f} />);
}

/* ----------------------------------------------------------------------------
 * Facilitator guide
 * ------------------------------------------------------------------------- */

export interface GuidePdfInput {
  syllabus: Syllabus;
  extras: CourseExtras;
  /** Only this chapter, when set. */
  chapterId?: string | null;
}

function planRows(ch: SyllabusChapter, plan: GuidePlanRow[]): string[][] {
  const titleOf = (key: string) => ch.steps.find((st) => st.key === key);
  return plan.map((row) => [
    `${row.minutes} min`,
    row.label,
    (row.stepKeys ?? [])
      .map((k) => {
        const st = titleOf(k);
        return st ? stepChip(st) ?? st.title : null;
      })
      .filter((x): x is string => !!x)
      .join(", "),
    row.how ?? "",
  ]);
}

function GuideChapter({ f, ch, n, look, courseTitle }: { f: FontSet; ch: SyllabusChapter; n: number; look: StageLook; courseTitle: string }) {
  const s = base(f);
  const g: ChapterGuide = ch.guide ?? {};
  const planCols: Column[] = [
    { label: "Time", flex: 0.6 },
    { label: "Part", flex: 1.6 },
    { label: "Steps", flex: 1.6 },
    { label: "How", flex: 3 },
  ];
  const debriefs = (g.debriefs ?? []).map((d) => ({ d, step: ch.steps.find((st) => st.key === d.stepKey) }));
  const coaching = (g.labCoaching ?? [])
    .filter((c) => c.commonMistakes?.length)
    .flatMap((c) => {
      const step = ch.steps.find((st) => st.key === c.stepKey);
      const name = step ? stepChip(step) ?? step.title : c.stepKey;
      return c.commonMistakes.map((m, i) => [i === 0 ? name : "", m.mistake, m.say]);
    });
  return (
    <Page size="LETTER" style={s.page} wrap>
      <TopLine look={look} />
      <Text style={s.kicker}>{`${courseTitle.toUpperCase()}  /  CHAPTER ${n}`}</Text>
      <Text style={s.h1}>{ch.title}</Text>
      <Text style={s.p}>
        {[ch.ledMinutes ? `${ch.ledMinutes} minute class session` : null, ch.contactMinutes ? `${ch.contactMinutes} minutes of online steps` : null]
          .filter(Boolean)
          .join(". ") || "Time not set yet."}
      </Text>

      {ch.objectives.length > 0 && (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>Objectives</Text>
          <Bullets f={f} mark="#" items={ch.objectives.map((o) => `${o.text} (${o.key})`)} />
        </View>
      )}

      {g.plan60?.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={60}>60-minute session</Text>
          <Table f={f} cols={planCols} rows={planRows(ch, g.plan60)} />
        </View>
      ) : null}
      {g.plan90?.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={60}>90-minute session</Text>
          <Table f={f} cols={planCols} rows={planRows(ch, g.plan90)} />
        </View>
      ) : null}

      {g.materials?.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>Materials</Text>
          <Bullets f={f} items={g.materials} />
        </View>
      ) : null}
      {g.talkingPoints?.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>Talking points</Text>
          <Bullets f={f} items={g.talkingPoints} />
        </View>
      ) : null}
      {g.discussion?.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>Discussion questions</Text>
          <Bullets f={f} mark="#" items={g.discussion} />
        </View>
      ) : null}
      {debriefs.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={60}>Scene debriefs</Text>
          <Table
            f={f}
            cols={[
              { label: "Step", flex: 1.2 },
              { label: "Ask", flex: 2.6 },
              { label: "A good answer sounds like", flex: 2.6 },
            ]}
            rows={debriefs.map(({ d, step }) => [
              step ? stepChip(step) ?? step.title : d.stepKey,
              d.ask.map((a) => `• ${a}`).join("\n"),
              d.lookFor,
            ])}
          />
        </View>
      ) : null}
      {coaching.length ? (
        <View>
          <Text style={s.h2} minPresenceAhead={60}>Lab coaching: common wrong moves</Text>
          <Table
            f={f}
            cols={[
              { label: "Lab", flex: 1.2 },
              { label: "Common wrong move", flex: 2.6 },
              { label: "What to say", flex: 2.6 },
            ]}
            rows={coaching}
          />
        </View>
      ) : null}
      {g.sensitive?.length ? (
        <View wrap={false} style={{ borderWidth: 1, borderColor: C.ink, padding: 10, marginTop: 10 }}>
          <Text style={{ ...s.h3, marginTop: 0 }}>Handle with care</Text>
          <Bullets f={f} items={g.sensitive} />
        </View>
      ) : null}
      {g.followUp ? (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>Follow-up</Text>
          <Text style={s.p}>{g.followUp}</Text>
        </View>
      ) : null}
      {g.notes || ch.facilitatorNotes ? (
        <View>
          <Text style={s.h2} minPresenceAhead={40}>More notes</Text>
          {g.notes ? <Text style={s.p}>{g.notes}</Text> : null}
          {ch.facilitatorNotes ? <Text style={s.p}>{ch.facilitatorNotes}</Text> : null}
        </View>
      ) : null}
      <Footer f={f} left={`${courseTitle} facilitator guide. Chapter ${n}: ${ch.title}`} />
    </Page>
  );
}

function GuideDoc({ d, f }: { d: GuidePdfInput; f: FontSet }) {
  const { syllabus: sy, extras } = d;
  const look = extras.look;
  const s = base(f);
  const chapters = sy.chapters
    .map((ch, i) => ({ ch, n: i + 1 }))
    .filter(({ ch }) => !d.chapterId || ch.id === d.chapterId);
  const whole = !d.chapterId;
  const footer = `${sy.course.title} facilitator guide`;
  return (
    <Document title={`${sy.course.title} facilitator guide`} author="Forever Forward">
      {whole && (
        <Page size="LETTER" style={{ backgroundColor: C.white, fontFamily: f.body, color: C.ink }}>
          <CoverBand f={f} look={look} kicker="Facilitator guide" title={sy.course.title} tagline={sy.course.tagline} height={360} />
          <View style={{ paddingHorizontal: MARGIN, paddingTop: 30 }}>
            <Text style={s.p}>
              {sy.chapters.length} chapters. {aboutHours(sy.course.selfPacedMinutes) ? `Online steps: ${aboutHours(sy.course.selfPacedMinutes)}. ` : ""}
              {sessionCount(sy) ? `Class: ${sessionCount(sy)} sessions${aboutHours(sy.course.ledMinutes) ? `, ${aboutHours(sy.course.ledMinutes)} in all` : ""}.` : ""}
            </Text>
            <Text style={s.small}>
              For facilitators only. Test answer keys are never included; the worksheet answer key is a separate download.
            </Text>
          </View>
          <Footer f={f} left={footer} />
        </Page>
      )}
      {whole && (
        <Page size="LETTER" style={s.page} wrap>
          <TopLine look={look} />
          <Text style={s.kicker}>{sy.course.title.toUpperCase()}</Text>
          <Text style={s.h1}>Running it with a group</Text>
          <Table
            f={f}
            cols={[
              { label: "Test", flex: 1 },
              { label: "How it works in a group", flex: 4 },
            ]}
            rows={groupTesting(sy).map((m) => [m.label, m.text])}
          />
          <Text style={s.h2}>Before your first session</Text>
          {FIRST_SESSION_CHECKLIST.map((item) => (
            <View key={item} style={{ flexDirection: "row", marginBottom: 6 }} wrap={false}>
              <View style={{ width: 11, height: 11, borderWidth: 1, borderColor: C.ink, marginRight: 9, marginTop: 1.5 }} />
              <Text style={{ flex: 1, fontSize: 10.5 }}>{item}</Text>
            </View>
          ))}
          <Text style={s.h2}>Room tech check</Text>
          <Text style={s.small}>The day before your first session, and again if the room changes.</Text>
          {ROOM_TECH_CHECK.map((item) => (
            <View key={item} style={{ flexDirection: "row", marginBottom: 6 }} wrap={false}>
              <View style={{ width: 11, height: 11, borderWidth: 1, borderColor: C.ink, marginRight: 9, marginTop: 1.5 }} />
              <Text style={{ flex: 1, fontSize: 10.5 }}>{item}</Text>
            </View>
          ))}
          <Text style={s.h2}>When something goes wrong</Text>
          <Table
            f={f}
            cols={[
              { label: "If", flex: 2 },
              { label: "Do this", flex: 4 },
            ]}
            rows={TROUBLESHOOTING.map((t) => [t.problem, t.fix])}
          />
          <Text style={s.h2}>Chapters</Text>
          <Table
            f={f}
            cols={[
              { label: "Chapter", flex: 3 },
              { label: "Online steps", flex: 1 },
              { label: "Session", flex: 1 },
            ]}
            rows={sy.chapters.map((ch, i) => [
              `${i + 1}. ${ch.title}`,
              ch.contactMinutes ? `${ch.contactMinutes} min` : "",
              ch.ledMinutes ? `${ch.ledMinutes} min` : "",
            ])}
          />
          <Footer f={f} left={footer} />
        </Page>
      )}
      {chapters.map(({ ch, n }) => (
        <GuideChapter key={ch.id} f={f} ch={ch} n={n} look={look} courseTitle={sy.course.title} />
      ))}
    </Document>
  );
}

export function renderGuide(d: GuidePdfInput): Promise<Buffer> {
  return render((f) => <GuideDoc d={d} f={f} />);
}

/* ----------------------------------------------------------------------------
 * Worksheets: one printable page per chapter, black and white
 * ------------------------------------------------------------------------- */

export interface WorksheetPdfInput {
  syllabus: Syllabus;
  /** Only this chapter, when set. */
  chapterId?: string | null;
  /** The facilitator's answer key instead of the learner pages. */
  answerKey?: boolean;
}

/** Match items written "left | right" (or "left = right"); otherwise the list is split in half. */
function matchColumns(items: string[]): { left: string[]; right: string[] } {
  const pairs = items.map((it) => it.split(/\s*[|=]\s*/));
  let left: string[];
  let right: string[];
  if (items.length && pairs.every((p) => p.length === 2 && p[0] && p[1])) {
    left = pairs.map((p) => p[0]);
    right = pairs.map((p) => p[1]);
  } else {
    const half = Math.ceil(items.length / 2);
    left = items.slice(0, half);
    right = items.slice(half);
  }
  // Shift the right column so answers don't sit across from their match.
  if (right.length > 1) right = [...right.slice(1), right[0]];
  return { left, right };
}

function WorksheetPrompt({ f, p, n }: { f: FontSet; p: GuideWorksheetPrompt; n: number }) {
  const text = (
    <Text style={{ fontFamily: f.body, fontSize: 11, fontWeight: 600, lineHeight: 1.45, marginBottom: 8 }}>
      {n}. {p.text}
    </Text>
  );
  if (p.kind === "check") {
    return (
      <View style={{ marginBottom: 20 }} wrap={false}>
        {text}
        {(p.items ?? []).map((item, i) => (
          <View key={i} style={{ flexDirection: "row", marginBottom: 7, paddingLeft: 14 }}>
            <View style={{ width: 12, height: 12, borderWidth: 1, borderColor: C.ink, marginRight: 10, marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 10.5 }}>{item}</Text>
          </View>
        ))}
      </View>
    );
  }
  if (p.kind === "draw") {
    return (
      <View style={{ marginBottom: 20 }} wrap={false}>
        {text}
        <View style={{ height: 190, borderWidth: 1, borderColor: C.ink }} />
      </View>
    );
  }
  if (p.kind === "match") {
    const { left, right } = matchColumns(p.items ?? []);
    const letter = (i: number) => String.fromCharCode(65 + i);
    return (
      <View style={{ marginBottom: 20 }} wrap={false}>
        {text}
        <View style={{ flexDirection: "row", paddingLeft: 14 }}>
          <View style={{ flex: 1, paddingRight: 24 }}>
            {left.map((item, i) => (
              <View key={i} style={{ flexDirection: "row", marginBottom: 12 }}>
                <Text style={{ width: 34, fontSize: 10.5 }}>____</Text>
                <Text style={{ flex: 1, fontSize: 10.5 }}>
                  {i + 1}. {item}
                </Text>
              </View>
            ))}
          </View>
          <View style={{ flex: 1 }}>
            {right.map((item, i) => (
              <Text key={i} style={{ fontSize: 10.5, marginBottom: 12 }}>
                {letter(i)}. {item}
              </Text>
            ))}
          </View>
        </View>
      </View>
    );
  }
  const lines = Math.max(1, Math.min(20, p.lines ?? 4));
  return (
    <View style={{ marginBottom: 20 }} wrap={false}>
      {text}
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} style={{ height: 26, borderBottomWidth: 0.75, borderBottomColor: C.ink }} />
      ))}
    </View>
  );
}

function WorksheetPage({ f, ws, ch, n, courseTitle }: { f: FontSet; ws: GuideWorksheet; ch: SyllabusChapter; n: number; courseTitle: string }) {
  return (
    <Page size="LETTER" style={{ backgroundColor: C.white, fontFamily: f.body, color: C.ink, paddingTop: 44, paddingBottom: 56, paddingHorizontal: 60 }} wrap>
      <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 6 }}>
        <Text style={{ fontSize: 8.5, fontWeight: 600 }}>{courseTitle}</Text>
        <Text style={{ fontSize: 8.5 }}>
          Chapter {n}: {ch.title}
        </Text>
      </View>
      <View style={{ flexDirection: "row", marginTop: 18 }}>
        <Text style={{ fontSize: 10, width: 40 }}>Name</Text>
        <View style={{ flex: 2, borderBottomWidth: 0.75, borderBottomColor: C.ink, marginRight: 24 }} />
        <Text style={{ fontSize: 10, width: 32 }}>Date</Text>
        <View style={{ flex: 1, borderBottomWidth: 0.75, borderBottomColor: C.ink }} />
      </View>
      <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 28, lineHeight: 1.05, marginTop: 26, marginBottom: 8 }}>{ws.title}</Text>
      {ws.intro ? <Text style={{ fontSize: 10.5, lineHeight: 1.55, marginBottom: 18, maxWidth: 440 }}>{ws.intro}</Text> : <View style={{ height: 10 }} />}
      {ws.prompts.map((p, i) => (
        <WorksheetPrompt key={i} f={f} p={p} n={i + 1} />
      ))}
      <View
        fixed
        style={{ position: "absolute", bottom: 26, left: 60, right: 60, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted }}
      >
        <Text>Forever Forward Learning Network</Text>
        <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

/** The facilitator's copy: every prompt with what a good answer looks like. */
function AnswerKeyPage({ f, ws, ch, n, courseTitle }: { f: FontSet; ws: GuideWorksheet; ch: SyllabusChapter; n: number; courseTitle: string }) {
  return (
    <Page size="LETTER" style={{ backgroundColor: C.white, fontFamily: f.body, color: C.ink, paddingTop: 44, paddingBottom: 56, paddingHorizontal: 60 }} wrap>
      <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 6 }}>
        <Text style={{ fontSize: 8.5, fontWeight: 600 }}>{courseTitle}: answer key, for facilitators</Text>
        <Text style={{ fontSize: 8.5 }}>
          Chapter {n}: {ch.title}
        </Text>
      </View>
      <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 24, lineHeight: 1.05, marginTop: 22, marginBottom: 14 }}>{ws.title}</Text>
      {ws.prompts.map((p, i) => (
        <View key={i} style={{ marginBottom: 14 }} wrap={false}>
          <Text style={{ fontSize: 10.5, fontWeight: 600, lineHeight: 1.45 }}>
            {i + 1}. {p.text}
          </Text>
          <Text style={{ fontSize: 10.5, lineHeight: 1.5, marginTop: 3, paddingLeft: 14, color: C.ink }}>
            {/* The PDF fonts have no arrow glyph: "A → B" prints as "A: B". */}
            {p.answer ? p.answer.replace(/\s*→\s*/g, ": ") : "Open answer: any honest, specific response counts."}
          </Text>
        </View>
      ))}
      <View
        fixed
        style={{ position: "absolute", bottom: 26, left: 60, right: 60, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted }}
      >
        <Text>Facilitators only. Don&apos;t hand this page out.</Text>
        <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

function WorksheetsDoc({ d, f }: { d: WorksheetPdfInput; f: FontSet }) {
  const sy = d.syllabus;
  const pages = sy.chapters
    .map((ch, i) => ({ ch, n: i + 1, ws: ch.guide?.worksheet }))
    .filter(({ ch }) => !d.chapterId || ch.id === d.chapterId)
    .filter((x): x is { ch: SyllabusChapter; n: number; ws: GuideWorksheet } => !!x.ws && Array.isArray(x.ws.prompts));
  return (
    <Document title={`${sy.course.title} worksheets${d.answerKey ? " answer key" : ""}`} author="Forever Forward">
      {pages.length ? (
        pages.map(({ ch, n, ws }) =>
          d.answerKey ? (
            <AnswerKeyPage key={ch.id} f={f} ws={ws} ch={ch} n={n} courseTitle={sy.course.title} />
          ) : (
            <WorksheetPage key={ch.id} f={f} ws={ws} ch={ch} n={n} courseTitle={sy.course.title} />
          )
        )
      ) : (
        <Page size="LETTER" style={{ fontFamily: f.body, padding: 60 }}>
          <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 24 }}>{sy.course.title}</Text>
          <Text style={{ fontSize: 11, marginTop: 12 }}>
            {d.chapterId ? "This chapter has no worksheet yet." : "This course has no worksheets yet."}
          </Text>
        </Page>
      )}
    </Document>
  );
}

export function renderWorksheets(d: WorksheetPdfInput): Promise<Buffer> {
  return render((f) => <WorksheetsDoc d={d} f={f} />);
}

export interface PretestPdfInput {
  courseTitle: string;
  questions: { prompt: string; options: string[] }[];
}

/** The pre-test on paper, for rooms without screens on day one. No answers. */
function PretestDoc({ d, f }: { d: PretestPdfInput; f: FontSet }) {
  const letter = (i: number) => String.fromCharCode(65 + i);
  return (
    <Document title={`${d.courseTitle} pre-test`} author="Forever Forward">
      <Page size="LETTER" style={{ backgroundColor: C.white, fontFamily: f.body, color: C.ink, paddingTop: 44, paddingBottom: 56, paddingHorizontal: 60 }} wrap>
        <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 6 }}>
          <Text style={{ fontSize: 8.5, fontWeight: 600 }}>{d.courseTitle}</Text>
          <Text style={{ fontSize: 8.5 }}>Pre-test</Text>
        </View>
        <View style={{ flexDirection: "row", marginTop: 18 }}>
          <Text style={{ fontSize: 10, width: 40 }}>Name</Text>
          <View style={{ flex: 2, borderBottomWidth: 0.75, borderBottomColor: C.ink, marginRight: 24 }} />
          <Text style={{ fontSize: 10, width: 32 }}>Date</Text>
          <View style={{ flex: 1, borderBottomWidth: 0.75, borderBottomColor: C.ink }} />
        </View>
        <Text style={{ fontFamily: f.display, fontWeight: 800, fontSize: 26, lineHeight: 1.05, marginTop: 22, marginBottom: 6 }}>Where you&apos;re starting</Text>
        <Text style={{ fontSize: 10.5, lineHeight: 1.55, marginBottom: 16, maxWidth: 440 }}>
          This isn&apos;t graded. It shows what you already know, so you can see how far you come. Circle one letter for each question.
          If you don&apos;t know, take your best guess.
        </Text>
        {d.questions.map((q, i) => (
          <View key={i} style={{ marginBottom: 14 }} wrap={false}>
            <Text style={{ fontSize: 10.5, fontWeight: 600, lineHeight: 1.45, marginBottom: 5 }}>
              {i + 1}. {q.prompt}
            </Text>
            {q.options.map((o, oi) => (
              <View key={oi} style={{ flexDirection: "row", marginBottom: 3, paddingLeft: 14 }}>
                <Text style={{ width: 20, fontSize: 10.5, fontWeight: 600 }}>{letter(oi)}</Text>
                <Text style={{ flex: 1, fontSize: 10.5, lineHeight: 1.4 }}>{o}</Text>
              </View>
            ))}
          </View>
        ))}
        <View
          fixed
          style={{ position: "absolute", bottom: 26, left: 60, right: 60, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted }}
        >
          <Text>Forever Forward Learning Network</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export function renderPretest(d: PretestPdfInput): Promise<Buffer> {
  return render((f) => <PretestDoc d={d} f={f} />);
}
