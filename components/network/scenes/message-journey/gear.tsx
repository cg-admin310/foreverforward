"use client";

// The equipment out on the internet in "Where a request goes", assembled
// from the shared kit: rack routers, a small labelled DNS server, a VPN
// server with a padlock, and the website's rack with its name on a sign.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { CABLE, Led, M, RackCabinet, RackUnit, ServerTower, type V3 } from "../kit";
import type { ScenePalette } from "../theme";

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

interface GearProps {
  palette: ScenePalette;
  accent: string;
  reducedMotion: boolean;
}

/** A word drawn onto a see-through texture, sized to fill a sign of the given shape. */
function useLettering(text: string, color: string, aspect: number): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const h = 128;
    const w = Math.max(h, Math.round(h * aspect));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let size = 92;
      ctx.font = `700 ${size}px ${SANS}`;
      while (size > 24 && ctx.measureText(text).width > w * 0.94) {
        size -= 4;
        ctx.font = `700 ${size}px ${SANS}`;
      }
      ctx.fillText(text, w / 2, h / 2 + size * 0.04);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [text, color, aspect]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** A small dark sign on two posts, with a word on it and a thin stripe of the accent color underneath. */
export function Nameplate({
  text,
  color,
  accent,
  width,
  height = 0.24,
  position,
}: {
  text: string;
  color: string;
  accent: string;
  width: number;
  height?: number;
  position: V3;
}) {
  const faceW = width * 0.9;
  const faceH = height * 0.7;
  const tex = useLettering(text, color, faceW / faceH);
  return (
    <group position={position}>
      <RoundedBox args={[width, height, 0.05]} radius={0.02} smoothness={2}>
        <meshStandardMaterial {...M.gloss} />
      </RoundedBox>
      <mesh position={[0, 0.01, 0.0262]}>
        <planeGeometry args={[faceW, faceH]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      <mesh position={[0, -height / 2 + 0.022, 0.0262]}>
        <planeGeometry args={[width * 0.5, 0.012]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * width * 0.32, -height / 2 - 0.05, 0]}>
          <boxGeometry args={[0.025, 0.1, 0.025]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
    </group>
  );
}

const FIBER_PORTS = 8;

/** A one-unit fiber shelf: a row of yellow fiber connectors in a steel faceplate. One draw call for the row. */
function FiberShelf() {
  const ports = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ports.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < FIBER_PORTS; i++) {
      o.position.set(-0.42 + i * 0.12, 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group>
      <RoundedBox args={[1.2, 0.2, 0.9]} radius={0.015} smoothness={2}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      <mesh position={[0, 0.062, 0.452]}>
        <planeGeometry args={[1.0, 0.018]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      <instancedMesh ref={ports} args={[undefined, undefined, FIBER_PORTS]} position={[0, -0.02, 0.456]}>
        <boxGeometry args={[0.07, 0.07, 0.03]} />
        <meshStandardMaterial color={CABLE.fiber} roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

/** A blank one-unit panel with a power light, to fill the rack. */
function BlankPanel({ palette, reducedMotion }: { palette: ScenePalette; reducedMotion: boolean }) {
  return (
    <group>
      <RoundedBox args={[1.2, 0.2, 0.9]} radius={0.015} smoothness={2}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      <Led position={[-0.5, 0, 0.453]} color={palette.ok} reducedMotion={reducedMotion} />
    </group>
  );
}

/** One of the internet's routers: a short rack with two routers, a fiber shelf and a blank panel. */
export function InternetRouter({ palette, accent, reducedMotion }: GearProps) {
  return (
    <group scale={0.66}>
      <RackCabinet height={1.3} accent={accent} />
      <group position={[0, 0.2, 0.04]}>
        <BlankPanel palette={palette} reducedMotion={reducedMotion} />
      </group>
      <group position={[0, 0.48, 0.04]}>
        <RackUnit kind="router" live palette={palette} accent={accent} reducedMotion={reducedMotion} />
      </group>
      <group position={[0, 0.76, 0.04]}>
        <FiberShelf />
      </group>
      <group position={[0, 1.04, 0.04]}>
        <RackUnit kind="router" live palette={palette} accent={accent} reducedMotion={reducedMotion} />
      </group>
    </group>
  );
}

/** DNS: one small server on a plinth, with its name on a sign. */
export function DnsServer({ palette, accent, reducedMotion, label }: GearProps & { label: string }) {
  return (
    <group>
      <RoundedBox args={[0.98, 0.34, 0.8]} radius={0.03} smoothness={2} position={[0, 0.17, 0]}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      <group position={[0, 0.34, 0]}>
        <ServerTower live palette={palette} accent={accent} reducedMotion={reducedMotion} units={1} />
      </group>
      <Nameplate text={label} color={palette.text} accent={accent} width={0.62} position={[0, 0.34 + 0.42 + 0.22, 0]} />
    </group>
  );
}

/** The VPN's server: a tower with a padlock on the front, for the tunnel's far end. */
export function VpnServer({ palette, reducedMotion }: Omit<GearProps, "accent">) {
  return (
    <group>
      <ServerTower live palette={palette} accent={palette.signal} reducedMotion={reducedMotion} units={3} />
      <group position={[0, 0.5, 0.44]}>
        <mesh position={[0, 0.11, 0]}>
          <torusGeometry args={[0.085, 0.024, 8, 24, Math.PI]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
        <RoundedBox args={[0.25, 0.19, 0.07]} radius={0.025} smoothness={2}>
          <meshBasicMaterial color={palette.signal} toneMapped={false} />
        </RoundedBox>
        <mesh position={[0, -0.005, 0.036]}>
          <circleGeometry args={[0.028, 16]} />
          <meshBasicMaterial color={palette.bg} />
        </mesh>
      </group>
    </group>
  );
}

/** The website: a rack of servers with a switch on top, and the site's name on a sign. */
export function SiteRack({ palette, accent, reducedMotion, name }: GearProps & { name: string }) {
  const SCALE = 0.68;
  const HEIGHT = 1.7;
  return (
    <group>
      <group scale={SCALE}>
        <RackCabinet height={HEIGHT} accent={accent} />
        {[0.28, 0.68, 1.08].map((y) => (
          <group key={y} position={[0, y, 0.04]}>
            <RackUnit kind="server" live palette={palette} accent={accent} reducedMotion={reducedMotion} />
          </group>
        ))}
        <group position={[0, 1.46, 0.04]}>
          <RackUnit kind="router" live palette={palette} accent={accent} reducedMotion={reducedMotion} />
        </group>
      </group>
      <Nameplate text={name} color={palette.text} accent={accent} width={1.04} height={0.26} position={[0, HEIGHT * SCALE + 0.25, 0]} />
    </group>
  );
}
