// The one-page outcomes summary PDF (grant reports). Server only: rendered in
// app/api/network/outcomes/route.ts after it checks who's asking. Its numbers
// are an OutcomesReport from computeOutcomes() (lib/network/outcomes-core.ts),
// the same object the outcomes pages show, so the PDF never disagrees with
// the page or the CSV. Demographic counts arrive already suppressed (groups
// under 5 are null) and print as "fewer than 5".

import fs from "fs";
import path from "path";
import React from "react";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { FEWER_THAN_5, OUTCOME_DEFINITIONS, type OutcomesReport } from "@/lib/network/outcomes-core";

/* ----------------------------------------------------------------------------
 * Fonts: the brand faces from node_modules, Helvetica if they're missing
 * ------------------------------------------------------------------------- */

const FONT_DIR = path.join(process.cwd(), "node_modules", "@fontsource");
const poppins = (w: number) => path.join(FONT_DIR, "poppins", "files", `poppins-latin-${w}-normal.woff`);
const shoulders = (w: number) => path.join(FONT_DIR, "big-shoulders", "files", `big-shoulders-latin-${w}-normal.woff`);

function registerFonts(): { body: string; display: string } {
  try {
    const bodyFiles = [400, 600, 700].map((w) => ({ src: poppins(w), fontWeight: w }));
    const displayFiles = [400, 700, 800].map((w) => ({ src: shoulders(w), fontWeight: w }));
    if (![...bodyFiles, ...displayFiles].every((f) => fs.existsSync(f.src))) throw new Error("missing");
    Font.register({ family: "FFPoppins", fonts: bodyFiles });
    Font.register({ family: "FFShoulders", fonts: displayFiles });
    return { body: "FFPoppins", display: "FFShoulders" };
  } catch {
    return { body: "Helvetica", display: "Helvetica" };
  }
}

const FONTS = registerFonts();
const bold = FONTS.body === "Helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontWeight: 700 as const };
const semi = FONTS.body === "Helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontWeight: 600 as const };
const display = FONTS.display === "Helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontFamily: FONTS.display, fontWeight: 800 as const };

/* ----------------------------------------------------------------------------
 * Look: stage-colored band, one signal accent line, white reading page
 * ------------------------------------------------------------------------- */

const C = {
  stage: "#0F1E45",
  signal: "#FFC85C",
  ink: "#0F1E45",
  muted: "#4A5677",
  faint: "#5B6785",
  line: "#D5DBEA",
  soft: "#F0F3FA",
};

const s = StyleSheet.create({
  page: { fontFamily: FONTS.body, fontSize: 8.5, color: C.ink, paddingBottom: 28 },
  band: { backgroundColor: C.stage, paddingHorizontal: 36, paddingTop: 22, paddingBottom: 16 },
  kicker: { color: C.signal, fontSize: 8, letterSpacing: 1 },
  title: { ...display, color: "#FFFFFF", fontSize: 26, marginTop: 4, letterSpacing: 0.3 },
  filters: { color: "#D9D4C7", fontSize: 8, marginTop: 6, lineHeight: 1.4 },
  accent: { height: 3, backgroundColor: C.signal },
  body: { paddingHorizontal: 36, paddingTop: 14 },
  row: { flexDirection: "row", gap: 8 },
  card: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8 },
  cardValue: { ...display, fontSize: 18 },
  cardLabel: { fontSize: 7, color: C.muted, marginTop: 1 },
  h2: { ...display, fontSize: 12, marginTop: 10, marginBottom: 4, letterSpacing: 0.3 },
  cols: { flexDirection: "row", gap: 14 },
  col: { flex: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 1.6, borderBottomWidth: 0.5, borderBottomColor: C.line },
  lineLabel: { color: C.muted, flex: 1, paddingRight: 6 },
  lineValue: { ...semi },
  th: { flexDirection: "row", backgroundColor: C.soft, paddingVertical: 2.5, paddingHorizontal: 4 },
  tr: { flexDirection: "row", paddingVertical: 2, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: C.line },
  thText: { ...semi, fontSize: 7, color: C.muted },
  cellText: { fontSize: 7.5 },
  note: { fontSize: 7, color: C.faint, marginTop: 3 },
  defs: { marginTop: 10, borderTopWidth: 0.5, borderTopColor: C.line, paddingTop: 5 },
  def: { fontSize: 6, color: C.muted, lineHeight: 1.35 },
  defTerm: { ...semi, color: C.ink },
  footer: { position: "absolute", bottom: 12, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 6.5, color: C.faint },
});

/* ----------------------------------------------------------------------------
 * Formatting
 * ------------------------------------------------------------------------- */

const count = (n: number) => n.toLocaleString("en-US");
const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);
const pts = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${Math.round(n)} pts`);
const hours = (n: number) => (n >= 100 ? count(Math.round(n)) : (Math.round(n * 10) / 10).toLocaleString("en-US"));
const group = (n: number | null) => (n === null ? FEWER_THAN_5 : count(n));

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function Card({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.card}>
      <Text style={s.cardValue}>{value}</Text>
      <Text style={s.cardLabel}>{label}</Text>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.line}>
      <Text style={s.lineLabel}>{label}</Text>
      <Text style={s.lineValue}>{value}</Text>
    </View>
  );
}

/* ----------------------------------------------------------------------------
 * The page
 * ------------------------------------------------------------------------- */

export interface OutcomesSummaryInput {
  /** Whose report: an organization's name, or the network's. */
  heading: string;
  /** From describeFilters(): "Organization: …", "Course: …", "Dates: …". */
  filterLines: string[];
  report: OutcomesReport;
}

const MAX_OBJECTIVES = 12;

function OutcomesDoc({ heading, filterLines, report: r }: OutcomesSummaryInput) {
  const objectives = r.objectives.filter((o) => o.paired > 0 || o.finalTakers > 0);
  const shown = objectives.slice(0, MAX_OBJECTIVES);
  const multiCourse = new Set(shown.map((o) => o.courseId)).size > 1;
  const covered = r.demographics?.questions.find((q) => q.key === "covered");
  const weeks = r.trend?.weeks ?? [];
  const weekTop = Math.max(1, ...weeks.map((w) => w.learnersActive));

  return (
    <Document title={`Outcomes summary: ${heading}`} author="Forever Forward">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>FOREVER FORWARD LEARNING NETWORK</Text>
          <Text style={s.title}>Outcomes summary: {heading}</Text>
          <Text style={s.filters}>{filterLines.join("   ·   ")}</Text>
        </View>
        <View style={s.accent} />

        <View style={s.body}>
          <View style={s.row}>
            <Card value={count(r.learners.inReport)} label="Learners in this report" />
            <Card value={count(r.learners.enrolled)} label="Enrolled" />
            <Card value={count(r.learners.completed)} label="Completed" />
            <Card value={pct(r.learners.completionRate)} label="Completion rate" />
            <Card value={count(r.learners.certificates)} label="Certificates" />
          </View>
          <View style={[s.row, { marginTop: 6 }]}>
            <Card value={count(r.tests.paired)} label="Took both tests" />
            <Card value={pct(r.tests.avgPre)} label="Avg. pre-test" />
            <Card value={pct(r.tests.avgPost)} label="Avg. post-test" />
            <Card value={pts(r.tests.avgGain)} label="Avg. gain" />
            <Card value={pct(r.tests.gainedShare)} label="Gained" />
          </View>

          <View style={s.cols}>
            <View style={s.col}>
              <Text style={s.h2}>Hours</Text>
              <Line label="Attended hours (classes)" value={hours(r.hours.attendedHours)} />
              <Line label="Sessions held" value={count(r.hours.sessionsHeld)} />
              {r.trend ? (
                <Line
                  label="Attendance rate"
                  value={r.trend.attendanceMarks ? `${pct(r.trend.attendanceRate)} of ${count(r.trend.attendanceMarks)} marks` : "–"}
                />
              ) : null}
              <Line label="Learners who attended" value={count(r.hours.learnersAttended)} />
              <Line label="Time on task (self-paced hours)" value={hours(r.hours.taskHours)} />

              <Text style={s.h2}>Final exam</Text>
              <Line label="Took it" value={count(r.finalExam.takers)} />
              <Line label="Passed" value={pct(r.finalExam.passRate)} />
              <Line
                label="Average tries"
                value={r.finalExam.avgAttempts === null ? "–" : (Math.round(r.finalExam.avgAttempts * 10) / 10).toString()}
              />

              {r.practice ? (
                <View>
                  <Text style={s.h2}>Practice and proof</Text>
                  <Line
                    label="Labs finished"
                    value={r.practice.labsTotal ? `${count(r.practice.labsFinished)} of ${count(r.practice.labsTotal)}` : "–"}
                  />
                  <Line label="Labs skipped" value={count(r.practice.labsSkipped)} />
                  <Line label="Headset jobs confirmed" value={count(r.practice.headsetJobs)} />
                  <Line
                    label="Hands-on check passed"
                    value={r.practice.handsOnOffered ? `${count(r.practice.handsOnPassed)} of ${count(r.practice.handsOnOffered)}` : "–"}
                  />
                  <Line label="Asked for the next step" value={count(r.practice.nextStepAsked)} />
                </View>
              ) : null}
            </View>
            <View style={s.col}>
              <Text style={s.h2}>Follow-ups</Text>
              {r.followups.map((f) => (
                <View key={f.checkpoint}>
                  <Line label={`${f.checkpoint} days: recorded of due`} value={`${count(f.recorded)} of ${count(f.due)}`} />
                  <Line
                    label={`${f.checkpoint} days: training / credential / IT job / school`}
                    value={`${count(f.inTraining)} / ${count(f.credential)} / ${count(f.employedIt)} / ${count(f.inSchool)}`}
                  />
                </View>
              ))}

              <Text style={s.h2}>Survey</Text>
              <Line label="Responses" value={count(r.survey.responses)} />
              {r.survey.items.slice(0, 4).map((i) => (
                <Line key={i.key} label={i.label} value={i.average === null ? "–" : `${i.average.toFixed(1)} of 5`} />
              ))}
            </View>
            <View style={s.col}>
              <Text style={s.h2}>Who was served</Text>
              <Line label="People" value={count(r.learners.people)} />
              {r.ageBands.map((b) => (
                <Line key={b.answer} label={`Age ${b.label}`} value={group(b.count)} />
              ))}
              {r.demographics && (
                <>
                  <Line label="Adults who chose to answer" value={group(r.demographics.respondents)} />
                  {covered?.items.slice(0, 6).map((i) => (
                    <Line key={i.answer} label={i.label} value={group(i.count)} />
                  ))}
                </>
              )}
            </View>
          </View>

          <Text style={s.h2}>Skill gain by objective</Text>
          {shown.length === 0 ? (
            <Text style={s.note}>No tests tagged to objectives yet.</Text>
          ) : (
            <View>
              <View style={s.th}>
                <Text style={[s.thText, { flex: 1 }]}>Objective</Text>
                <Text style={[s.thText, { width: 40, textAlign: "right" }]}>Paired</Text>
                <Text style={[s.thText, { width: 40, textAlign: "right" }]}>Pre</Text>
                <Text style={[s.thText, { width: 40, textAlign: "right" }]}>Post</Text>
                <Text style={[s.thText, { width: 46, textAlign: "right" }]}>Gain</Text>
                <Text style={[s.thText, { width: 40, textAlign: "right" }]}>Final</Text>
              </View>
              {shown.map((o) => (
                <View key={`${o.courseId}:${o.key}`} style={s.tr} wrap={false}>
                  <Text style={[s.cellText, { flex: 1, paddingRight: 6 }]}>
                    {multiCourse ? `${o.courseTitle}: ` : ""}
                    {o.text ?? o.key}
                  </Text>
                  <Text style={[s.cellText, { width: 40, textAlign: "right" }]}>{count(o.paired)}</Text>
                  <Text style={[s.cellText, { width: 40, textAlign: "right" }]}>{pct(o.pre)}</Text>
                  <Text style={[s.cellText, { width: 40, textAlign: "right" }]}>{pct(o.post)}</Text>
                  <Text style={[s.cellText, { width: 46, textAlign: "right" }, bold]}>{pts(o.gain)}</Text>
                  <Text style={[s.cellText, { width: 40, textAlign: "right" }]}>{pct(o.final)}</Text>
                </View>
              ))}
              {objectives.length > shown.length && (
                <Text style={s.note}>
                  {objectives.length - shown.length} more objectives are on the outcomes page and in the CSV.
                </Text>
              )}
            </View>
          )}
          {weeks.length > 1 ? (
            <View wrap={false}>
              <Text style={s.h2}>Week by week: learners active</Text>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, height: 40 }}>
                {weeks.map((w) => (
                  <View key={w.week} style={{ flex: 1, alignItems: "center" }}>
                    <Text style={{ fontSize: 6, color: C.muted }}>{w.learnersActive}</Text>
                    <View
                      style={{
                        width: "70%",
                        height: Math.max(1, Math.round((w.learnersActive / weekTop) * 28)),
                        backgroundColor: w.sessionsHeld > 0 ? C.stage : "#9AA6C4",
                      }}
                    />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 3, borderTopWidth: 0.5, borderTopColor: C.line, paddingTop: 1.5 }}>
                {weeks.map((w) => (
                  <Text key={w.week} style={{ flex: 1, fontSize: 5.5, color: C.faint, textAlign: "center" }}>
                    {w.week.slice(5).replace("-", "/")}
                  </Text>
                ))}
              </View>
              <Text style={s.note}>Weeks start on Monday (UTC). Dark bars: a class session was held that week.</Text>
            </View>
          ) : null}
          {(r.undated.completions > 0 || r.undated.steps > 0) && (
            <Text style={s.note}>
              Before dates were kept: {count(r.undated.completions)} finishes and {count(r.undated.steps)} steps, not in
              time-based numbers.
            </Text>
          )}

          <View style={s.defs}>
            <Text style={[s.def, { marginBottom: 2 }]}>
              <Text style={s.defTerm}>What the numbers mean. </Text>
              {OUTCOME_DEFINITIONS.map((d) => `${d.term}: ${d.body}`).join(" ")}
            </Text>
          </View>
        </View>

        <View style={s.footer} fixed>
          <Text>Made {day(r.generatedAt)}. Dates are UTC. Groups under 5 are never shown as a number.</Text>
          <Text>Forever Forward</Text>
        </View>
      </Page>
    </Document>
  );
}

export function renderOutcomesSummary(input: OutcomesSummaryInput): Promise<Buffer> {
  return renderToBuffer(<OutcomesDoc {...input} />);
}
