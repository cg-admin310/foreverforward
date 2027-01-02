"use client";

// The Reward Center from Forever Forward's side: orders to pack, reports to
// read, what's on the shelves, and the partners who donate it.

import { CutOff } from "@/components/admin/record-page";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCodes, answerReport, cancelOrder, finishOrder, finishRewardPhoto, moveStock, savePartner, saveReward, sendOrder, startRewardPhoto, type DeskOrder, type DeskPartner, type DeskReward, type RewardDesk } from "@/lib/actions/lula-reward-desk";
import { WARDROBE, type Slot } from "@/lib/lula/catalog";
import { KINDS, REPORT_REPLIES, STAGES, type Kind, type Stage } from "@/lib/lula/rewards";
import { SCHOOLS, schoolInfo, type School } from "@/lib/lula/school";
import { MAX_PHOTO } from "@/lib/lula/tutor-style";
import { CREDIT_NAMES } from "@/lib/lula/wallet";
import { Gifts } from "./gifts";
import { Inventory, isLow } from "./inventory";

const card = "rounded-xl border border-[#CBD2E3] bg-white p-5 ff-light";
const pick = "mt-1 block h-10 w-full rounded-md border border-[#CBD2E3] bg-white px-3 text-sm";
const area = "mt-1 block w-full rounded-md border border-[#CBD2E3] bg-white px-3 py-2 text-sm";
const muted = "text-sm text-[var(--ff-muted)]";
type Act = (go: () => Promise<{ success: true } | { success: false; error: string }>, done: string) => Promise<boolean>;
interface Shared {
  act: Act;
  busy: boolean;
}
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

function Section({ id, title, about, children }: { id?: string; title: string; about?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-lg font-semibold">{title}</h2>
      {about && <p className={`mt-0.5 max-w-2xl ${muted}`}>{about}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

const STATE: Record<DeskOrder["status"], string> = { asked: "Waiting on the parent", yes: "Pack it", sent: "Sent", done: "Done", no: "Called off" };
function OrderRow({ o, act, busy }: { o: DeskOrder } & Shared) {
  const [note, setNote] = useState("");
  return (
    <div className={card}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-semibold">
            {o.title}
            {o.size && `, size ${o.size}`} <span className="font-normal text-[var(--ff-muted)]">for {o.kid}, {schoolInfo(o.school).name.toLowerCase()}</span>
          </p>
          <p className={muted}>
            Order {o.number}, {day(o.at)}. {o.points.toLocaleString("en-US")} points. {o.status === "yes" ? (o.how === "ship" ? "Ship it" : o.how === "digital" ? "Digital, and no code was on hand" : "They'll pick it up at an event") : o.status === "sent" ? (o.how === "ship" ? "Shipped" : "Ready to pick up") : STATE[o.status]}
          </p>
          {o.earned.length > 0 && <p className={muted}>Earned so far: {o.earned.map((e) => `${e.points.toLocaleString("en-US")} from ${e.from === "self" ? "games and lessons on their own" : CREDIT_NAMES[e.from].toLowerCase()}`).join(", ")}</p>}
          {o.ship_to && <p className="mt-2 whitespace-pre-line text-sm">{o.ship_to}</p>}
          {o.note && <p className="mt-2 text-sm">You wrote: {o.note}</p>}
        </div>
        {o.status === "sent" && (
          <Button disabled={busy} onClick={() => act(() => finishOrder(o.id), "Done. The address is erased.")}>
            They have it
          </Button>
        )}
      </div>
      {o.status === "yes" && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-64 flex-1 text-sm font-medium">
            {o.how === "ship" ? "Tracking, or anything they should know" : o.how === "digital" ? "The ticket or code. It goes to the parent" : "Where and when to pick it up"}
            <Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="mt-1" />
          </label>
          <Button disabled={busy || (o.how !== "ship" && note.trim().length < 5)} onClick={() => act(() => sendOrder(o.id, note), "Marked sent. We emailed their parent.")}>
            {o.how === "ship" ? "It shipped" : o.how === "digital" ? "Email it" : "It's ready"}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => window.confirm("Call this off? The points go back to the kid.") && act(() => cancelOrder(o.id), "Called off.")}>
            Call it off
          </Button>
        </div>
      )}
    </div>
  );
}

const NEW: Draft = { id: null, title: "", about: "", kind: "clothes", points: 1000, schools: ["elementary", "middle", "high"], partner_id: null, wear: "", per_kid: 1, ships: true, pickup: true, digital: false, low_at: 3, bin: "", value_cents: 0, status: "draft" };
type Draft = Omit<DeskReward, "photo" | "stock" | "aside" | "out" | "id"> & { id: string | null };
const WEARS = (["top", "bottom", "shoes", "extra"] as Slot[]).flatMap((s) => WARDROBE[s].map((w, i) => ({ id: `${s}:${i}`, name: w.name })).filter((_, i) => s !== "extra" || i > 0));
function RewardForm({ from, partners, onDone, act, busy }: { from: Draft; partners: DeskPartner[]; onDone: () => void } & Shared) {
  const [d, setD] = useState<Draft>(from);
  const set = (x: Partial<Draft>) => setD({ ...d, ...x });
  return (
    <form method="post"
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const { id, title, about, kind, points, schools, partner_id, wear, per_kid, ships, pickup, digital, low_at, bin, value_cents, status } = d;
        if (await act(() => saveReward({ id, title, about, kind, points, schools, partner_id, wear, per_kid, ships, pickup, digital, low_at, bin, value_cents, status }), "Saved.")) onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          What it is
          <Input required maxLength={80} value={d.title} onChange={(e) => set({ title: e.target.value })} className="mt-1" />
        </label>
        <label className="text-sm font-medium">
          Donated by
          <select value={d.partner_id ?? ""} onChange={(e) => set({ partner_id: e.target.value || null })} className={pick}>
            <option value="">Nobody listed</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          About it (kids read this)
          <textarea rows={2} maxLength={400} value={d.about} onChange={(e) => set({ about: e.target.value })} className={area} />
        </label>
        <label className="text-sm font-medium">
          Points
          <Input type="number" min={1} max={100000} value={d.points || ""} onChange={(e) => set({ points: Number(e.target.value) })} className="mt-1" />
        </label>
        <label className="text-sm font-medium">
          Most one kid can get
          <Input type="number" min={1} max={20} value={d.per_kid || ""} onChange={(e) => set({ per_kid: Number(e.target.value) })} className="mt-1" />
        </label>
        <label className="text-sm font-medium">
          Kind
          <select value={d.kind} onChange={(e) => set({ kind: e.target.value as Kind })} className={pick}>
            {Object.entries(KINDS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Same thing in the game&apos;s mall
          <select value={d.wear} onChange={(e) => set({ wear: e.target.value })} className={pick}>
            <option value="">None</option>
            {WEARS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Where it&apos;s kept
          <Input maxLength={40} value={d.bin} onChange={(e) => set({ bin: e.target.value })} className="mt-1" />
        </label>
        <label className="text-sm font-medium">
          Warn us when there are this many left
          <Input type="number" min={0} max={1000} value={d.low_at} onChange={(e) => set({ low_at: Number(e.target.value) })} className="mt-1" />
        </label>
        <label className="text-sm font-medium">
          What one is worth, in dollars (only staff see this)
          <Input type="number" min={0} step="0.01" value={d.value_cents / 100 || ""} onChange={(e) => set({ value_cents: Math.round(Number(e.target.value) * 100) })} className="mt-1" />
        </label>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {SCHOOLS.map((s) => (
          <label key={s.id} className="flex items-center gap-2">
            <input type="checkbox" checked={d.schools.includes(s.id)} onChange={(e) => set({ schools: e.target.checked ? [...d.schools, s.id] : d.schools.filter((x: School) => x !== s.id) })} /> {s.name}
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={d.ships} disabled={d.digital} onChange={(e) => set({ ships: e.target.checked })} /> We can ship it
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={d.pickup} disabled={d.digital} onChange={(e) => set({ pickup: e.target.checked })} /> Pick up at an event
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={d.digital} onChange={(e) => set({ digital: e.target.checked, ships: !e.target.checked, pickup: !e.target.checked })} /> Digital: emailed to the parent
        </label>
      </div>
      <label className="block max-w-xs text-sm font-medium">
        Kids can see it
        <select value={d.status} onChange={(e) => set({ status: e.target.value as DeskReward["status"] })} className={pick}>
          <option value="draft">Not yet</option>
          <option value="open">Yes, while some are in stock</option>
          <option value="closed">No, it&apos;s retired</option>
        </select>
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function CodesForm({ r, act, busy }: { r: DeskReward } & Shared) {
  const [codes, setCodes] = useState("");
  const [why, setWhy] = useState("donated");
  return (
    <form method="post"
      className="mt-3 space-y-3 border-t border-[#E3E8F3] pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act(() => addCodes({ reward: r.id, codes, why, partner: why === "donated" ? r.partner_id : null, note: "" }), "Codes added.")) setCodes("");
      }}
    >
      <label className="block text-sm font-medium">
        Tickets or codes, one to a line. Each one goes out once.
        <textarea required rows={4} value={codes} onChange={(e) => setCodes(e.target.value)} className={`${area} font-mono`} />
      </label>
      <div className="flex items-end gap-3">
        <label className="text-sm font-medium">
          Where from
          <select value={why} onChange={(e) => setWhy(e.target.value)} className={pick}>
            <option value="donated">Donated</option>
            <option value="bought">We bought them</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>
          Add codes
        </Button>
      </div>
    </form>
  );
}

function StockForm({ r, partners, act, busy }: { r: DeskReward; partners: DeskPartner[] } & Shared) {
  const [m, setM] = useState({ size: "", qty: 1, why: "donated", partner: r.partner_id ?? "", note: "" });
  return (
    <form method="post"
      className="mt-3 grid items-end gap-3 border-t border-[#E3E8F3] pt-3 sm:grid-cols-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act(() => moveStock({ reward: r.id, size: m.size, qty: m.qty, why: m.why, partner: m.why === "donated" ? m.partner || null : null, note: m.note }), "Counted.")) setM({ ...m, qty: 1, note: "" });
      }}
    >
      <label className="text-sm font-medium">
        Why
        <select value={m.why} onChange={(e) => setM({ ...m, why: e.target.value })} className={pick}>
          <option value="donated">A donation came in</option>
          <option value="bought">We bought some</option>
          <option value="count">Fix the count</option>
          <option value="damaged">Damaged or lost</option>
        </select>
      </label>
      <label className="text-sm font-medium">
        Size (leave empty if it has none)
        <Input value={m.size} maxLength={12} onChange={(e) => setM({ ...m, size: e.target.value })} className="mt-1" />
      </label>
      <label className="text-sm font-medium">
        How many{(m.why === "count" || m.why === "damaged") && " (minus takes some off)"}
        <Input type="number" value={m.qty || ""} onChange={(e) => setM({ ...m, qty: Number(e.target.value) })} className="mt-1" />
      </label>
      {m.why === "donated" && (
        <label className="text-sm font-medium">
          From
          <select value={m.partner} onChange={(e) => setM({ ...m, partner: e.target.value })} className={pick}>
            <option value="">Nobody listed</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="text-sm font-medium">
        Note (value, receipt, who dropped it off)
        <Input value={m.note} maxLength={300} onChange={(e) => setM({ ...m, note: e.target.value })} className="mt-1" />
      </label>
      <Button type="submit" disabled={busy}>
        Update the shelf
      </Button>
    </form>
  );
}

function RewardRow({ r, partners, act, busy }: { r: DeskReward; partners: DeskPartner[] } & Shared) {
  const [open, setOpen] = useState<"edit" | "stock" | null>(null);
  const left = r.stock.reduce((n, s) => n + s.qty, 0);
  async function photo(file: File) {
    if (file.size > MAX_PHOTO) return void toast.error("Use a photo under 5 MB.");
    await act(async () => {
      const s = await startRewardPhoto(r.id, file.type);
      if (!s.success) return s;
      const up = await fetch(s.data.url, { method: "PUT", body: file, headers: { "Content-Type": file.type } }).catch(() => null);
      return up?.ok ? finishRewardPhoto(r.id, s.data.path) : { success: false, error: "That photo didn't upload." };
    }, "Photo added.");
  }
  if (open === "edit") return <RewardForm from={r} partners={partners} onDone={() => setOpen(null)} act={act} busy={busy} />;
  return (
    <div>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-1">
          <p className="max-w-lg text-sm">{r.about || "No description yet."}</p>
          <p className={muted}>{r.status === "open" ? (left ? "Kids can see it" : "Hidden from kids until it's restocked") : r.status === "draft" ? "Not shown to kids yet" : "Retired"}. We get warned at {r.low_at} left.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => setOpen(open === "stock" ? null : "stock")}>
            {r.digital ? "Add codes" : "Change the count"}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => setOpen("edit")}>
            Edit
          </Button>
          <label className="inline-flex cursor-pointer items-center text-sm font-semibold text-[var(--ff-secondary)] underline underline-offset-4 focus-within:outline">
            {r.photo ? "New photo" : "Add a photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && void photo(e.target.files[0])} />
          </label>
        </div>
      </div>
      {open === "stock" && (r.digital ? <CodesForm r={r} act={act} busy={busy} /> : <StockForm r={r} partners={partners} act={act} busy={busy} />)}
    </div>
  );
}

function PartnerForm({ from, onDone, act, busy }: { from: Omit<DeskPartner, "id" | "given"> & { id: string | null }; onDone: () => void } & Shared) {
  const [d, setD] = useState(from);
  return (
    <form method="post"
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act(() => savePartner({ id: d.id, name: d.name, contact: d.contact, email: d.email, stage: d.stage, note: d.note, show_name: d.show_name }), "Saved.")) onDone();
      }}
    >
      <label className="text-sm font-medium">
        Company or person
        <Input required maxLength={120} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className="mt-1" />
      </label>
      <label className="text-sm font-medium">
        Where it stands
        <select value={d.stage} onChange={(e) => setD({ ...d, stage: e.target.value as Stage })} className={pick}>
          {Object.entries(STAGES).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        Who we talk to
        <Input maxLength={120} value={d.contact} onChange={(e) => setD({ ...d, contact: e.target.value })} className="mt-1" />
      </label>
      <label className="text-sm font-medium">
        Email
        <Input type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} className="mt-1" />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Notes
        <textarea rows={2} maxLength={1000} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} className={area} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={d.show_name} onChange={(e) => setD({ ...d, show_name: e.target.checked })} /> Kids can see who it came from
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

const TABS = ["orders", "inventory", "gifts", "partners", "reports"] as const;
type Tab = (typeof TABS)[number];
const watchHash = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};

export function RewardDeskView({ d }: { d: RewardDesk }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState<"reward" | "partner" | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const act: Act = async (go, done) => {
    setBusy(true);
    const r = await go().catch(() => ({ success: false as const, error: "That didn't go through. Try again." }));
    setBusy(false);
    if (r.success) {
      toast.success(done);
      router.refresh();
    } else toast.error(r.error);
    return r.success;
  };
  const s = { act, busy };
  // The tab is in the address, so the links in our emails open the right one.
  const hash = useSyncExternalStore(watchHash, () => window.location.hash.slice(1), () => "");
  const tab: Tab = (TABS as readonly string[]).includes(hash) ? (hash as Tab) : "orders";
  const [pack, sent, asked, past] = (["yes", "sent", "asked"] as const).map((x) => d.orders.filter((o) => o.status === x)).concat([d.orders.filter((o) => o.status === "done" || o.status === "no")]);
  return (
    <div className="max-w-5xl space-y-8 text-[#0F1E45]">
      <CutOff
        lists={[
          { what: "reward orders", shown: d.orders.length, limit: 200 },
          { what: "gift offers", shown: d.offers.length, limit: 200 },
        ]}
      />
      <div>
        <Link href="/learning-network/lula" className="text-sm font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
          Back to LULA
        </Link>
        <h1 className="mt-2 text-2xl font-bold">LULA rewards</h1>
        <p className="mt-1 max-w-2xl text-[var(--ff-muted)]">
          {d.ready ? "Things companies donate, that kids trade points for. Nothing goes out until a parent or guardian says yes." : "The rewards tables aren't all in the database yet. Run migrations 039 and 045."}
        </p>
      </div>
      <nav aria-label="Rewards" className="flex flex-wrap gap-2 border-b border-[#CBD2E3] pb-3">
        {([
          ["orders", "Orders", pack.length],
          ["inventory", "Inventory", d.rewards.filter(isLow).length],
          ["gifts", "Gifts offered", d.offers.filter((o) => o.status === "new").length],
          ["partners", "Partners", 0],
          ["reports", "Book reports", d.reports.length],
        ] as const).map(([k, name, n]) => (
          <a key={k} href={`#${k}`} aria-current={tab === k ? "page" : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold ${tab === k ? "bg-[#0F1E45] text-white" : "hover:bg-[#E8EEFB]"}`}>
            {name}
            {n > 0 && <span className="rounded-full bg-[#F2A93B] px-2 text-sm font-bold text-[#0F1E45]">{n}</span>}
          </a>
        ))}
      </nav>
      {tab === "orders" && (
        <>
      <Section title="To pack" about={pack.length ? undefined : "Nothing to pack right now."}>
        {pack.map((o) => (
          <OrderRow key={o.id} o={o} {...s} />
        ))}
      </Section>
      {sent.length > 0 && (
        <Section title="On the way" about="Mark it once they have it. That erases the address.">
          {sent.map((o) => (
            <OrderRow key={o.id} o={o} {...s} />
          ))}
        </Section>
      )}
      {asked.length > 0 && (
        <Section title="Waiting on a parent">
          {asked.map((o) => (
            <OrderRow key={o.id} o={o} {...s} />
          ))}
        </Section>
      )}
      {past.length > 0 && (
        <Section title="Finished">
          <ul className={`${card} divide-y divide-[#E3E8F3] !py-2 text-sm`}>
            {past.slice(0, 50).map((o) => (
              <li key={o.id} className="flex justify-between gap-4 py-2">
                <span>
                  {o.title}
                  {o.size && `, size ${o.size}`}, for {o.kid}
                </span>
                <span className="text-[var(--ff-muted)]">{STATE[o.status]}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
        </>
      )}
      {tab === "inventory" && (
        <>
          <Section title="What we have" about="Kids see a reward once it's switched on and there's at least one free. Open a row to change it.">
            {adding === "reward" ? (
              <div className={card}>
                <RewardForm from={NEW} partners={d.partners} onDone={() => setAdding(null)} {...s} />
              </div>
            ) : (
              <Button onClick={() => setAdding("reward")}>Add a reward</Button>
            )}
            <Inventory rewards={d.rewards} row={(r) => <RewardRow r={r} partners={d.partners} {...s} />} />
          </Section>
      {d.moves.length > 0 && (
        <Section title="Stock history">
          <ul className={`${card} divide-y divide-[#E3E8F3] !py-2 text-sm`}>
            {d.moves.map((m) => (
              <li key={m.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>
                  {m.qty > 0 ? `+${m.qty}` : m.qty} {m.title}
                  {m.size && `, size ${m.size}`}
                  {m.partner && `, from ${m.partner}`}
                  {m.note && `. ${m.note}`}
                </span>
                <span className="text-[var(--ff-muted)]">{day(m.at)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
        </>
      )}
      {tab === "gifts" && (
        <Section title="Gifts offered">
          <Gifts offers={d.offers} rewards={d.rewards} {...s} />
        </Section>
      )}
      {tab === "partners" && (
      <Section title="Partners" about="Who donates, and who we've asked.">
        {adding === "partner" ? (
          <div className={card}>
            <PartnerForm from={{ id: null, name: "", contact: "", email: "", stage: "asked", note: "", show_name: true }} onDone={() => setAdding(null)} {...s} />
          </div>
        ) : (
          <Button variant="outline" onClick={() => setAdding("partner")}>
            Add a partner
          </Button>
        )}
        {d.partners.map((p) => (
          <div key={p.id} className={card}>
            {editing === p.id ? (
              <PartnerForm from={p} onDone={() => setEditing(null)} {...s} />
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    {p.name} <span className="font-normal text-[var(--ff-muted)]">({STAGES[p.stage].toLowerCase()})</span>
                  </p>
                  <p className={muted}>{[p.contact, p.email, p.given ? `${p.given} things donated` : ""].filter(Boolean).join(", ")}</p>
                  {p.note && <p className="mt-1 max-w-xl text-sm">{p.note}</p>}
                </div>
                <Button variant="outline" onClick={() => setEditing(p.id)}>
                  Edit
                </Button>
              </div>
            )}
          </div>
        ))}
      </Section>
      )}
      {tab === "reports" && (
      <Section title="Book reports to read" about={d.reports.length ? "Kids only see the reply you pick. Approving one pays 150 points." : "None waiting."}>
        {d.reports.map((r) => (
          <div key={r.id} className={card}>
            <p className="font-semibold">
              {r.book} <span className="font-normal text-[var(--ff-muted)]">by {r.author}. From {r.kid}, {schoolInfo(r.school).name.toLowerCase()}, {day(r.at)}</span>
            </p>
            {([["What happens", r.about], ["The part they picked", r.moment], ["What they think", r.think]] as const).map(([t, x]) => (
              <div key={t} className="mt-3 max-w-2xl">
                <p className="text-sm font-semibold">{t}</p>
                <p className="whitespace-pre-line">{x}</p>
              </div>
            ))}
            {[true, false].map((good) => (
              <div key={String(good)} className="mt-4">
                <p className="text-sm font-medium">{good ? "Approve it and say:" : "Send it back and say:"}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {REPORT_REPLIES.map((q, i) => q.ok === good && (
                    <Button key={i} size="sm" variant={good ? "default" : "outline"} disabled={busy} onClick={() => act(() => answerReport(r.id, i), good ? "Approved. Their points are in." : "Sent back.")}>
                      {q.text}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </Section>
      )}
    </div>
  );
}
