// The picture pieces lessons can use: "at a glance" tiles, flows, a hub
// (one thing in the middle of many), side-by-side comparisons, key-term cards,
// a tick-off checklist and a recap card. Each is written as a small fenced
// block of plain lines (see markdown.tsx), so the lesson engine and lesson
// authors can both write them, and a half-streamed block still draws.
//
// Colors come from the --md-* variables, so the same pieces work on the light
// course page and the dark presenter screen.

import { Fragment, type CSSProperties } from "react";
import {
  AppWindow,
  ArrowDown,
  ArrowRight,
  Ambulance,
  BatteryMedium,
  Bell,
  BookOpen,
  Brain,
  Bug,
  Building2,
  Camera,
  Car,
  Check,
  ChefHat,
  CircleDot,
  CircleHelp,
  Clock,
  Calendar,
  Cloud,
  Code,
  Cpu,
  CreditCard,
  Database,
  DollarSign,
  Download,
  Dumbbell,
  Eye,
  File,
  Fingerprint,
  Flame,
  Folder,
  Gamepad2,
  Globe,
  Hammer,
  Hand,
  HardDrive,
  Headphones,
  Heart,
  House,
  Image as ImageIcon,
  Inbox,
  Key,
  Keyboard,
  Landmark,
  Laptop,
  Lightbulb,
  Link as LinkIcon,
  Lock,
  LockOpen,
  Mail,
  MapPin,
  MemoryStick,
  MessageCircle,
  Mic,
  Monitor,
  Mouse,
  Music,
  Network,
  Package,
  PiggyBank,
  Plug,
  Power,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Router,
  Satellite,
  School,
  Scissors,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Signal,
  Siren,
  Smartphone,
  Sparkles,
  Speaker,
  Star,
  Stethoscope,
  Terminal,
  Trash2,
  TriangleAlert,
  Trophy,
  Truck,
  Tv,
  Upload,
  User,
  Users,
  Utensils,
  Video,
  Wifi,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { LessonIconName } from "@/lib/network/lesson-icons";
import { inline } from "@/components/network/markdown-inline";

const ICONS: Record<LessonIconName, LucideIcon> = {
  phone: Smartphone,
  laptop: Laptop,
  computer: Monitor,
  screen: Monitor,
  tv: Tv,
  keyboard: Keyboard,
  mouse: Mouse,
  camera: Camera,
  speaker: Speaker,
  headphones: Headphones,
  mic: Mic,
  printer: Printer,
  battery: BatteryMedium,
  power: Power,
  plug: Plug,
  chip: Cpu,
  memory: MemoryStick,
  storage: HardDrive,
  router: Router,
  wifi: Wifi,
  internet: Globe,
  cloud: Cloud,
  server: Server,
  database: Database,
  network: Network,
  signal: Signal,
  satellite: Satellite,
  link: LinkIcon,
  lock: Lock,
  unlock: LockOpen,
  key: Key,
  shield: Shield,
  "shield-check": ShieldCheck,
  danger: ShieldAlert,
  warning: TriangleAlert,
  bug: Bug,
  fingerprint: Fingerprint,
  eye: Eye,
  app: AppWindow,
  update: RefreshCw,
  download: Download,
  upload: Upload,
  code: Code,
  terminal: Terminal,
  qr: QrCode,
  file: File,
  folder: Folder,
  image: ImageIcon,
  video: Video,
  trash: Trash2,
  search: Search,
  settings: Settings,
  email: Mail,
  inbox: Inbox,
  send: Send,
  message: MessageCircle,
  bell: Bell,
  person: User,
  people: Users,
  home: House,
  school: School,
  building: Building2,
  bank: Landmark,
  map: MapPin,
  money: DollarSign,
  card: CreditCard,
  cart: ShoppingCart,
  receipt: Receipt,
  savings: PiggyBank,
  clock: Clock,
  calendar: Calendar,
  check: Check,
  x: X,
  question: CircleHelp,
  idea: Lightbulb,
  brain: Brain,
  book: BookOpen,
  star: Star,
  heart: Heart,
  sparkle: Sparkles,
  zap: Zap,
  hand: Hand,
  package: Package,
  music: Music,
  game: Gamepad2,
  trophy: Trophy,
  fitness: Dumbbell,
  car: Car,
  truck: Truck,
  wrench: Wrench,
  hammer: Hammer,
  medical: Stethoscope,
  ambulance: Ambulance,
  siren: Siren,
  fire: Flame,
  kitchen: ChefHat,
  food: Utensils,
  scissors: Scissors,
};

export type IconItem = { icon?: LessonIconName; label: string };

const ACCENT = "var(--md-accent, var(--org-accent, #F2A93B))";
const tint = (color: string, pct: number): string => `color-mix(in srgb, ${color} ${pct}%, var(--md-box, #FFFFFF))`;

const box: CSSProperties = { background: "var(--md-box, #FFFFFF)", borderColor: "var(--md-line, #D5DBEA)" };
const soft: CSSProperties = { background: "var(--md-soft, #F0F3FA)" };

/** An icon in a soft accent circle. Decorative: the label beside it carries the meaning. */
export function LessonIcon({ name, size = 44 }: { name?: LessonIconName; size?: number }) {
  const Icon = (name && ICONS[name]) || CircleDot;
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full text-[var(--md-strong,#0F1E45)]"
      style={{ width: size, height: size, background: tint(ACCENT, 26) }}
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={1.9} />
    </span>
  );
}

/** "At a glance": the lesson's big ideas as three or four icon tiles. */
export function Glance({ items }: { items: IconItem[] }) {
  return (
    <section aria-label="At a glance" className="rounded-2xl p-4 sm:p-5" style={soft}>
      <p className="mb-3 text-[14px] font-bold text-[var(--md-strong,#0F1E45)]">At a glance</p>
      <ul className={`grid gap-3 ${items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl border p-3 sm:flex-col sm:items-start" style={box}>
            <LessonIcon name={item.icon} />
            <span className="text-[15px] font-semibold leading-snug text-[var(--md-strong,#0F1E45)]">{inline(item.label)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Things that happen in order. Left to right on wide screens, top to bottom on phones. */
export function Flow({ chains, caption }: { chains: IconItem[][]; caption?: string }) {
  const withIcons = chains.some((c) => c.some((n) => n.icon));
  return (
    <figure className="space-y-4 rounded-2xl p-4 sm:p-5" style={soft}>
      {caption && <figcaption className="text-[14px] font-bold text-[var(--md-strong,#0F1E45)]">{inline(caption)}</figcaption>}
      {chains.map((chain, c) => (
        <ol
          key={c}
          className={`flex flex-col items-stretch gap-1.5 sm:flex-row sm:items-center ${chain.length <= 4 ? "sm:flex-nowrap" : "sm:flex-wrap lg:flex-nowrap"}`}
        >
          {chain.map((node, n) => (
            <Fragment key={n}>
              {n > 0 && (
                <li aria-hidden className="flex shrink-0 justify-center text-[var(--md-muted,#5B6785)] sm:block">
                  <ArrowDown className="h-4 w-4 sm:hidden" />
                  <ArrowRight className="hidden h-4 w-4 sm:block" />
                </li>
              )}
              <li
                className={`flex min-w-0 items-center gap-3 self-stretch rounded-xl border px-3 py-2.5 ${chain.length <= 4 ? "sm:flex-1" : "lg:flex-1"} ${withIcons ? "sm:flex-col sm:justify-center sm:text-center" : ""}`}
                style={box}
              >
                {n > 0 && <span className="sr-only">then </span>}
                {withIcons && <LessonIcon name={node.icon} size={40} />}
                <span className="text-[15px] font-semibold leading-snug text-[var(--md-strong,#0F1E45)]">{inline(node.label)}</span>
              </li>
            </Fragment>
          ))}
        </ol>
      ))}
    </figure>
  );
}

/** One thing in the middle that many others connect to. */
export function Hub({ center, spokes }: { center: IconItem; spokes: IconItem[] }) {
  const half = Math.ceil(spokes.length / 2);
  const sides = [spokes.slice(0, half), spokes.slice(half)];
  const plain = center.label.replace(/\*/g, "");
  const spoke = (s: IconItem, i: number, side: "left" | "right") => (
    <li key={i} className={`flex items-center gap-2 ${side === "left" ? "sm:flex-row-reverse" : ""}`}>
      <span aria-hidden className="hidden h-0.5 w-6 shrink-0 sm:block" style={{ background: ACCENT }} />
      <span className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 py-2 ${side === "left" ? "sm:flex-row-reverse sm:text-right" : ""}`} style={box}>
        <LessonIcon name={s.icon} size={34} />
        <span className="text-[15px] font-medium leading-snug text-[var(--md-strong,#0F1E45)]">{inline(s.label)}</span>
      </span>
    </li>
  );
  return (
    <figure className="rounded-2xl p-4 sm:p-5" style={soft}>
      <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div
          className="order-first flex flex-col items-center gap-2 rounded-2xl border-2 px-4 py-4 text-center sm:order-none sm:col-start-2 sm:row-start-1 sm:w-44"
          style={{ background: tint(ACCENT, 16), borderColor: ACCENT }}
        >
          <LessonIcon name={center.icon} size={52} />
          <p className="text-[16px] font-bold leading-snug text-[var(--md-strong,#0F1E45)]">{inline(center.label)}</p>
        </div>
        <ul aria-label={`Connected to ${plain}`} className="grid grid-cols-2 gap-2 sm:col-start-1 sm:row-start-1 sm:grid-cols-1">
          {sides[0].map((s, i) => spoke(s, i, "left"))}
        </ul>
        {sides[1].length > 0 && (
          <ul aria-label={`Also connected to ${plain}`} className="grid grid-cols-2 gap-2 sm:col-start-3 sm:row-start-1 sm:grid-cols-1">
            {sides[1].map((s, i) => spoke(s, i, "right"))}
          </ul>
        )}
      </div>
    </figure>
  );
}

/** Two (or three) things side by side, row by row. */
export function Compare({ head, rows }: { head: IconItem[]; rows: string[][] }) {
  const colTint = (j: number) => (j === head.length - 1 ? tint(ACCENT, 14) : "var(--md-box, #FFFFFF)");
  return (
    <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "var(--md-line, #D5DBEA)" }}>
      <table className="w-full table-fixed border-collapse text-left text-[15px]">
        <thead>
          <tr>
            {head.map((h, j) => (
              <th
                key={j}
                scope="col"
                className="px-3 py-3 align-bottom sm:px-4"
                style={{ background: j === head.length - 1 ? tint(ACCENT, 34) : "var(--md-soft, #F0F3FA)" }}
              >
                <span className="flex items-center gap-2.5 font-bold text-[var(--md-strong,#0F1E45)]">
                  {h.icon && <LessonIcon name={h.icon} size={34} />}
                  {inline(h.label)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t" style={{ borderColor: "var(--md-line, #D5DBEA)" }}>
              {head.map((_, j) => (
                <td key={j} className="px-3 py-3 align-top leading-snug sm:px-4" style={{ background: colTint(j) }}>
                  {inline(row[j] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Key words, each with an icon and a plain definition. */
export function Terms({ items }: { items: (IconItem & { meaning: string })[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map((t, i) => (
        <div key={i} className="flex gap-3 rounded-xl border p-4" style={box}>
          <LessonIcon name={t.icon} size={40} />
          <div className="min-w-0">
            <dt className="text-[16px] font-bold text-[var(--md-strong,#0F1E45)]">{inline(t.label)}</dt>
            <dd className="mt-0.5 text-[15px] leading-snug">{inline(t.meaning)}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/** Steps the learner does, each with a box to tick off. The ticks aren't saved. */
export function Checklist({ items }: { items: IconItem[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((s, i) => (
        <li key={i}>
          <label
            className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-opacity has-[:checked]:opacity-70"
            style={box}
          >
            <span
              aria-hidden
              className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-[var(--md-strong,#0F1E45)]"
              style={{ background: tint(ACCENT, 34) }}
            >
              {i + 1}
            </span>
            {s.icon && (
              <span className="hidden sm:inline-flex">
                <LessonIcon name={s.icon} size={30} />
              </span>
            )}
            <span className="min-w-0 flex-1 pt-0.5 text-[16px] leading-snug">{inline(s.label)}</span>
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 cursor-pointer"
              style={{ accentColor: "var(--md-strong, #0F1E45)" }}
              aria-label={`Done: step ${i + 1}`}
            />
          </label>
        </li>
      ))}
    </ol>
  );
}

/** "Remember this": the lesson's takeaways on one card. */
export function Recap({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-2xl border-l-4 p-5" style={{ borderColor: ACCENT, background: tint(ACCENT, 12) }}>
      <h3 className="mb-3 flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--md-strong,#0F1E45)]">
        <Star aria-hidden className="h-5 w-5" strokeWidth={2.2} />
        {inline(title)}
      </h3>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5">
            <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-[var(--md-strong,#0F1E45)]" strokeWidth={3} />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
