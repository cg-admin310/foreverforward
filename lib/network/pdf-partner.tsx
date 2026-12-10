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

export type PartnerKitLang = "en" | "es";

type KitCourse = PartnerKitInput["courses"][number];
const bare = (url: string) => url.replace(/^https?:\/\//, "");

interface KitCopy {
  flyer: {
    docTitle: (org: string) => string;
    title: string;
    lead: string;
    courseLine: (c: KitCourse) => string;
    points: string[];
    signUpAt: string;
    listAt: string;
    questions: (email: string) => string;
    foot: (org: string) => string;
  };
  letter: {
    docTitle: (org: string) => string;
    greeting: string;
    courseFallback: string;
    sub: (course: string, org: string) => string;
    offerFallback: string;
    intro: (org: string, course: string) => string;
    doHead: string;
    doItems: string[];
    hours: (h: number) => string;
    safeHead: string;
    safeItems: string[];
    signUpHead: string;
    signUp: (url: string) => string;
    thanks: string;
    consent: (org: string) => string;
    teenName: string;
    yourName: string;
    signature: string;
    date: string;
  };
}

/**
 * Every word on the flyer and the parent letter, by language. The facts must
 * match across languages: safety bullets, sign-up steps and consent slip.
 * Product names stay in English; course titles and taglines come from the
 * database in English, so Spanish shows a short line under each title instead.
 */
const COPY: Record<PartnerKitLang, KitCopy> = {
  en: {
    flyer: {
      docTitle: (org: string) => `${org}: free technology courses`,
      title: "Learn the tech that runs your life. Free.",
      lead:
        "Hands-on courses on computers, home internet, staying safe online and AI, with 3D labs you can take apart and a group that learns together.",
      courseLine: (c: KitCourse) =>
        `${c.tagline}${c.forTeens ? " For ages 13 to 18." : ""}${c.hours ? ` About ${c.hours} hours, taught as a class.` : ""}`,
      points: [
        "Free for every member. No experience needed.",
        "Works on a phone, a laptop or a library computer.",
        "Finish with a certificate anyone can check online.",
      ],
      signUpAt: "Sign up at",
      listAt: "Get on the list for the next class at",
      questions: (email: string) => `Questions? ${email}`,
      foot: (org: string) => `Courses by Forever Forward, offered by ${org}.`,
    },
    letter: {
      docTitle: (org: string) => `${org}: letter to parents and guardians`,
      greeting: "Dear parent or guardian,",
      courseFallback: "our technology course",
      sub: (course: string, org: string) => `About ${course} at ${org}`,
      offerFallback: "a free technology course",
      intro: (org: string, course: string) =>
        `${org} is offering ${course} for young people aged 13 to 18. It's free, and it's made by Forever Forward, a Los Angeles nonprofit.`,
      doHead: "What your teen will do",
      doItems: [
        "Take apart a computer, map a home network and follow a signal into space, in hands-on 3D labs.",
        "Learn to spot scams and fake messages, and lock down their accounts.",
        "See how AI and chatbots work, and when not to trust them.",
        "Build things: wire a robot, plan a 3D print, write their first program.",
      ],
      hours: (h: number) => `It runs about ${h} hours, taught as a class by a trained instructor.`,
      safeHead: "How we keep it safe",
      safeItems: [
        "Your teen can't get in until you say yes. When they first sign in, you get an email with a link to agree or decline.",
        "Other members only ever see their first name and last initial.",
        "Their journal answers are private: class leaders and other members can't see them.",
        "Our member wall is moderated, and anything can be reported.",
        "We don't ask teens for demographics, and nothing needs money or a social media account.",
      ],
      signUpHead: "How to sign up",
      signUp: (url: string) =>
        `Your teen's class leader adds them to the class with their email, or you can put their name on the list at ${url}. When your teen first signs in, they give your name and email, and we email you to choose yes or no. You can also tell us yes on paper and we'll record it.`,
      thanks: "Thank you,",
      consent: (org: string) =>
        `Saying yes on paper? Fill this in and give it to ${org}. I agree that my teen may join the member site and take its courses.`,
      teenName: "Teen's name",
      yourName: "Your name",
      signature: "Signature",
      date: "Date",
    },
  },
  es: {
    flyer: {
      docTitle: (org: string) => `${org}: cursos gratis de tecnología`,
      title: "Aprenda la tecnología que mueve su vida. Gratis.",
      lead:
        "Cursos prácticos sobre computadoras, internet en casa, cómo protegerse en línea e inteligencia artificial, con laboratorios en 3D donde puede desarmar las cosas y un grupo que aprende junto.",
      courseLine: (c: KitCourse) =>
        `${c.forTeens ? "Para jóvenes de 13 a 18 años." : "Curso para adultos."}${c.hours ? ` Unas ${c.hours} horas, en clase con un instructor.` : ""}`,
      points: [
        "Gratis para todos los miembros. No necesita experiencia.",
        "Funciona en un celular, una laptop o una computadora de la biblioteca.",
        "Al terminar, recibe un certificado que cualquiera puede verificar en línea.",
      ],
      signUpAt: "Inscríbase en",
      listAt: "Anótese en la lista para la próxima clase en",
      questions: (email: string) => `¿Preguntas? ${email}`,
      foot: (org: string) => `Cursos de Forever Forward, ofrecidos por ${org}.`,
    },
    letter: {
      docTitle: (org: string) => `${org}: carta para padres y tutores`,
      greeting: "Estimado padre, madre o tutor:",
      courseFallback: "nuestro curso de tecnología",
      sub: (course: string, org: string) => `Sobre ${course} en ${org}`,
      offerFallback: "un curso gratis de tecnología",
      intro: (org: string, course: string) =>
        `${org} ofrece ${course} para jóvenes de 13 a 18 años. Es gratis, y lo hizo Forever Forward, una organización sin fines de lucro de Los Ángeles.`,
      doHead: "Lo que hará su hijo o hija",
      doItems: [
        "Desarmar una computadora, hacer un mapa de la red de una casa y seguir una señal hasta el espacio, en laboratorios prácticos en 3D.",
        "Aprender a reconocer estafas y mensajes falsos, y a proteger sus cuentas.",
        "Ver cómo funcionan la inteligencia artificial (IA) y los chatbots, y cuándo no confiar en ellos.",
        "Crear cosas: conectar un robot, planear una impresión en 3D y escribir su primer programa.",
      ],
      hours: (h: number) => `Dura unas ${h} horas y se enseña en clase, con un instructor capacitado.`,
      safeHead: "Cómo cuidamos su seguridad",
      safeItems: [
        "Su hijo o hija no puede entrar hasta que usted diga que sí. La primera vez que inicie sesión, usted recibirá un correo electrónico con un enlace para aceptar o rechazar.",
        "Los demás miembros solo ven su primer nombre y la inicial de su apellido.",
        "Las respuestas de su diario son privadas: ni los líderes de la clase ni los demás miembros pueden verlas.",
        "Nuestro muro de miembros es moderado, y cualquier cosa se puede reportar.",
        "No les pedimos datos demográficos a los jóvenes, y nada requiere dinero ni una cuenta de redes sociales.",
      ],
      signUpHead: "Cómo inscribirse",
      signUp: (url: string) =>
        `El líder de la clase de su hijo o hija lo agrega a la clase con su correo electrónico, o usted puede poner su nombre en la lista en ${url}. La primera vez que su hijo o hija inicie sesión, nos dará el nombre y el correo electrónico de usted, y le enviaremos un correo para que elija sí o no. También puede decirnos que sí en papel y lo registraremos.`,
      thanks: "Gracias,",
      consent: (org: string) =>
        `¿Va a decir que sí en papel? Llene esta parte y entréguela a ${org}. Acepto que mi hijo o hija se una al sitio para miembros y tome sus cursos.`,
      teenName: "Nombre del joven",
      yourName: "Su nombre",
      signature: "Firma",
      date: "Fecha",
    },
  },
};

type KitProps = PartnerKitInput & { lang: PartnerKitLang };

function Flyer({ lang, ...d }: KitProps) {
  const t = COPY[lang].flyer;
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
    <Document title={t.docTitle(d.orgName)} author={d.orgName} language={lang}>
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>{d.orgName.toUpperCase()}</Text>
          <Text style={s.title}>{t.title}</Text>
          <Text style={s.lead}>{t.lead}</Text>
        </View>
        <View style={s.body}>
          {d.courses.map((c) => (
            <View key={c.title} style={s.course}>
              <Text style={s.courseTitle}>{c.title}</Text>
              <Text style={s.courseLine}>{t.courseLine(c)}</Text>
            </View>
          ))}
          <View style={s.list}>
            {t.points.map((p) => (
              <Text key={p} style={s.item}>• {p}</Text>
            ))}
          </View>
          <View style={s.cta}>
            <Text style={s.ctaLabel}>{SELF_SIGNUP_OPEN ? t.signUpAt : t.listAt}</Text>
            <Text style={s.url}>{bare(d.joinUrl)}</Text>
            {d.contactEmail && <Text style={[s.ctaLabel, { marginTop: 6 }]}>{t.questions(d.contactEmail)}</Text>}
          </View>
        </View>
        <Text style={s.foot}>{t.foot(d.orgName)}</Text>
      </Page>
    </Document>
  );
}

function ParentLetter({ lang, ...d }: KitProps) {
  const t = COPY[lang].letter;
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
    <Document title={t.docTitle(d.orgName)} author={d.orgName} language={lang}>
      <Page size="LETTER" style={s.page}>
        <Text style={s.head}>{t.greeting}</Text>
        <Text style={s.sub}>{t.sub(youth?.title ?? t.courseFallback, d.orgName)}</Text>
        <Text style={s.p}>{t.intro(d.orgName, youth?.title ?? t.offerFallback)}</Text>
        <Text style={s.h}>{t.doHead}</Text>
        {t.doItems.map((x) => (
          <Text key={x} style={s.item}>• {x}</Text>
        ))}
        {youth?.hours ? <Text style={s.p}>{t.hours(youth.hours)}</Text> : null}
        <Text style={s.h}>{t.safeHead}</Text>
        {t.safeItems.map((x) => (
          <Text key={x} style={s.item}>• {x}</Text>
        ))}
        <Text style={s.h}>{t.signUpHead}</Text>
        <Text style={s.p}>{t.signUp(bare(d.joinUrl))}</Text>
        <Text style={s.sign}>{t.thanks}</Text>
        <Text>{d.orgName}</Text>
        {d.contactEmail && <Text style={{ color: C.muted }}>{d.contactEmail}</Text>}
        <View style={s.consent} wrap={false}>
          <Text>{t.consent(d.orgName)}</Text>
          <View style={s.consentRow}>
            <Text>{t.teenName}</Text>
            <View style={s.blank} />
            <Text>{t.yourName}</Text>
            <View style={s.blank} />
          </View>
          <View style={s.consentRow}>
            <Text>{t.signature}</Text>
            <View style={s.blank} />
            <Text>{t.date}</Text>
            <View style={[s.blank, { flex: 0.5, marginRight: 0 }]} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPartnerFlyer(d: PartnerKitInput, lang: PartnerKitLang = "en"): Promise<Buffer> {
  return renderToBuffer(<Flyer {...d} lang={lang} />);
}

export async function renderParentLetter(d: PartnerKitInput, lang: PartnerKitLang = "en"): Promise<Buffer> {
  return renderToBuffer(<ParentLetter {...d} lang={lang} />);
}
