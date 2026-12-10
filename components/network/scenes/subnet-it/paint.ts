// Small textures for the LAN party, drawn in code (no downloads): the game
// lobby on each monitor, backlit keyboards, carpet tiles, the tournament
// banner, a soft glow, and dashes for a failed ping's route. Shapes only on
// screens: no text a learner would need to read.

import { useEffect, useMemo } from "react";
import * as THREE from "three";

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (g) draw(g);
  const t = new THREE.CanvasTexture(canvas);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Builds a texture once per key and frees it when it's no longer used. */
function useTexture(make: () => THREE.CanvasTexture, deps: readonly unknown[]): THREE.CanvasTexture {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(make, deps);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

const AVATARS = ["#FF7A59", "#41C7FF", "#B57BFF", "#FFD15C", "#5BE39B"];

/**
 * The game lobby. In: a player list with ready lights, a map preview and a
 * start button. Out: a red "no network" screen, an X in a ring and a search bar.
 */
export function useLobbyTexture(kind: "in" | "out", ok: string, danger: string, accent: string): THREE.CanvasTexture {
  return useTexture(
    () =>
      paint(256, 144, (g) => {
        if (kind === "in") {
          const bg = g.createLinearGradient(0, 0, 0, 144);
          bg.addColorStop(0, "#14204A");
          bg.addColorStop(1, "#080D22");
          g.fillStyle = bg;
          g.fillRect(0, 0, 256, 144);
          // Header: a team mark, a title bar, a "ready" pill.
          g.fillStyle = "rgba(255,255,255,0.08)";
          g.fillRect(0, 0, 256, 20);
          g.fillStyle = accent;
          g.fillRect(8, 5, 10, 10);
          g.fillStyle = "rgba(255,255,255,0.7)";
          g.fillRect(24, 8, 64, 4);
          g.fillStyle = ok;
          roundRect(g, 204, 5, 44, 10, 5);
          g.fill();
          // Five players, each with a ready light.
          for (let i = 0; i < 5; i++) {
            const y = 26 + i * 22;
            g.fillStyle = i === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)";
            roundRect(g, 8, y, 144, 18, 4);
            g.fill();
            if (i === 0) {
              g.strokeStyle = accent;
              g.lineWidth = 2;
              g.stroke();
            }
            g.fillStyle = AVATARS[i];
            g.fillRect(12, y + 3, 12, 12);
            g.fillStyle = "rgba(255,255,255,0.75)";
            g.fillRect(30, y + 7, 40 + ((i * 23) % 50), 4);
            g.fillStyle = ok;
            g.beginPath();
            g.arc(142, y + 9, 4, 0, Math.PI * 2);
            g.fill();
          }
          // Map preview.
          const map = g.createLinearGradient(160, 26, 248, 96);
          map.addColorStop(0, "#1F6F5C");
          map.addColorStop(1, "#2B3F8F");
          g.fillStyle = map;
          roundRect(g, 160, 26, 88, 70, 5);
          g.fill();
          g.fillStyle = "rgba(255,255,255,0.18)";
          g.beginPath();
          g.moveTo(166, 88);
          g.lineTo(190, 52);
          g.lineTo(206, 72);
          g.lineTo(222, 46);
          g.lineTo(244, 88);
          g.closePath();
          g.fill();
          // Start button.
          g.fillStyle = accent;
          roundRect(g, 160, 104, 88, 28, 6);
          g.fill();
          g.fillStyle = "rgba(255,255,255,0.85)";
          g.fillRect(182, 116, 44, 4);
        } else {
          const bg = g.createLinearGradient(0, 0, 0, 144);
          bg.addColorStop(0, "#2A0A16");
          bg.addColorStop(1, "#0E0408");
          g.fillStyle = bg;
          g.fillRect(0, 0, 256, 144);
          g.fillStyle = "rgba(255,255,255,0.06)";
          g.fillRect(0, 0, 256, 20);
          g.strokeStyle = danger;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(128, 66, 32, 0, Math.PI * 2);
          g.stroke();
          g.lineCap = "round";
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(115, 53);
          g.lineTo(141, 79);
          g.moveTo(141, 53);
          g.lineTo(115, 79);
          g.stroke();
          // "Searching": a bar with a dashed fill.
          g.fillStyle = "rgba(255,255,255,0.1)";
          roundRect(g, 64, 112, 128, 10, 5);
          g.fill();
          g.fillStyle = danger;
          for (let x = 68; x < 120; x += 12) g.fillRect(x, 115, 7, 4);
        }
      }),
    [kind, ok, danger, accent]
  );
}

/** A backlit keyboard: dark keycaps with light between them. Tinted by its material's colour. */
export function useKeysTexture(): THREE.CanvasTexture {
  return useTexture(
    () =>
      paint(128, 40, (g) => {
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, 128, 40);
        g.fillStyle = "#121318";
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 15; c++) {
            const w = r === 3 && c === 5 ? 40 : 7;
            if (r === 3 && c > 5 && c < 10) continue;
            g.fillRect(2 + c * 8.4 + (r % 2) * 2, 2 + r * 9.6, w, 8);
          }
        }
      }),
    []
  );
}

/** Event-hall carpet tiles: a cool dark grey, each tile's pile running the other way to its neighbour. */
export function useCarpetTexture(rx: number, ry: number): THREE.CanvasTexture {
  return useTexture(() => {
    const t = paint(256, 256, (g) => {
      g.fillStyle = "#2A3143";
      g.fillRect(0, 0, 256, 256);
      let seed = 7;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const x0 = tx * 128;
          const y0 = ty * 128;
          g.fillStyle = (tx + ty) % 2 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
          g.fillRect(x0, y0, 128, 128);
          g.strokeStyle = "rgba(255,255,255,0.035)";
          g.lineWidth = 1;
          for (let k = 2; k < 128; k += 4) {
            g.beginPath();
            if ((tx + ty) % 2) {
              g.moveTo(x0 + k, y0);
              g.lineTo(x0 + k, y0 + 128);
            } else {
              g.moveTo(x0, y0 + k);
              g.lineTo(x0 + 128, y0 + k);
            }
            g.stroke();
          }
          g.fillStyle = "rgba(0,0,0,0.35)";
          g.fillRect(x0, y0, 128, 1.5);
          g.fillRect(x0, y0, 1.5, 128);
        }
      }
      // Flecks.
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.12)";
        g.fillRect(rand() * 256, rand() * 256, 1.5, 1.5);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  }, [rx, ry]);
}

/** The tournament banner: the event's name big, team-colour slashes and a bracket either side. */
export function useBannerTexture(title: string, accent: string, signal: string): THREE.CanvasTexture {
  return useTexture(
    () =>
      paint(1024, 300, (g) => {
        const W = 1024;
        const H = 300;
        const bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, "#1A2250");
        bg.addColorStop(1, "#0A0E24");
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
        // Slashes at both ends.
        for (let k = 0; k < 3; k++) {
          g.globalAlpha = 0.95 - k * 0.3;
          g.fillStyle = accent;
          const x = 30 + k * 52;
          g.beginPath();
          g.moveTo(x, H);
          g.lineTo(x + 30, H);
          g.lineTo(x + 120, 0);
          g.lineTo(x + 90, 0);
          g.closePath();
          g.fill();
          const xr = W - 30 - k * 52;
          g.beginPath();
          g.moveTo(xr, H);
          g.lineTo(xr - 30, H);
          g.lineTo(xr - 120, 0);
          g.lineTo(xr - 90, 0);
          g.closePath();
          g.fill();
        }
        g.globalAlpha = 1;
        // A small bracket either side of the title.
        g.strokeStyle = signal;
        g.lineWidth = 6;
        g.lineCap = "round";
        const bracket = (x: number, dir: 1 | -1) => {
          g.beginPath();
          for (const y of [86, 136, 166, 216]) {
            g.moveTo(x, y);
            g.lineTo(x + dir * 34, y);
          }
          g.moveTo(x + dir * 34, 86);
          g.lineTo(x + dir * 34, 136);
          g.moveTo(x + dir * 34, 166);
          g.lineTo(x + dir * 34, 216);
          g.moveTo(x + dir * 34, 111);
          g.lineTo(x + dir * 62, 111);
          g.moveTo(x + dir * 34, 191);
          g.lineTo(x + dir * 62, 191);
          g.moveTo(x + dir * 62, 111);
          g.lineTo(x + dir * 62, 191);
          g.moveTo(x + dir * 62, 151);
          g.lineTo(x + dir * 84, 151);
          g.stroke();
        };
        bracket(214, 1);
        bracket(W - 214, -1);
        // The title.
        g.fillStyle = "#FFFFFF";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "italic 900 132px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
        g.fillText(title.toUpperCase(), W / 2, H * 0.46, W * 0.5);
        g.fillStyle = accent;
        g.fillRect(W / 2 - 150, H * 0.76, 300, 12);
        g.strokeStyle = "rgba(255,255,255,0.18)";
        g.lineWidth = 6;
        g.strokeRect(3, 3, W - 6, H - 6);
      }),
    [title, accent, signal]
  );
}

/** A soft round glow, white in the middle and gone at the edge. */
export function useGlowTexture(): THREE.CanvasTexture {
  return useTexture(
    () =>
      paint(64, 64, (g) => {
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, "rgba(255,255,255,1)");
        r.addColorStop(0.35, "rgba(255,255,255,0.45)");
        r.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
      }),
    []
  );
}

/** Dashes along a tube (its length runs along u): for a ping that didn't get through. */
export function useDashTexture(repeat: number): THREE.CanvasTexture {
  return useTexture(() => {
    const t = paint(
      64,
      4,
      (g) => {
        g.fillStyle = "#000000";
        g.fillRect(0, 0, 64, 4);
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, 38, 4);
      },
      false
    );
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, repeat), 1);
    return t;
  }, [repeat]);
}
