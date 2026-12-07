// Printables a partner organization uses to bring people in: a one-page flyer
// with its sign-up link, and a letter for parents and guardians about Tech
// Ready Youth and how consent works. Server-only; the route checks access.

import { SELF_SIGNUP_OPEN } from "@/lib/signup";
import path from "path";
import React from "react";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

let fontsReady: boolean | null = null;
/** Brand faces from the installed font packages; falls back to Helvetica. */
function fonts(): { body: string; bold: string; display: string } {
  if (fontsReady === null) {
    try {
      const dir = (pkg: string) => path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files");
      Font.register({
        family: "Poppins",
        fonts: [
          { src: path.join(dir("poppins"), "poppins-latin-400-normal.woff"), fontWeight: 400 },
          { src: path.join(dir("poppins"), "poppins-latin-600-normal.woff"), fontWeight: 600 },
          { src: path.join(dir("poppins"), "poppins-latin-700-normal.woff"), fontWeight: 700 },
        ],
      });
      Font.register({
        family: "Big Shoulders",
        fonts: [{ src: path.join(dir("big-shoulders"), "big-shoulders-latin-800-normal.woff"), fontWeight: 800 }],
      });
      Font.registerHyphenationCallback((word) => [word]);
      fontsReady = true;
    } catch {
      fontsReady = false;
    }
  }
  return fontsReady
    ? { body: "Poppins", bold: "Poppins", display: "Big Shoulders" }
    : { body: "Helvetica", bold: "Helvetica-Bold", display: "Helvetica-Bold" };
}

const C = { ink: "#0F1E45", muted: "#4A5677", line: "#D5DBEA", gold: "#F2A93B", night: "#0F1E45", orbit: "#070D1C", signal: "#41E0FF" };

export interface PartnerKitInput {
  orgName: string;
  joinUrl: string;
  contactEmail: string | null;
  courses: { title: string; tagline: string; forTeens: boolean; hours: number | null }[];
  servesMinors: boolean;
}

function Flyer(d: PartnerKitInput) {
  const f = fonts();
  const s = StyleSheet.create({
    page: { fontFamily: f.body, color: C.ink, backgroundColor: "#FFFFFF" },
    band: { backgroundColor: C.night, paddingVertical: 44, paddingHorizontal: 48 },
    kicker: { color: C.gold, fontSize: 11, fontFamily: f.bold, fontWeight: 600 },
    title: { color: "#FFFFFF", fontFamily: f.display, fontWeight: 800, fontSize: 46, lineHeight: 1.02, marginTop: 10 },
    lead: { color: "#D9D5CB", fontSize: 13, lineHeight: 1.5, marginTop: 14 },
    body: { paddingHorizontal: 48, paddingVertical: 34 },
    course: { borderLeftWidth: 4, borderLeftColor: C.gold, paddingLeft: 14, marginBottom: 18 },
    courseTitle: { fontFamily: f.bold, fontWeight: 700, fontSize: 17 },
    courseLine: { fontSize: 11.5, color: C.muted, marginTop: 3, lineHeight: 1.45 },
    list: { marginTop: 6 },
    item: { fontSize: 12, lineHeight: 1.55, marginBottom: 4 },
    cta: { marginTop: 22, padding: 18, borderWidth: 1, borderColor: C.line, borderRadius: 8 },
    ctaLabel: { fontSize: 10, color: C.muted },
    url: { fontFamily: f.bold, fontWeight: 700, fontSize: 16, marginTop: 4 },
    foot: { position: "absolute", bottom: 28, left: 48, right: 48, fontSize: 9, color: C.muted },
  });
  return (
    <Document title={`${d.orgName}: free technology courses`} author={d.orgName}>
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>{d.orgName.toUpperCase()}</Text>
          <Text style={s.title}>Learn the tech that runs your life. Free.</Text>
          <Text style={s.lead}>
            Hands-on courses on computers, home internet, staying safe online and AI, with 3D labs you can take apart and a
            group that learns together.
          </Text>
        </View>
        <View style={s.body}>
          {d.courses.map((c) => (
            <View key={c.title} style={s.course}>
              <Text style={s.courseTitle}>{c.title}</Text>
              <Text style={s.courseLine}>
                {c.tagline}
                {c.forTeens ? " For ages 13 to 18." : ""}
                {c.hours ? ` About ${c.hours} hours, taught as a class.` : ""}
              </Text>
            </View>
          ))}
          <View style={s.list}>
            <Text style={s.item}>• Free for every member. No experience needed.</Text>
            <Text style={s.item}>• Works on a phone, a laptop or a library computer.</Text>
            <Text style={s.item}>• Finish with a certificate anyone can check online.</Text>
          </View>
          <View style={s.cta}>
            <Text style={s.ctaLabel}>{SELF_SIGNUP_OPEN ? "Sign up at" : "Get on the list for the next class at"}</Text>
            <Text style={s.url}>{d.joinUrl.replace(/^https?:\/\//, "")}</Text>
            {d.contactEmail && <Text style={[s.ctaLabel, { marginTop: 6 }]}>Questions? {d.contactEmail}</Text>}
          </View>
        </View>
        <Text style={s.foot}>Courses by Forever Forward, offered by {d.orgName}.</Text>
      </Page>
    </Document>
  );
}

function ParentLetter(d: PartnerKitInput) {
  const f = fonts();
  const s = StyleSheet.create({
    page: { fontFamily: f.body, color: C.ink, paddingVertical: 44, paddingHorizontal: 60, fontSize: 11, lineHeight: 1.5 },
    head: { fontFamily: f.display, fontWeight: 800, fontSize: 26, lineHeight: 1.15, marginBottom: 6 },
    sub: { color: C.muted, fontSize: 11, lineHeight: 1.4, marginBottom: 16 },
    h: { fontFamily: f.bold, fontWeight: 700, fontSize: 12.5, marginTop: 12, marginBottom: 3 },
    p: { marginBottom: 6 },
    item: { marginBottom: 3 },
    sign: { marginTop: 16 },
    consent: { marginTop: 18, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.muted, borderTopStyle: "dashed", fontSize: 9.5, color: C.muted },
    consentRow: { flexDirection: "row", marginTop: 12 },
    blank: { flex: 1, borderBottomWidth: 0.75, borderBottomColor: C.muted, marginLeft: 6, marginRight: 14 },
  });
  const youth = d.courses.find((c) => c.forTeens);
  return (
    <Document title={`${d.orgName}: letter to parents and guardians`} author={d.orgName}>
      <Page size="LETTER" style={s.page}>
        <Text style={s.head}>Dear parent or guardian,</Text>
        <Text style={s.sub}>About {youth?.title ?? "our technology course"} at {d.orgName}</Text>
        <Text style={s.p}>
          {d.orgName} is offering {youth?.title ?? "a free technology course"} for young people aged 13 to 18. It&apos;s free,
          and it&apos;s made by Forever Forward, a Los Angeles nonprofit.
        </Text>
        <Text style={s.h}>What your teen will do</Text>
        <Text style={s.item}>• Take apart a computer, map a home network and follow a signal into space, in hands-on 3D labs.</Text>
        <Text style={s.item}>• Learn to spot scams and fake messages, and lock down their accounts.</Text>
        <Text style={s.item}>• See how AI and chatbots work, and when not to trust them.</Text>
        <Text style={s.item}>• Build things: wire a robot, plan a 3D print, write their first program.</Text>
        {youth?.hours ? <Text style={s.p}>It runs about {youth.hours} hours, taught as a class by a trained instructor.</Text> : null}
        <Text style={s.h}>How we keep it safe</Text>
        <Text style={s.item}>• Your teen can&apos;t get in until you say yes. When they first sign in, you get an email with a link to agree or decline.</Text>
        <Text style={s.item}>• Other members only ever see their first name and last initial.</Text>
        <Text style={s.item}>• Their journal answers are private: class leaders and other members can&apos;t see them.</Text>
        <Text style={s.item}>• Our member wall is moderated, and anything can be reported.</Text>
        <Text style={s.item}>• We don&apos;t ask teens for demographics, and nothing needs money or a social media account.</Text>
        <Text style={s.h}>How to sign up</Text>
        <Text style={s.p}>
          Your teen&apos;s class leader adds them to the class with their email, or you can put their name on the list at{" "}
          {d.joinUrl.replace(/^https?:\/\//, "")}. When your teen first signs in, they give your name and email, and we
          email you to choose yes or no. You can also tell us yes on paper and we&apos;ll record it.
        </Text>
        <Text style={s.sign}>Thank you,</Text>
        <Text>{d.orgName}</Text>
        {d.contactEmail && <Text style={{ color: C.muted }}>{d.contactEmail}</Text>}
        <View style={s.consent} wrap={false}>
          <Text>
            Saying yes on paper? Fill this in and give it to {d.orgName}. I agree that my teen may join the member site and
            take its courses.
          </Text>
          <View style={s.consentRow}>
            <Text>Teen&apos;s name</Text>
            <View style={s.blank} />
            <Text>Your name</Text>
            <View style={s.blank} />
          </View>
          <View style={s.consentRow}>
            <Text>Signature</Text>
            <View style={s.blank} />
            <Text>Date</Text>
            <View style={[s.blank, { flex: 0.5, marginRight: 0 }]} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPartnerFlyer(d: PartnerKitInput): Promise<Buffer> {
  return renderToBuffer(<Flyer {...d} />);
}

export async function renderParentLetter(d: PartnerKitInput): Promise<Buffer> {
  return renderToBuffer(<ParentLetter {...d} />);
}
