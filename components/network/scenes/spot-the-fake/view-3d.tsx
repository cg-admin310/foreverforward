"use client";

// Spot the fake in 3D: a phone floating over the stage with the inbox on its
// screen, a "Real" letter tray on one side and a shredder on the other. The
// screen is drawn onto a canvas, so taps land on the right row, sender or
// link by where they hit the glass. Sorted messages fly out as cards.
//
// The phone is the picture; the same inbox and message are ordinary buttons
// and text in the side panel and the bar on the stage, so nothing depends on
// tapping the glass. The phone holds still while a message is open, and the
// canvas is redrawn only when what it shows changes (the hover highlight is a
// separate plane over the glass). The stage draws only while something moves.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import { Led, M, seedOf, type V3 } from "../kit";
import { channelLabel, markPressure, type Message, type Verdict } from "./model";
import { channelColor, initialOf } from "./view-flat";
import type { FakeViewProps } from "./index";

const CW = 600;
const CH = 1260;
const SCREEN_W = 1.9;
const SCREEN_H = (SCREEN_W * CH) / CW;
const PHONE: V3 = [0, 2.35, 0];
const TRAY: V3 = [-3.1, 0, 0.9];
const SHRED: V3 = [3.1, 0, 0.9];
const CARD_W = 0.9;
const CARD_H = 0.6;

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const font = (weight: number, size: number, family = SANS) => `${weight} ${size}px ${family}`;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/** A drag to turn the camera isn't a tap, even when it ends over the phone or a bin. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

/* ----------------------------------------------------------------------------
 * The screen, drawn on a canvas
 * ------------------------------------------------------------------------- */

interface Hit {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

type DrawState = Pick<
  FakeViewProps,
  "messages" | "openId" | "sorted" | "senderShown" | "linkShown" | "pressureShown" | "palette" | "brand" | "locked" | "missed"
>;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function clip(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Wraps marked text into lines of words, keeping each word's highlight. */
function wrapWords(ctx: CanvasRenderingContext2D, parts: { text: string; hot: boolean }[], maxW: number) {
  const words: { text: string; hot: boolean }[] = [];
  for (const p of parts) for (const w of p.text.split(/(\s+)/)) if (w) words.push({ text: w, hot: p.hot });
  const lines: { text: string; hot: boolean }[][] = [[]];
  let x = 0;
  for (const w of words) {
    const space = /^\s+$/.test(w.text);
    const line = lines[lines.length - 1];
    if (space) {
      if (line.length) {
        line.push({ text: " ", hot: w.hot });
        x += ctx.measureText(" ").width;
      }
      continue;
    }
    const width = ctx.measureText(w.text).width;
    if (x + width > maxW && line.length) {
      while (line.length && line[line.length - 1].text === " ") line.pop();
      lines.push([w]);
      x = width;
    } else {
      line.push(w);
      x += width;
    }
  }
  return lines;
}

/** Wraps a long address or link anywhere, the way a phone does. */
function wrapChars(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      out.push(line);
      line = ch;
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

function drawPhone(canvas: HTMLCanvasElement, s: DrawState): Hit[] {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const { palette } = s;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.panel;
  ctx.fillRect(0, 0, CW, CH);

  // Status bar
  ctx.fillStyle = palette.text;
  ctx.font = font(700, 30);
  ctx.fillText("9:41", 52, 60);
  ctx.strokeStyle = palette.text;
  ctx.lineWidth = 3;
  roundRect(ctx, CW - 96, 36, 48, 24, 6);
  ctx.stroke();
  ctx.fillRect(CW - 92, 40, 30, 16);
  ctx.fillRect(CW - 45, 43, 4, 10);

  const open = s.openId ? s.messages.find((m) => m.id === s.openId) : null;
  return open ? drawMessage(ctx, s, open) : drawInbox(ctx, s);
}

function drawInbox(ctx: CanvasRenderingContext2D, s: DrawState): Hit[] {
  const { palette, brand } = s;
  const hits: Hit[] = [];
  const left = s.messages.filter((m) => !s.sorted[m.id]).length;
  ctx.fillStyle = palette.text;
  ctx.font = font(800, 56);
  ctx.fillText("Messages", 36, 138);
  ctx.fillStyle = palette.muted;
  ctx.font = font(600, 32);
  ctx.fillText(s.locked ? "Start the clock to open them" : left ? `${left} to sort` : "All sorted", 36, 186);

  const top = 210;
  // Room for every message in the inbox, at the biggest rows that fit.
  const rowH = Math.min(116, Math.floor((CH - top - 12) / Math.max(1, s.messages.length)));
  s.messages.forEach((m, i) => {
    const y = top + i * rowH;
    const v = s.sorted[m.id];
    ctx.globalAlpha = v ? 0.55 : 1;
    // Avatar ringed in the channel's color
    ctx.beginPath();
    ctx.arc(72, y + rowH / 2, 33, 0, Math.PI * 2);
    ctx.fillStyle = palette.raised;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = channelColor(m.channel, palette, brand);
    ctx.stroke();
    ctx.fillStyle = palette.text;
    ctx.font = font(800, 32);
    ctx.textAlign = "center";
    ctx.fillText(initialOf(m), 72, y + rowH / 2 + 11);
    ctx.textAlign = "right";
    ctx.fillStyle = palette.muted;
    ctx.font = font(600, 28);
    ctx.fillText(m.time, CW - 28, y + 40);
    ctx.textAlign = "left";
    ctx.fillStyle = palette.text;
    ctx.font = font(700, 36);
    ctx.fillText(clip(ctx, m.from, CW - 124 - 120), 124, y + 42);
    ctx.fillStyle = palette.muted;
    ctx.font = font(500, 30);
    ctx.fillText(clip(ctx, m.subject ?? m.body, v ? CW - 124 - 150 : CW - 124 - 28), 124, y + 80);
    ctx.globalAlpha = 1;
    if (v) {
      // The sort, in a word and a mark, not color alone.
      const label = v === "fake" ? "✕ Fake" : "✓ Real";
      ctx.font = font(800, 28);
      const w = ctx.measureText(label).width + 28;
      roundRect(ctx, CW - 28 - w, y + 52, w, 40, 20);
      ctx.fillStyle = v === "fake" ? palette.danger : palette.ok;
      ctx.fill();
      ctx.fillStyle = palette.bg;
      ctx.fillText(label, CW - 28 - w + 14, y + 82);
    }
    ctx.fillStyle = palette.line;
    ctx.fillRect(124, y + rowH - 1, CW - 124, 2);
    hits.push({ id: `row:${m.id}`, x: 0, y, w: CW, h: rowH });
  });
  return hits;
}

function drawMessage(ctx: CanvasRenderingContext2D, s: DrawState, m: Message): Hit[] {
  const { palette, brand } = s;
  const hits: Hit[] = [];
  const v = s.sorted[m.id];
  const pad = 36;
  const inner = CW - pad * 2;

  // Back to the inbox
  ctx.fillStyle = palette.signal;
  ctx.font = font(700, 36);
  ctx.fillText("‹ Inbox", pad - 6, 126);
  hits.push({ id: "back", x: 0, y: 80, w: 260, h: 70 });
  ctx.textAlign = "right";
  if (v) {
    // Sorted: a stamp in the corner, in a word and a mark.
    const label = v === "fake" ? "✕ Fake" : "✓ Real";
    ctx.font = font(800, 30);
    const w = ctx.measureText(label).width + 30;
    roundRect(ctx, CW - pad - w, 92, w, 44, 22);
    ctx.fillStyle = v === "fake" ? palette.danger : palette.ok;
    ctx.fill();
    ctx.fillStyle = palette.bg;
    ctx.fillText(label, CW - pad - 15, 124);
  } else {
    ctx.fillStyle = palette.muted;
    ctx.font = font(600, 28);
    ctx.fillText(clip(ctx, `${channelLabel(m)}, ${m.time}`, CW - pad - 240), CW - pad, 124);
  }
  ctx.textAlign = "left";

  // Sender: the name, and the real address once they've checked it
  let y = 164;
  const senderTop = y;
  ctx.beginPath();
  ctx.arc(pad + 36, y + 44, 36, 0, Math.PI * 2);
  ctx.fillStyle = palette.raised;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = channelColor(m.channel, palette, brand);
  ctx.stroke();
  ctx.fillStyle = palette.text;
  ctx.font = font(800, 32);
  ctx.textAlign = "center";
  ctx.fillText(initialOf(m), pad + 36, y + 56);
  ctx.textAlign = "left";
  const nx = pad + 92;
  ctx.font = font(800, 40);
  ctx.fillText(clip(ctx, m.from, CW - nx - pad), nx, y + 40);
  y += 80;
  if (s.senderShown[m.id]) {
    ctx.fillStyle = palette.signal;
    ctx.font = font(600, 30, MONO);
    for (const line of wrapChars(ctx, m.address, CW - nx - pad)) {
      ctx.fillText(line, nx, y);
      y += 38;
    }
  } else {
    ctx.fillStyle = palette.text;
    ctx.font = font(600, 30);
    const t = "Tap: real address";
    ctx.fillText(t, nx, y);
    ctx.fillRect(nx, y + 7, ctx.measureText(t).width, 2);
    y += 38;
  }
  hits.push({ id: "sender", x: 0, y: senderTop - 6, w: CW, h: y - senderTop + 6 });
  y += 26;

  if (m.subject) {
    ctx.fillStyle = palette.text;
    ctx.font = font(800, 36);
    for (const line of wrapWords(ctx, [{ text: m.subject, hot: false }], inner)) {
      ctx.fillText(line.map((w) => w.text).join(""), pad, y + 32);
      y += 46;
    }
    y += 12;
  }

  // Body, with pressure words marked once they've looked (or sorted it)
  const showPressure = !!s.pressureShown[m.id] || !!v;
  const parts = showPressure ? markPressure(m.body, m.pressure) : [{ text: m.body, hot: false }];
  const chat = m.channel !== "email";
  ctx.font = font(500, 34);
  const bodyW = chat ? inner - 40 : inner;
  const lines = wrapWords(ctx, parts, bodyW);
  const lineH = 46;
  const bx = chat ? pad + 20 : pad;
  if (chat) {
    ctx.fillStyle = palette.raised;
    roundRect(ctx, pad, y, inner, lines.length * lineH + 30, 26);
    ctx.fill();
    y += 15;
  }
  for (const line of lines) {
    let x = bx;
    for (const w of line) {
      const width = ctx.measureText(w.text).width;
      if (w.hot) {
        ctx.fillStyle = palette.danger;
        ctx.fillRect(x - 1, y + 4, width + 2, lineH - 6);
      }
      ctx.fillStyle = w.hot ? palette.bg : palette.text;
      ctx.fillText(w.text, x, y + 33);
      x += width;
    }
    y += lineH;
  }
  y += chat ? 15 : 0;
  y += 24;

  // The link: what it says, and where it really goes once previewed
  if (m.link) {
    ctx.font = font(700, 30);
    // A long address wraps onto a second line instead of being cut off: the
    // end of it is the part that says where the link really goes.
    const wrapped = wrapChars(ctx, m.link.text, inner - 70);
    const labels = wrapped.length > 2 ? [wrapped[0], clip(ctx, wrapped.slice(1).join(""), inner - 70)] : wrapped;
    const bw = Math.min(inner, Math.max(...labels.map((l) => ctx.measureText(l).width)) + 80);
    const bh = 62 + (labels.length - 1) * 36;
    roundRect(ctx, pad, y, bw, bh, 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.signal;
    ctx.stroke();
    ctx.fillStyle = palette.signal;
    ctx.fillText("↗", pad + 18, y + 41);
    labels.forEach((label, i) => {
      ctx.fillText(label, pad + 54, y + 41 + i * 36);
      ctx.fillRect(pad + 54, y + 47 + i * 36, ctx.measureText(label).width, 2);
    });
    hits.push({ id: "link", x: pad - 10, y: y - 10, w: bw + 20, h: bh + 20 });
    y += bh + 30;
    if (s.linkShown[m.id]) {
      ctx.fillStyle = palette.muted;
      ctx.font = font(600, 30);
      ctx.fillText("Really goes to", pad, y);
      y += 40;
      ctx.fillStyle = palette.text;
      ctx.font = font(600, 30, MONO);
      for (const line of wrapChars(ctx, m.link.goesTo, inner)) {
        ctx.fillText(line, pad, y);
        y += 38;
      }
    } else {
      ctx.fillStyle = palette.muted;
      ctx.font = font(600, 30);
      ctx.fillText("Tap the link to preview it", pad, y);
    }
  }

  return hits;
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function Fake3D(props: FakeViewProps) {
  const { messages, sorted, openId, palette, brand, locked, sortHeld, reducedMotion, onSort } = props;
  const open = openId ? messages.find((m) => m.id === openId) ?? null : null;
  const canSort = !!open && !sorted[open.id] && !locked && !sortHeld;
  // Object keys keep the order they were added, which is the order sorted.
  const order = Object.keys(sorted);
  const realIds = order.filter((id) => sorted[id] === "real");
  const fakeIds = order.filter((id) => sorted[id] === "fake");

  const labels: SceneLabel[] = [
    {
      id: "real",
      position: [TRAY[0], 1.05, TRAY[2]],
      content: (
        <Pill3D color={palette.ok} border={canSort ? palette.ok : undefined}>
          ✓ Real{realIds.length ? ` (${realIds.length})` : ""}
        </Pill3D>
      ),
    },
    {
      id: "fake",
      position: [SHRED[0], 2.0, SHRED[2]],
      content: (
        <Pill3D color={palette.danger} border={canSort ? palette.danger : undefined}>
          ✕ Fake{fakeIds.length ? ` (${fakeIds.length})` : ""}
        </Pill3D>
      ),
    },
  ];

  // Cards fly for a moment after each sort; draw while they do.
  const [landed, setLanded] = useState(order.length);
  const flying = landed !== order.length;
  useEffect(() => {
    const t = window.setTimeout(() => setLanded(order.length), 2200);
    return () => window.clearTimeout(t);
  }, [order.length]);
  // The phone bobs only while the inbox is showing, and the bins breathe while they can take a message.
  const moving = flying || (!reducedMotion && (!open || canSort));
  // Reading a message: the camera moves in on the phone, and back out once it's sorted (to watch it land).
  const reading = !!open && !sorted[open.id];

  return (
    <Stage3D
      palette={palette}
      label={`A phone showing an inbox of ${messages.length} messages, with a tray for real ones and a shredder for fakes`}
      camera={[0, 3.0, 8.6]}
      target={[0, 2.0, 0]}
      fov={38}
      minDistance={4.5}
      maxDistance={16}
      maxPolar={1.52}
      labels={labels}
      shadow={{ y: 0, size: 14, opacity: 0.5 }}
      animating={moving}
      focus={reading ? { target: [PHONE[0], PHONE[1], 0], distance: 6.4 } : null}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7, 64]} />
        <meshStandardMaterial color={palette.panel} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.9, 1.0, 64]} />
        <meshBasicMaterial color={brand.primary} transparent opacity={0.5} toneMapped={false} />
      </mesh>

      <PhoneRig {...props} />

      <Tray palette={palette} active={canSort} reducedMotion={reducedMotion} onPick={() => open && onSort(open.id, "real")} />
      <Shredder
        palette={palette}
        active={canSort}
        shredded={fakeIds.length}
        reducedMotion={reducedMotion}
        onPick={() => open && onSort(open.id, "fake")}
      />

      {realIds.map((id, i) => (
        <FlyingCard key={id} message={messages.find((m) => m.id === id)!} bin="real" slot={i} palette={palette} brand={brand} reducedMotion={reducedMotion} />
      ))}
      {fakeIds.map((id, i) => (
        <FlyingCard key={id} message={messages.find((m) => m.id === id)!} bin="fake" slot={i} palette={palette} brand={brand} reducedMotion={reducedMotion} />
      ))}
    </Stage3D>
  );
}

function PhoneRig({
  messages,
  openId,
  sorted,
  senderShown,
  linkShown,
  pressureShown,
  palette,
  brand,
  locked,
  missed,
  reducedMotion,
  onOpen,
  onSender,
  onLink,
}: FakeViewProps) {
  const group = useRef<THREE.Group>(null);
  const tex = useRef<THREE.CanvasTexture>(null);
  const hits = useRef<Hit[]>([]);
  // The hit under a mouse, and which screen it was on (an inbox row is gone once a message opens).
  const [hovered, setHover] = useState<(Hit & { on: string | null }) | null>(null);
  const hover = hovered && hovered.on === openId ? hovered : null;
  const invalidate = useThree((st) => st.invalidate);
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    return c;
  }, []);

  // Redrawn only when what the screen shows changes; the hover highlight is a plane over the glass.
  useEffect(() => {
    hits.current = drawPhone(canvas, { messages, openId, sorted, senderShown, linkShown, pressureShown, palette, brand, locked, missed });
    if (tex.current) tex.current.needsUpdate = true;
    invalidate();
  }, [canvas, messages, openId, sorted, senderShown, linkShown, pressureShown, palette, brand, locked, missed, invalidate]);

  // A gentle bob while the inbox is showing; still while a message is open, so it can be read.
  const still = reducedMotion || !!openId;
  const settle = useRef(0);
  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    settle.current = still ? Math.max(0, settle.current - dt * 2.5) : Math.min(1, settle.current + dt * 0.8);
    const t = clock.getElapsedTime();
    const k = reducedMotion ? 0 : settle.current;
    g.position.y = PHONE[1] + Math.sin(t * 0.9) * 0.06 * k;
    g.rotation.y = Math.sin(t * 0.35) * 0.06 * k;
  });

  const hitAt = (e: { uv?: THREE.Vector2 }): Hit | null => {
    if (!e.uv) return null;
    const x = e.uv.x * CW;
    const y = (1 - e.uv.y) * CH;
    return hits.current.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ?? null;
  };

  const act = (id: string) => {
    if (locked) return;
    if (id === "back") onOpen(null);
    else if (id.startsWith("row:")) onOpen(id.slice(4));
    else if (id === "sender" && openId) onSender(openId);
    else if (id === "link" && openId) onLink(openId);
  };

  return (
    <group ref={group} position={PHONE}>
      {/* Frame and back */}
      <RoundedBox args={[SCREEN_W + 0.18, SCREEN_H + 0.2, 0.16]} radius={0.07} smoothness={4}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      {/* Glass bezel */}
      <mesh position={[0, 0, 0.0805]}>
        <planeGeometry args={[SCREEN_W + 0.1, SCREEN_H + 0.12]} />
        <meshStandardMaterial {...M.gloss} />
      </mesh>
      {/* Side buttons */}
      <mesh position={[(SCREEN_W + 0.18) / 2 + 0.012, 0.8, 0]}>
        <boxGeometry args={[0.025, 0.42, 0.06]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {[1.05, 0.6].map((yy) => (
        <mesh key={yy} position={[-(SCREEN_W + 0.18) / 2 - 0.012, yy, 0]}>
          <boxGeometry args={[0.025, 0.3, 0.06]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      {/* Camera bump on the back */}
      <RoundedBox args={[0.7, 0.7, 0.06]} radius={0.12} position={[-0.48, SCREEN_H / 2 - 0.42, -0.1]}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      {/* The screen */}
      <mesh
        position={[0, 0, 0.082]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (!isTap(e)) return;
          const h = hitAt(e);
          if (h) act(h.id);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          // Only a mouse shows a highlight: a finger passing over is a camera drag.
          if (e.nativeEvent.pointerType !== "mouse") return;
          const h = hitAt(e);
          const next = h && !locked ? { ...h, on: openId } : null;
          if (next?.id !== hover?.id) setHover(next);
          setCursor(!!next);
        }}
        onPointerOut={() => {
          setHover(null);
          setCursor(false);
        }}
      >
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial toneMapped={false}>
          <canvasTexture ref={tex} attach="map" args={[canvas]} colorSpace={THREE.SRGBColorSpace} anisotropy={8} />
        </meshBasicMaterial>
      </mesh>
      {/* The hover highlight: a soft plane over the glass, so the canvas isn't redrawn for it */}
      {hover && (
        <mesh
          position={[
            ((hover.x + hover.w / 2) / CW) * SCREEN_W - SCREEN_W / 2,
            SCREEN_H / 2 - ((hover.y + hover.h / 2) / CH) * SCREEN_H,
            0.083,
          ]}
          raycast={() => null}
        >
          <planeGeometry args={[(hover.w / CW) * SCREEN_W, (hover.h / CH) * SCREEN_H]} />
          <meshBasicMaterial color={palette.text} transparent opacity={0.08} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
      {/* Front camera cutout over the status bar */}
      <mesh position={[0, SCREEN_H / 2 - 0.11, 0.084]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.045, 0.22, 4, 12]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  );
}

/** A desk letter tray for messages that are real. */
function Tray({
  palette,
  active,
  reducedMotion,
  onPick,
}: {
  palette: FakeViewProps["palette"];
  active: boolean;
  reducedMotion: boolean;
  onPick: () => void;
}) {
  const W = 1.5;
  const D = 1.05;
  return (
    <group
      position={TRAY}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (active && isTap(e)) onPick();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor(active);
      }}
      onPointerOut={() => setCursor(false)}
    >
      <RoundedBox args={[W, 0.05, D]} radius={0.02} position={[0, 0.025, 0]}>
        <meshStandardMaterial {...M.whitePlastic} />
      </RoundedBox>
      <mesh position={[0, 0.16, -D / 2 + 0.025]}>
        <boxGeometry args={[W, 0.27, 0.05]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (W / 2 - 0.025), 0.12, 0]}>
          <boxGeometry args={[0.05, 0.2, D]} />
          <meshStandardMaterial {...M.whitePlastic} />
        </mesh>
      ))}
      <mesh position={[0, 0.08, D / 2 - 0.025]}>
        <boxGeometry args={[W, 0.11, 0.05]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      <mesh position={[0, 0.08, D / 2 + 0.002]}>
        <planeGeometry args={[0.6, 0.05]} />
        <meshBasicMaterial color={palette.ok} toneMapped={false} />
      </mesh>
      <ReadyRing active={active} color={palette.ok} radius={1.05} reducedMotion={reducedMotion} />
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.8, 1.1, 1.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A paper shredder on a see-through bin, for the fakes. */
function Shredder({
  palette,
  active,
  shredded,
  reducedMotion,
  onPick,
}: {
  palette: FakeViewProps["palette"];
  active: boolean;
  shredded: number;
  reducedMotion: boolean;
  onPick: () => void;
}) {
  const strips = Math.min(72, shredded * 8);
  return (
    <group
      position={SHRED}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (active && isTap(e)) onPick();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor(active);
      }}
      onPointerOut={() => setCursor(false)}
    >
      {/* Bin */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.3, 1.0, 0.95]} />
        <meshPhysicalMaterial color="#0E1116" transparent opacity={0.38} roughness={0.15} metalness={0.2} depthWrite={false} />
      </mesh>
      {Array.from({ length: strips }, (_, i) => {
        const a = seedOf(`x${i}`);
        const b = seedOf(`z${i}`);
        return (
          <mesh
            key={i}
            position={[-0.5 + a * 1.0, 0.02 + Math.floor(i / 10) * 0.025 + b * 0.012, -0.32 + b * 0.64]}
            rotation={[0, a * Math.PI, (b - 0.5) * 0.4]}
          >
            <boxGeometry args={[0.05, 0.008, 0.48]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#C9CCD1" : "#ECECEA"} roughness={0.8} />
          </mesh>
        );
      })}
      {/* Cutting head */}
      <RoundedBox args={[1.45, 0.34, 1.05]} radius={0.05} position={[0, 1.17, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[0, 1.341, 0]}>
        <boxGeometry args={[1.02, 0.01, 0.07]} />
        <meshBasicMaterial color="#050505" />
      </mesh>
      <Led position={[0.55, 1.2, 0.527]} color={active ? palette.danger : palette.ok} blink={active} reducedMotion={reducedMotion} size={0.06} />
      <ReadyRing active={active} color={palette.danger} radius={1.05} reducedMotion={reducedMotion} />
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[1.7, 1.7, 1.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A ring on the floor that breathes when a bin is ready to take a message. */
function ReadyRing({ active, color, radius, reducedMotion }: { active: boolean; color: string; radius: number; reducedMotion: boolean }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.opacity = !active ? 0.15 : reducedMotion ? 0.9 : 0.55 + Math.sin(clock.getElapsedTime() * 3) * 0.35;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
      <ringGeometry args={[radius - 0.07, radius, 64]} />
      <meshBasicMaterial ref={mat} color={color} transparent opacity={0.15} toneMapped={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * A sorted message, flying from the phone to its bin
 * ------------------------------------------------------------------------- */

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

function FlyingCard({
  message,
  bin,
  slot,
  palette,
  brand,
  reducedMotion,
}: {
  message: Message;
  bin: Verdict;
  slot: number;
  palette: FakeViewProps["palette"];
  brand: FakeViewProps["brand"];
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(reducedMotion ? 2 : 0);
  const seed = seedOf(message.id);

  const place = (g: THREE.Group, p: number) => {
    const from = new THREE.Vector3(PHONE[0], PHONE[1], 0.35);
    if (bin === "real") {
      const e = ease(Math.min(1, p));
      const to = new THREE.Vector3(TRAY[0] + (seed - 0.5) * 0.16, 0.08 + slot * 0.035, TRAY[2] + (seed - 0.5) * 0.12);
      g.position.lerpVectors(from, to, e);
      g.position.y += Math.sin(e * Math.PI) * 0.9;
      g.rotation.set(-Math.PI / 2 * e, 0, (seed - 0.5) * 0.25 * e);
      g.visible = true;
      return;
    }
    if (p <= 1) {
      const e = ease(p);
      const to = new THREE.Vector3(SHRED[0], 1.38 + CARD_H / 2 + 0.25, SHRED[2]);
      g.position.lerpVectors(from, to, e);
      g.position.y += Math.sin(e * Math.PI) * 0.7;
      g.rotation.set(0, 0, 0);
      g.visible = true;
      return;
    }
    // Feed it down through the slot.
    const s = p - 1;
    g.position.set(SHRED[0], 1.38 + CARD_H / 2 + 0.25 - s * (CARD_H + 0.3), SHRED[2]);
    g.rotation.set(0, 0, 0);
    g.visible = s < 1;
  };

  useLayoutEffect(() => {
    if (ref.current) place(ref.current, progress.current);
    // Placed once on mount; useFrame takes over from there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, d) => {
    const g = ref.current;
    if (!g) return;
    if (progress.current < 2) progress.current = Math.min(2, progress.current + d / (progress.current < 1 ? 0.75 : 0.9));
    place(g, bin === "real" ? Math.min(1, progress.current) : progress.current);
  });

  const band = channelColor(message.channel, palette, brand);
  return (
    <group ref={ref}>
      <RoundedBox args={[CARD_W, CARD_H, 0.02]} radius={0.01} smoothness={2}>
        <meshStandardMaterial {...M.whitePlastic} />
      </RoundedBox>
      <mesh position={[0, CARD_H / 2 - 0.07, 0.011]}>
        <planeGeometry args={[CARD_W - 0.06, 0.09]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      {[0.07, -0.04, -0.15].map((yy, i) => (
        <mesh key={yy} position={[-0.06 * i, yy, 0.011]}>
          <planeGeometry args={[CARD_W - 0.2 - i * 0.12, 0.04]} />
          <meshBasicMaterial color="#B9BCC2" />
        </mesh>
      ))}
    </group>
  );
}
