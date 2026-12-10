// Two one-page progress PDFs. Server only: rendered in the
// /api/network/progress routes after they check who's asking.
//
// - A learner's progress record: what one person has done so far.
// - A class summary: the class's numbers together, with no names in it.
//
// Both are drawn from lib/network/progress.ts, the same rows the class page
// and the learner's "My progress" show. A learner under 18 is named by first
// name and last initial. Reflections and journals are never in either.

import fs from "fs";
import path from "path";
import React from "react";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { LAB_STATE_LABEL, type ClassRollup, type ProgressRecord, type WeekPoint } from "@/lib/network/progress";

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
    Font.register({ family: "FFProgressPoppins", fonts: bodyFiles });
    Font.register({ family: "FFProgressShoulders", fonts: displayFiles });
    return { body: "FFProgressPoppins", display: "FFProgressShoulders" };
  } catch {
    return { body: "Helvetica", display: "Helvetica" };
  }
}

const FONTS = registerFonts();
const semi = FONTS.body === "Helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontWeight: 600 as const };
const display = FONTS.display === "Helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontFamily: FONTS.display, fontWeight: 800 as const };

const C = {
  stage: "#0F1E45",
  signal: "#FFC85C",
  ink: "#0F1E45",
  muted: "#4A5677",
  faint: "#5B6785",
  line: "#D5DBEA",
  soft: "#F0F3FA",
  good: "#2F7A36",
};

const s = StyleSheet.create({
  page: { fontFamily: FONTS.body, fontSize: 8.5, color: C.ink, paddingBottom: 30 },
  band: { backgroundColor: C.stage, paddingHorizontal: 36, paddingTop: 22, paddingBottom: 16 },
  kicker: { color: C.signal, fontSize: 8, letterSpacing: 1 },
  title: { ...display, color: "#FFFFFF", fontSize: 26, marginTop: 4, letterSpacing: 0.3 },
  sub: { color: "#D9D4C7", fontSize: 8.5, marginTop: 6, lineHeight: 1.4 },
  accent: { height: 3, backgroundColor: C.signal },
  body: { paddingHorizontal: 36, paddingTop: 14 },
  row: { flexDirection: "row", gap: 8 },
  card: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8 },
  cardValue: { ...display, fontSize: 18 },
  cardLabel: { fontSize: 7, color: C.muted, marginTop: 1 },
  h2: { ...display, fontSize: 12, marginTop: 11, marginBottom: 4, letterSpacing: 0.3 },
  cols: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 1.8, borderBottomWidth: 0.5, borderBottomColor: C.line },
  lineLabel: { color: C.muted, flex: 1, paddingRight: 6 },
  lineValue: { ...semi, maxWidth: "55%", textAlign: "right" },
  th: { flexDirection: "row", backgroundColor: C.soft, paddingVertical: 2.5, paddingHorizontal: 4 },
  tr: { flexDirection: "row", paddingVertical: 2, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: C.line },
  thText: { ...semi, fontSize: 7, color: C.muted },
  cellText: { fontSize: 7.5 },
  note: { fontSize: 7, color: C.faint, marginTop: 3, lineHeight: 1.4 },
  barTrack: { height: 4, backgroundColor: C.soft, borderRadius: 2, marginTop: 2 },
  barFill: { height: 4, backgroundColor: C.good, borderRadius: 2 },
  footer: { position: "absolute", bottom: 12, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 6.5, color: C.faint },
});

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);
const pts = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${Math.round(n)} pts`);
const hours = (minutes: number) => (Math.round((minutes / 60) * 10) / 10).toLocaleString("en-US");
const hrs = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");
const ratio = (a: { score: number; total: number } | null) => (a ? `${a.score} of ${a.total}` : "–");

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
function shortDay(date: string): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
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

function Footer({ generatedAt, note }: { generatedAt: string; note: string }) {
  return (
    <View style={s.footer} fixed>
      <Text>
        Made {day(generatedAt)}. {note}
      </Text>
      <Text>Forever Forward</Text>
    </View>
  );
}

/* ----------------------------------------------------------------------------
 * One learner
 * ------------------------------------------------------------------------- */

export interface LearnerRecordPdfInput {
  orgName: string;
  courseTitle: string;
  className: string | null;
  generatedAt: string;
  hasPretest: boolean;
  hasPosttest: boolean;
  hasFinal: boolean;
  /** Where a certificate code can be checked. */
  verifyBase: string;
  record: ProgressRecord;
}

const MAX_OBJECTIVES = 10;
const MAX_MISSIONS = 6;
const MAX_JOBS = 5;

function LearnerDoc({ d }: { d: LearnerRecordPdfInput }) {
  const r = d.record;
  const attended = r.attendance.present + r.attendance.late;
  const objectives = r.objectives.slice(0, MAX_OBJECTIVES);
  const missions = r.missions.filter((m) => m.done || m.ticked > 0 || m.answer).slice(0, MAX_MISSIONS);
  const skipped = r.labs.filter((l) => l.state === "skipped");
  return (
    <Document title={`Progress record: ${r.name}`} author="Forever Forward">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>PROGRESS RECORD</Text>
          <Text style={s.title}>{r.name}</Text>
          <Text style={s.sub}>
            {[d.courseTitle, d.className, d.orgName].filter(Boolean).join("   ·   ")}
          </Text>
        </View>
        <View style={s.accent} />

        <View style={s.body}>
          <View style={s.row}>
            <Card value={`${r.percent}%`} label="Of the course done" />
            <Card value={`${r.chaptersDone} of ${r.chapters.length}`} label="Chapters finished" />
            <Card value={r.attendance.held ? `${attended} of ${r.attendance.held}` : "–"} label="Sessions attended" />
            <Card value={hours(r.attendedMinutes + r.taskMinutes)} label="Hours in all" />
            <Card value={r.tests.gain === null ? "–" : pts(r.tests.gain)} label="Pre-test to post-test" />
          </View>

          <View style={s.cols}>
            <View style={s.col}>
              <Text style={s.h2}>Chapters</Text>
              {r.chapters.map((c, i) => (
                <View key={c.id} style={{ marginBottom: 3 }} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ flex: 1, paddingRight: 6 }}>
                      {i + 1}. {c.title}
                    </Text>
                    <Text style={semi}>
                      {c.done} of {c.total}
                    </Text>
                  </View>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: `${c.total ? Math.round((c.done / c.total) * 100) : 0}%` }]} />
                  </View>
                </View>
              ))}

              <Text style={s.h2}>Time and attendance</Text>
              <Line label="Hours in class (present or late)" value={hours(r.attendedMinutes)} />
              <Line label="Hours on their own" value={hours(r.taskMinutes)} />
              {r.attendance.held > 0 && (
                <Line
                  label="Present / late / excused / absent"
                  value={`${r.attendance.present} / ${r.attendance.late} / ${r.attendance.excused} / ${r.attendance.absent}`}
                />
              )}
              <Line label="Started" value={day(r.enrolledAt)} />
              <Line label="Last active" value={r.lastActivityAt ? day(r.lastActivityAt) : "Not yet"} />
              <Line label="Finished" value={r.completedAt ? day(r.completedAt) : "Not yet"} />
            </View>

            <View style={s.col}>
              <Text style={s.h2}>Tests</Text>
              {d.hasPretest && <Line label="Before the course (pre-test)" value={pct(r.tests.pre)} />}
              {d.hasPosttest && <Line label="After the course (post-test)" value={pct(r.tests.post)} />}
              {d.hasPretest && d.hasPosttest && <Line label="Gain" value={pts(r.tests.gain)} />}
              {d.hasFinal && (
                <Line
                  label="Final exam"
                  value={
                    r.tests.final
                      ? `${pct(r.tests.final.best)}, ${r.tests.final.passed ? "passed" : "not passed yet"}, ${r.tests.final.attempts} ${
                          r.tests.final.attempts === 1 ? "try" : "tries"
                        }`
                      : "Not taken yet"
                  }
                />
              )}

              <Text style={s.h2}>Practice</Text>
              <Line label="Labs finished" value={r.labs.length ? `${r.labsFinished} of ${r.labs.length}` : "–"} />
              <Line label="Labs skipped" value={String(r.labsSkipped)} />
              <Line label="Missions done" value={r.missions.length ? `${r.missionsDone} of ${r.missions.length}` : "–"} />
              {r.handsOn && (
                <Line
                  label={r.handsOn.title}
                  value={r.handsOn.allPassed ? "Passed" : `${r.handsOn.passed} of ${r.handsOn.tasks.length} tasks passed`}
                />
              )}
              <Line
                label="Headset jobs confirmed"
                value={
                  r.headset.jobs.length
                    ? `${r.headset.jobs.length} (${r.headset.finished} finished, ${Math.round(r.headset.seconds / 60)} min)`
                    : "0"
                }
              />
              <Line
                label="Certificate"
                value={r.certificate ? `${r.certificate.code}, ${day(r.certificate.issuedAt)}` : "Not yet"}
              />
              {r.nextStepAsked && <Line label="Asked for the next step" value="Yes" />}
            </View>
          </View>

          {objectives.length > 0 && (
            <View>
              <Text style={s.h2}>What they can do: right answers by objective</Text>
              <View style={s.th}>
                <Text style={[s.thText, { flex: 1 }]}>Objective</Text>
                <Text style={[s.thText, { width: 54, textAlign: "right" }]}>Before</Text>
                <Text style={[s.thText, { width: 54, textAlign: "right" }]}>After</Text>
              </View>
              {objectives.map((o) => (
                <View key={o.key} style={s.tr} wrap={false}>
                  <Text style={[s.cellText, { flex: 1, paddingRight: 6 }]}>{o.text}</Text>
                  <Text style={[s.cellText, { width: 54, textAlign: "right" }]}>{ratio(o.pre)}</Text>
                  <Text style={[s.cellText, { width: 54, textAlign: "right" }, semi]}>{ratio(o.post)}</Text>
                </View>
              ))}
              {r.objectives.length > objectives.length && (
                <Text style={s.note}>{r.objectives.length - objectives.length} more objectives are on the class page.</Text>
              )}
            </View>
          )}

          {(skipped.length > 0 || r.labs.some((l) => l.state === "headset" || l.state === "passed")) && (
            <Text style={s.note}>
              {skipped.length > 0 ? `Skipped labs: ${skipped.map((l) => l.title).join(", ")}. ` : ""}
              {r.labs
                .filter((l) => l.state === "headset" || l.state === "passed")
                .map((l) => `${l.title}: ${LAB_STATE_LABEL[l.state].toLowerCase()}`)
                .join(". ")}
            </Text>
          )}

          {missions.length > 0 && (
            <View>
              <Text style={s.h2}>Missions and proof</Text>
              {missions.map((m) => (
                <View key={m.id} style={s.tr} wrap={false}>
                  <Text style={[s.cellText, { width: 150, paddingRight: 6 }, semi]}>{m.title}</Text>
                  <Text style={[s.cellText, { flex: 1 }]}>
                    {m.done ? "Done" : "Started"}
                    {m.of > 0 ? `, ticked ${m.ticked} of ${m.of}` : ""}
                    {m.proofPrompt ? `. ${m.proofPrompt} ${m.answer ? `"${m.answer.slice(0, 160)}"` : "No answer yet."}` : "."}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {r.handsOn && r.handsOn.tasks.some((t) => t.passed !== null) && (
            <View>
              <Text style={s.h2}>{r.handsOn.title}</Text>
              {r.handsOn.tasks.map((t) => (
                <View key={t.key} style={s.tr} wrap={false}>
                  <Text style={[s.cellText, { flex: 1, paddingRight: 6 }]}>{t.text}</Text>
                  <Text style={[s.cellText, { width: 130, textAlign: "right" }, semi]}>
                    {t.passed === null ? "Not checked yet" : t.passed ? `Passed${t.by ? `, ${t.by}` : ""}` : "Not yet"}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {r.headset.jobs.length > 0 && (
            <View>
              <Text style={s.h2}>Headset jobs</Text>
              {r.headset.jobs.slice(0, MAX_JOBS).map((j, i) => (
                <View key={i} style={s.tr} wrap={false}>
                  <Text style={[s.cellText, { flex: 1, paddingRight: 6 }]}>{j.label}</Text>
                  <Text style={[s.cellText, { width: 250, textAlign: "right" }]}>
                    {j.finished ? "Finished" : "Not finished"}, {Math.max(1, Math.round(j.seconds / 60))} min,{" "}
                    {j.mistakes.length ? j.mistakes.join("; ") : "no mistakes"}, {j.hints} {j.hints === 1 ? "hint" : "hints"}
                  </Text>
                </View>
              ))}
              {r.headset.jobs.length > MAX_JOBS && (
                <Text style={s.note}>{r.headset.jobs.length - MAX_JOBS} earlier jobs are on the class page.</Text>
              )}
            </View>
          )}

          <Text style={[s.note, { marginTop: 10 }]}>
            What this shows. Hours in class are sessions marked present or late. Hours on their own are time on steps and tests.
            Tests: the first pre-test and the latest post-test. A lab skipped and finished later counts as finished. Journals and
            reflections are private to the learner and are not part of this record.
            {r.certificate ? ` Check the certificate at ${d.verifyBase}${r.certificate.code}.` : ""}
          </Text>
        </View>

        <Footer generatedAt={d.generatedAt} note={r.minor ? "Learners under 18 are named by first name and last initial." : "Dates are UTC."} />
      </Page>
    </Document>
  );
}

export function renderLearnerRecord(d: LearnerRecordPdfInput): Promise<Buffer> {
  return renderToBuffer(<LearnerDoc d={d} />);
}

/* ----------------------------------------------------------------------------
 * One class, no names
 * ------------------------------------------------------------------------- */

export interface ClassSummaryPdfInput {
  orgName: string;
  courseTitle: string;
  className: string;
  generatedAt: string;
  rollup: ClassRollup;
}

/** Two small bars a week: sessions held and learners active. */
export function WeekBars({ weeks }: { weeks: WeekPoint[] }) {
  const top = Math.max(1, ...weeks.map((w) => w.learnersActive));
  const H = 46;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, height: H + 10, marginTop: 4 }}>
        {weeks.map((w) => (
          <View key={w.week} style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 6.5, color: C.muted }}>{w.learnersActive}</Text>
            <View
              style={{
                width: "70%",
                height: Math.max(1, Math.round((w.learnersActive / top) * H)),
                backgroundColor: w.sessionsHeld > 0 ? C.stage : "#9AA6C4",
                borderTopLeftRadius: 2,
                borderTopRightRadius: 2,
              }}
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 4, borderTopWidth: 0.5, borderTopColor: C.line, paddingTop: 2 }}>
        {weeks.map((w) => (
          <Text key={w.week} style={{ flex: 1, fontSize: 5.5, color: C.faint, textAlign: "center" }}>
            {shortDay(w.week)}
          </Text>
        ))}
      </View>
      <Text style={s.note}>
        Learners active each week (any step, test, headset job or session attended). Dark bars are weeks with a class session;
        lighter bars are weeks without one.
      </Text>
    </View>
  );
}

function ClassDoc({ d }: { d: ClassSummaryPdfInput }) {
  const r = d.rollup;
  return (
    <Document title={`Class summary: ${d.className}`} author="Forever Forward">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>CLASS SUMMARY</Text>
          <Text style={s.title}>{d.className}</Text>
          <Text style={s.sub}>{[d.courseTitle, d.orgName].join("   ·   ")}</Text>
        </View>
        <View style={s.accent} />
        <View style={s.body}>
          <View style={s.row}>
            <Card value={String(r.learners)} label="Learners" />
            <Card value={pct(r.completionRate)} label="Finished the course" />
            <Card value={pts(r.avgGain)} label="Average gain, pre to post" />
            <Card value={pct(r.attendanceRate)} label="Attendance" />
            <Card value={pct(r.labsFinishedRate)} label="Labs finished" />
          </View>

          <View style={s.cols}>
            <View style={s.col}>
              <Text style={s.h2}>Progress</Text>
              <Line label="Finished the course" value={`${r.completed} of ${r.learners}`} />
              <Line label="Average of the course done" value={pct(r.avgPercent)} />
              <Line label="Certificates" value={String(r.certificates)} />
              <Line label="No activity in 14 days (not finished)" value={String(r.inactive14)} />
              <Line label="Asked for the next step" value={String(r.nextStepAsked)} />

              <Text style={s.h2}>Tests</Text>
              <Line label="Took both tests" value={`${r.paired} of ${r.learners}`} />
              <Line label="Average before (pre-test)" value={pct(r.avgPre)} />
              <Line label="Average after (post-test)" value={pct(r.avgPost)} />
              <Line label="Average gain" value={pts(r.avgGain)} />
              <Line label="Scored higher after" value={r.paired ? `${r.gained} of ${r.paired}` : "–"} />
            </View>
            <View style={s.col}>
              <Text style={s.h2}>Time and attendance</Text>
              <Line label="Sessions held" value={String(r.sessionsHeld)} />
              <Line
                label="Present or late, of marks taken"
                value={r.attendanceMarks ? `${r.attendancePresent} of ${r.attendanceMarks}` : "–"}
              />
              <Line label="Hours in class, everyone" value={hrs(r.attendedHours)} />
              <Line label="Hours on their own, everyone" value={hrs(r.taskHours)} />

              <Text style={s.h2}>Practice and proof</Text>
              <Line label="Labs finished" value={r.labsTotal ? `${r.labsFinished} of ${r.labsTotal}` : "–"} />
              <Line label="Labs skipped" value={String(r.labsSkipped)} />
              <Line label="Missions done" value={r.missionsTotal ? `${r.missionsDone} of ${r.missionsTotal}` : "–"} />
              <Line
                label="Hands-on check passed"
                value={r.handsOnPassed === null ? "–" : `${r.handsOnPassed} of ${r.learners}`}
              />
              <Line
                label="Headset jobs confirmed"
                value={`${r.headsetJobs} (${r.headsetLearners} ${r.headsetLearners === 1 ? "learner" : "learners"})`}
              />
            </View>
          </View>

          {r.weeks.length > 0 && (
            <View>
              <Text style={s.h2}>Week by week</Text>
              <WeekBars weeks={r.weeks} />
            </View>
          )}

          <Text style={[s.note, { marginTop: 10 }]}>
            What the numbers mean. Finished: every step done. Gain: post-test minus pre-test, in percentage points, for learners
            who took both (the first pre-test and the latest post-test). Attendance: marks of present or late, out of every mark
            taken at sessions that were held. Labs: across everyone&apos;s labs; a lab skipped and finished later counts as
            finished. Hands-on check: learners who passed every task. Headset jobs: jobs an instructor confirmed. This page has
            no names and no answers from learners.
          </Text>
        </View>
        <Footer generatedAt={d.generatedAt} note="Weeks start on Monday in the class's time zone." />
      </Page>
    </Document>
  );
}

export function renderClassSummary(d: ClassSummaryPdfInput): Promise<Buffer> {
  return renderToBuffer(<ClassDoc d={d} />);
}
