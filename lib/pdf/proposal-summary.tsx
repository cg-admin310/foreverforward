// The one-page summary of a sponsor proposal, as a PDF: what the person who
// opened the page forwards to the one who decides. Same words as the page.

import path from "path";
import React from "react";
import { Document, Font, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { CONTACT_INFO } from "@/lib/constants";
import {
  CATEGORY_LINE,
  FIRST_90_DAYS,
  STATUS_LINE,
  TIERS,
  WHAT_IT_TAKES,
  WHAT_YOU_APPROVE,
  WHAT_YOU_GET,
  notEndorsed,
} from "@/lib/proposals/shared";
import type { PacketAmounts, PacketRequest, Proposal } from "@/lib/proposals/types";
import { SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { PACKET_STATUS, WHERE_IT_GOES, addsUpTo, giftFor } from "@/lib/proposals/packet-copy";
import { siteUrl } from "@/lib/site";

Font.registerHyphenationCallback((w) => [w]);

let fontsReady: boolean | null = null;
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

function Summary({ p }: { p: Proposal }) {
  const f = fonts();
  const s = StyleSheet.create({
    page: { fontFamily: f.body, color: C.ink, fontSize: 8.4, lineHeight: 1.38, paddingBottom: 34 },
    band: { backgroundColor: C.night, paddingVertical: 18, paddingHorizontal: 36 },
    kicker: { color: C.gold, fontSize: 8.5, fontWeight: 600 },
    title: { color: "#FFFFFF", fontFamily: f.display, fontWeight: 800, fontSize: 21, lineHeight: 1.1, marginTop: 6 },
    lead: { color: "#E6E6E6", fontSize: 9, lineHeight: 1.4, marginTop: 6 },
    body: { paddingHorizontal: 36, paddingTop: 10 },
    row: { flexDirection: "row", gap: 18 },
    col: { flex: 1 },
    h: { fontSize: 10, fontWeight: 600, marginTop: 10, marginBottom: 4, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: C.line },
    item: { marginBottom: 2.4 },
    strong: { fontWeight: 600 },
    muted: { color: C.muted },
    status: { marginTop: 8, padding: 8, borderLeftWidth: 3, borderLeftColor: "#F2A93B", backgroundColor: "#F5F7FC", fontWeight: 600 },
    foot: { position: "absolute", bottom: 16, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: C.muted },
  });
  const pickTiers = p.tiers.length ? p.tiers : (["pilot", "starter", "full"] as const);
  return (
    <Document title={`A proposal for ${p.company} from Forever Forward`} author="Forever Forward Foundation">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>A PROPOSAL FOR {p.company.toUpperCase()}, FROM FOREVER FORWARD</Text>
          <Text style={s.title}>{p.headline}</Text>
          <Text style={s.lead}>{p.sub}</Text>
        </View>
        <View style={s.body}>
          <View style={s.row}>
            <View style={s.col}>
              <Text style={s.h}>In 30 seconds</Text>
              <Text style={s.item}>
                <Text style={s.strong}>We ask: </Text>
                {p.summary.ask}
              </Text>
              <Text style={s.item}>
                <Text style={s.strong}>You get: </Text>
                {p.summary.get}
              </Text>
              <Text style={s.item}>
                <Text style={s.strong}>Why you: </Text>
                {p.summary.why}
              </Text>
              <Text style={s.h}>Why {p.company}</Text>
              {p.matches.map((m) => (
                <Text key={m.theirs} style={s.item}>
                  <Text style={s.strong}>{m.theirs}. </Text>
                  {m.quote ? `"${m.quote}" ` : ""}
                  {m.ours} <Link src={m.source.url}>{m.source.label}</Link>
                </Text>
              ))}
              <Text style={s.h}>Starting points (in kind)</Text>
              {pickTiers.map((id) => (
                <Text key={id} style={s.item}>
                  <Text style={s.strong}>{TIERS[id].name}: </Text>
                  {TIERS[id].printers(p.printer.modelName)}, {TIERS[id].filament.charAt(0).toLowerCase() + TIERS[id].filament.slice(1)}. {p.tierNotes?.[id] ?? TIERS[id].unlocks}
                </Text>
              ))}
            </View>
            <View style={s.col}>
              <Text style={s.h}>What you get</Text>
              {WHAT_YOU_GET.map((g) => (
                <Text key={g.title} style={s.item}>
                  <Text style={s.strong}>{g.title}. </Text>
                  {g.body}
                </Text>
              ))}
              <Text style={s.h}>What it takes, and what you approve</Text>
              {[...WHAT_IT_TAKES, ...WHAT_YOU_APPROVE].map((t) => (
                <Text key={t} style={s.item}>
                  - {t}
                </Text>
              ))}
              <Text style={s.h}>The first 90 days</Text>
              {FIRST_90_DAYS.map((d) => (
                <Text key={d.when} style={s.item}>
                  <Text style={s.strong}>{d.when}: </Text>
                  {d.what}
                </Text>
              ))}
            </View>
          </View>
          <Text style={s.status}>{STATUS_LINE} {CATEGORY_LINE}</Text>
          <Text style={s.h}>Who&apos;s asking</Text>
          <Text>
            Forever Forward Foundation, a 501(c)(3) nonprofit in South Los Angeles, EIN {CONTACT_INFO.ein}. Founded 2023.
            Thomas &ldquo;TJ&rdquo; Wilform, founder and CEO. {CONTACT_INFO.email} · {CONTACT_INFO.phone}.
          </Text>
        </View>
        <View style={s.foot} fixed>
          <Text>{notEndorsed(p.company)}</Text>
          <Link src={siteUrl(`/proposals/${p.key}`)}>The full page</Link>
        </View>
      </Page>
    </Document>
  );
}

export async function renderProposalSummary(p: Proposal): Promise<Buffer> {
  return renderToBuffer(<Summary p={p} />);
}

/** A packet's one-page summary: who it's for, what they picked, the suggested gift, and how to give. */
function PacketSummary({ k, amounts, picks }: { k: PacketRequest; amounts: PacketAmounts; picks: { id: string; qty: number }[] }) {
  const f = fonts();
  const s = StyleSheet.create({
    page: { fontFamily: f.body, color: C.ink, fontSize: 9, lineHeight: 1.42, paddingBottom: 34 },
    band: { backgroundColor: C.night, paddingVertical: 20, paddingHorizontal: 36 },
    kicker: { color: C.gold, fontSize: 8.5, fontWeight: 600 },
    title: { color: "#FFFFFF", fontFamily: f.display, fontWeight: 800, fontSize: 22, lineHeight: 1.1, marginTop: 6 },
    body: { paddingHorizontal: 36, paddingTop: 12 },
    h: { fontSize: 10.5, fontWeight: 600, marginTop: 12, marginBottom: 4, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: C.line },
    row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
    strong: { fontWeight: 600 },
    muted: { color: C.muted },
    total: { marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: C.line, flexDirection: "row", justifyContent: "space-between", fontWeight: 600, fontSize: 11 },
    status: { marginTop: 10, padding: 8, borderLeftWidth: 3, borderLeftColor: "#F2A93B", backgroundColor: "#F5F7FC", fontWeight: 600 },
    foot: { position: "absolute", bottom: 16, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: C.muted },
  });
  const money = (v: number) => `$${v.toLocaleString("en-US")}`;
  const rows = picks.map(({ id, qty }) => ({
    id,
    qty,
    name: SPONSOR_OPTIONS.find((o) => o.id === id)?.name ?? id,
    gift: giftFor(amounts[id], qty),
    adds: addsUpTo(id, qty),
  }));
  const total = rows.reduce((sum, r) => sum + (r.gift ?? 0), 0);
  const open = rows.some((r) => r.gift == null);
  const showAmounts = Object.keys(amounts).length > 0;
  return (
    <Document title={`A sponsorship packet for ${k.organization || k.name}`} author="Forever Forward Foundation">
      <Page size="LETTER" style={s.page}>
        <View style={s.band}>
          <Text style={s.kicker}>A SPONSORSHIP PACKET FOR {(k.organization || k.name).toUpperCase()}, FROM FOREVER FORWARD</Text>
          <Text style={s.title}>What your sponsorship makes possible</Text>
        </View>
        <View style={s.body}>
          <Text style={s.h}>Your picks</Text>
          {rows.length ? (
            rows.map((r) => (
              <View key={r.id} style={s.row}>
                <Text style={{ flex: 1 }}>
                  <Text style={s.strong}>{r.name}{r.qty > 1 ? ` x ${r.qty}` : ""}. </Text>
                  {r.adds ? r.adds.charAt(0).toUpperCase() + r.adds.slice(1) + "." : ""}
                </Text>
                {showAmounts && <Text style={{ width: 90, textAlign: "right" }}>{r.gift != null ? money(r.gift) : "To talk about"}</Text>}
              </View>
            ))
          ) : (
            <Text style={s.muted}>Nothing picked yet: tell us what you have in mind, and we&apos;ll suggest a fit.</Text>
          )}
          {showAmounts && rows.length > 0 && (
            <View style={s.total}>
              <Text>Suggested gift</Text>
              <Text>{total ? money(total) : "To talk about"}{total && open ? " plus items to talk about" : ""}</Text>
            </View>
          )}
          {showAmounts && <Text style={[s.muted, { marginTop: 4 }]}>Suggested gifts. Any amount helps.</Text>}
          <Text style={s.h}>Where the money goes</Text>
          {WHERE_IT_GOES.map((w) => (
            <Text key={w.title} style={{ marginBottom: 2 }}>
              <Text style={s.strong}>{w.title}. </Text>
              {w.body}
            </Text>
          ))}
          <Text style={s.status}>{PACKET_STATUS}</Text>
          <Text style={s.h}>How to give</Text>
          <Text>Reply to TJ at {CONTACT_INFO.email} or {CONTACT_INFO.phone}, or give online at {siteUrl("/get-involved/donate")}. Forever Forward Foundation is a 501(c)(3) nonprofit, EIN {CONTACT_INFO.ein}; every gift gets a receipt. Paying for your own child&apos;s or family member&apos;s seat is generally not a deductible gift.</Text>
        </View>
        <View style={s.foot} fixed>
          <Text>Forever Forward Foundation · South Los Angeles</Text>
          <Link src={siteUrl(`/packet/${k.key}`)}>Your packet page</Link>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPacketSummary(k: PacketRequest, amounts: PacketAmounts, picks: { id: string; qty: number }[]): Promise<Buffer> {
  return renderToBuffer(<PacketSummary k={k} amounts={amounts} picks={picks} />);
}
