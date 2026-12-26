"use client";

// Lettering inside 3D scenes, drawn to a texture with the page's own font.

import { useEffect, useMemo } from "react";
import * as THREE from "three";

export function Sign({
  text,
  width,
  height,
  color = "#0F1E45",
  background,
  size = 0.62,
  ...rest
}: { text: string; width: number; height: number; color?: string; background?: string; size?: number } & Omit<React.ComponentProps<"mesh">, "children">) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.max(64, Math.round((1024 * height) / width));
    if (c.height > 1024) {
      c.width = Math.round((1024 * c.width) / c.height);
      c.height = 1024;
    }
    const g = c.getContext("2d")!;
    if (background) {
      g.fillStyle = background;
      g.fillRect(0, 0, c.width, c.height);
    }
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || getComputedStyle(document.body).getPropertyValue("--font-archivo") || "sans-serif";
    let px = c.height * size;
    const set = () => (g.font = `800 ${px}px ${family}`);
    set();
    const room = c.width * 0.92;
    if (g.measureText(text).width > room) {
      px *= room / g.measureText(text).width;
      set();
    }
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, c.width / 2, c.height / 2 + px * 0.05);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [text, width, height, color, background, size]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh {...rest}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={map} transparent={!background} toneMapped={false} />
    </mesh>
  );
}
