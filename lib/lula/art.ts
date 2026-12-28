// The museum's art wing. Every piece is made by math, drawn by code we wrote,
// and has one knob to turn, so looking closer means making your own version.

export interface Piece {
  id: string;
  title: string;
  /** What you're looking at, and how it's made. */
  story: string;
  think: string;
  knob: { name: string; min: number; max: number; step: number; start: number };
  draw: (g: CanvasRenderingContext2D, s: number, k: number) => void;
}
const TAU = Math.PI * 2;
const fill = (g: CanvasRenderingContext2D, s: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, s, s);
};
/** The same "random" numbers each time, so a piece always looks like itself. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export const ART: Piece[] = [
  {
    id: "sunflower", title: "One angle, 600 seeds", knob: { name: "Angle", min: 130, max: 145, step: 0.1, start: 137.5 },
    story: "Each dot is turned the same amount from the one before it, then moved out a little. At about 137.5 degrees, no seed hides behind another. Real sunflowers pack their seeds this way.",
    think: "Move the angle by half a degree. Why do you think plants landed on this one?",
    draw(g, s, k) {
      fill(g, s, "#0F1E45");
      for (let i = 1; i < 600; i++) {
        const [r, a] = [Math.sqrt(i) * s * 0.0188, (i * k * Math.PI) / 180];
        g.fillStyle = i < 160 ? "#7A3E18" : i < 380 ? "#F2A93B" : "#FFD562";
        g.beginPath();
        g.arc(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, s * (0.0045 + i * 0.000011), 0, TAU);
        g.fill();
      }
    },
  },
  {
    id: "tree", title: "A tree from one rule", knob: { name: "Bend", min: 8, max: 60, step: 1, start: 26 },
    story: "Draw a branch. At the end, draw two smaller branches, bent left and right. Do the same thing to each of those, ten times. Nobody drew this tree. They wrote one rule.",
    think: "Where else do you see a small shape that looks like the big one?",
    draw(g, s, k) {
      fill(g, s, "#FBE3CF");
      g.lineCap = "round";
      const grow = (x: number, y: number, a: number, len: number, n: number) => {
        const [u, v] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
        g.strokeStyle = n > 3 ? "#4A2A3A" : n > 1 ? "#C4415A" : "#FF8FA3";
        g.lineWidth = s * 0.0022 * n ** 1.25;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(u, v);
        g.stroke();
        if (n <= 1) return;
        const b = (k * Math.PI) / 180;
        grow(u, v, a - b, len * 0.76, n - 1);
        grow(u, v, a + b * 0.82, len * 0.73, n - 1);
      };
      grow(s / 2, s * 0.94, -Math.PI / 2, s * 0.22, 10);
    },
  },
  {
    id: "wheels", title: "A wheel inside a wheel", knob: { name: "Small wheel", min: 21, max: 95, step: 1, start: 63 },
    story: "Roll a small wheel around the inside of a big one with a pen stuck through it. The line comes back to where it began when the two sizes line up, and those numbers decide how many petals you get.",
    think: "Find a number that makes a star with only a few points. What does it share with 105?",
    draw(g, s, k) {
      fill(g, s, "#19A78E");
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      const [R, r, d] = [105, k, k * 0.78];
      const turns = r / gcd(R, r);
      const scale = (s * 0.44) / (R - r + d);
      g.strokeStyle = "#FFF6DC";
      g.lineWidth = s * 0.0042;
      g.beginPath();
      const n = turns * 240;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * TAU * turns;
        const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
        const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
        g[i ? "lineTo" : "moveTo"](s / 2 + x * scale, s / 2 + y * scale);
      }
      g.stroke();
    },
  },
  {
    id: "quilt", title: "Sixteen squares, folded", knob: { name: "Pattern", min: 1, max: 24, step: 1, start: 7 },
    story: "Quilters have done this by hand for hundreds of years: design one small corner, then flip it over and over until it fills a blanket. This one flips a corner four ways, so all four sides always match.",
    think: "If you only had scraps of two colors, what corner would you design?",
    draw(g, s, k) {
      const r = dice(k * 7919 + 13);
      const colors = [["#FF6B4A", "#0F1E45"], ["#FFC93C", "#7A2036"], ["#6F9BFF", "#FFF6DC"]][Math.floor(r() * 3)];
      fill(g, s, "#FFF6DC");
      const n = 4;
      const cells = Array.from({ length: 16 }, () => ({ turn: Math.floor(r() * 4), c: r() < 0.55 ? colors[0] : colors[1], kind: r() }));
      const c = s / 16;
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const [bx, by] = [x % 8, y % 8];
          const [mx, my] = [bx < n ? bx : 7 - bx, by < n ? by : 7 - by];
          const q = cells[my * n + mx];
          if (q.kind > 0.88) continue;
          g.save();
          g.translate((x + 0.5) * c, (y + 0.5) * c);
          g.scale(bx < n ? 1 : -1, by < n ? 1 : -1);
          g.rotate((q.turn * Math.PI) / 2);
          g.fillStyle = q.c;
          g.beginPath();
          if (q.kind < 0.3) g.rect(-c / 2, -c / 2, c, c);
          else {
            g.moveTo(-c / 2, -c / 2);
            g.lineTo(c / 2, -c / 2);
            g.lineTo(-c / 2, c / 2);
          }
          g.fill();
          g.restore();
        }
    },
  },
  {
    id: "ripples", title: "Two stones in a pond", knob: { name: "How far apart", min: 0, max: 60, step: 1, start: 26 },
    story: "Two sets of waves meet. Where two high spots land together, it's bright. Where a high spot meets a low one, they cancel and it goes dark. Noise-canceling headphones use the same trick with sound.",
    think: "Slide the stones together. What happens to the dark lines, and why?",
    draw(g, s, k) {
      const n = 200;
      const im = g.createImageData(n, n);
      const [a, b] = [n / 2 - (k * n) / 200, n / 2 + (k * n) / 200];
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const v = (Math.sin(Math.hypot(x - a, y - n / 2) * 0.62) + Math.sin(Math.hypot(x - b, y - n / 2) * 0.62) + 2) / 4;
          const i = (y * n + x) * 4;
          im.data[i] = 14 + v * v * 190;
          im.data[i + 1] = 30 + v * 215;
          im.data[i + 2] = 92 + v * 150;
          im.data[i + 3] = 255;
        }
      const c = document.createElement("canvas");
      c.width = c.height = n;
      c.getContext("2d")!.putImageData(im, 0, 0);
      g.drawImage(c, 0, 0, s, s);
    },
  },
  {
    id: "chaos", title: "Order from guessing", knob: { name: "Corners", min: 3, max: 6, step: 1, start: 3 },
    story: "Start anywhere. Pick a corner at random and jump part of the way there. Put a dot. Do it 20,000 times. Every choice is a coin flip, and this shows up anyway.",
    think: "What else looks random up close and turns into a pattern when you step back?",
    draw(g, s, k) {
      fill(g, s, "#1C1240");
      const r = dice(4242);
      const pts = Array.from({ length: k }, (_, i) => [s / 2 + Math.sin((i / k) * TAU + (k === 4 ? Math.PI / 4 : 0)) * s * 0.46, s * (k === 3 ? 0.58 : 0.5) - Math.cos((i / k) * TAU + (k === 4 ? Math.PI / 4 : 0)) * s * 0.46]);
      const jump = [0, 0, 0, 0.5, 0.58, 0.618, 0.667][k];
      let [x, y] = [s / 2, s / 2];
      const colors = ["#FFC93C", "#FF6B4A", "#5CF2D6", "#FF8FC0", "#8EC5FF", "#FFFFFF"];
      for (let i = 0; i < 20000; i++) {
        const c = Math.floor(r() * k);
        [x, y] = [x + (pts[c][0] - x) * jump, y + (pts[c][1] - y) * jump];
        g.fillStyle = colors[c];
        g.fillRect(x, y, s * 0.0036, s * 0.0036);
      }
    },
  },
  {
    id: "beat", title: "Three against four", knob: { name: "Second beat", min: 2, max: 9, step: 1, start: 4 },
    story: "The inside shape claps three times while the outside shape claps four. They only land together at the top. Drummers in West Africa, and everybody who learned from them, have built music on beats like this for generations.",
    think: "Tap three with one hand and four with the other. Where do your hands meet?",
    draw(g, s, k) {
      fill(g, s, "#FF6B4A");
      const ring = (n: number, r: number, line: string, dot: string) => {
        g.strokeStyle = line;
        g.lineWidth = s * 0.012;
        g.beginPath();
        g.arc(s / 2, s / 2, r, 0, TAU);
        g.stroke();
        const at = (i: number) => [s / 2 + Math.sin((i / n) * TAU) * r, s / 2 - Math.cos((i / n) * TAU) * r] as const;
        g.lineWidth = s * 0.02;
        g.beginPath();
        for (let i = 0; i <= n; i++) g[i ? "lineTo" : "moveTo"](...at(i));
        g.closePath();
        g.stroke();
        for (let i = 0; i < n; i++) {
          g.fillStyle = i ? dot : "#0F1E45";
          g.beginPath();
          g.arc(...at(i), s * 0.034, 0, TAU);
          g.fill();
        }
      };
      ring(k, s * 0.4, "#FFF6DC", "#FFFFFF");
      ring(3, s * 0.22, "#FFC93C", "#FFE79A");
    },
  },
  {
    id: "islands", title: "A map of nowhere", knob: { name: "Place", min: 1, max: 40, step: 1, start: 12 },
    story: "The computer makes smooth hills by adding big bumps, medium bumps and small ones. Low spots get painted as water, high spots as snow. Games build whole worlds like this, including the ground at the Outpost.",
    think: "Where would you put a town on this map? What made you pick there?",
    draw(g, s, k) {
      const n = 180;
      const r = dice(k * 104729 + 7);
      const grid = Array.from({ length: 4 }, () => Array.from({ length: 40 * 40 }, r));
      const at = (o: number, x: number, y: number) => {
        const [a, b] = [Math.floor(x), Math.floor(y)];
        const ease = (t: number) => t * t * (3 - 2 * t);
        const [u, v] = [ease(x - a), ease(y - b)];
        const p = (i: number, j: number) => grid[o][((b + j) % 40) * 40 + ((a + i) % 40)];
        return (p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v;
      };
      const im = g.createImageData(n, n);
      const paint = [[0.4, [24, 74, 140]], [0.48, [52, 140, 190]], [0.52, [240, 214, 160]], [0.63, [104, 170, 92]], [0.73, [58, 120, 74]], [0.8, [130, 118, 110]], [2, [246, 248, 252]]] as const;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const h = at(0, x / 45, y / 45) * 0.55 + at(1, x / 20, y / 20) * 0.27 + at(2, x / 9, y / 9) * 0.12 + at(3, x / 5, y / 5) * 0.06;
          const c = paint.find(([top]) => h < top)![1];
          const i = (y * n + x) * 4;
          [im.data[i], im.data[i + 1], im.data[i + 2], im.data[i + 3]] = [c[0], c[1], c[2], 255];
        }
      const c = document.createElement("canvas");
      c.width = c.height = n;
      c.getContext("2d")!.putImageData(im, 0, 0);
      g.drawImage(c, 0, 0, s, s);
    },
  },
];
