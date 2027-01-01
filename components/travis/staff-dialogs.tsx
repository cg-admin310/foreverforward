"use client";

// Two small windows on the case desk: booking hours, and adding a person.

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { addPerson, loadBooking, saveBooking } from "@/lib/actions/travis";
import type { BookingSettings } from "@/lib/travis/types";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const field = "mt-1 h-10 w-full rounded-lg border border-[#6B7695] bg-white px-3 text-sm text-[#0F1E45]";
const label = "block text-sm font-medium text-[#0F1E45]";
const wide = "max-h-[90dvh] overflow-y-auto p-5 ff-light sm:max-w-xl sm:p-6";
const check = "mt-0.5 h-4 w-4 shrink-0 accent-[#0F1E45]";

export function BookingDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={wide}>
        <DialogTitle className="text-lg font-semibold">Booking hours</DialogTitle>
        <DialogDescription>People only see times you&apos;re free. Anything on your Forever Forward calendar is left out. Times are Los Angeles.</DialogDescription>
        {open && <BookingForm onSaved={() => { onSaved(); onClose(); }} />}
      </DialogContent>
    </Dialog>
  );
}

function BookingForm({ onSaved }: { onSaved: () => void }) {
  const [b, setB] = useState<BookingSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    void loadBooking().then((r) => {
      if (!on) return;
      if (!r.success) return setError(r.error);
      // Someone setting this up for the first time starts from a normal week.
      const fresh = !r.data.isOn && !r.data.hours.length;
      setB(fresh ? { ...r.data, isOn: true, hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "10:00", closes: "16:00" })) } : r.data);
    });
    return () => {
      on = false;
    };
  }, []);
  if (!b) return <p className="py-6 text-[var(--ff-muted)]">{error ?? "Loading your hours."}</p>;
  const set = (change: Partial<BookingSettings>) => setB({ ...b, ...change });
  const setHour = (i: number, change: Partial<BookingSettings["hours"][number]>) => set({ hours: b.hours.map((h, j) => (j === i ? { ...h, ...change } : h)) });

  return (
    <form method="post"
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await saveBooking(b);
        setBusy(false);
        if (!r.success) return setError(r.error);
        toast.success(r.data);
        onSaved();
      }}
    >
      <div className="space-y-2.5">
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className={check} checked={b.isOn} onChange={(e) => set({ isOn: e.target.checked })} /><span><span className="font-medium">People on my cases can book me</span></span></label>
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className={check} checked={b.takesNew} onChange={(e) => set({ takesNew: e.target.checked })} /><span><span className="font-medium">New people can book me too</span><span className="block text-[var(--ff-muted)]">They become your case when they do.</span></span></label>
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className={check} checked={b.morningNote} onChange={(e) => set({ morningNote: e.target.checked })} /><span><span className="font-medium">Email me my day on weekday mornings</span></span></label>
      </div>

      <fieldset>
        <legend className="font-semibold">Your week</legend>
        <ul className="mt-2 space-y-2">
          {DAYS.map((name, weekday) => {
            const rows = b.hours.map((h, i) => ({ ...h, i })).filter((h) => h.weekday === weekday);
            return (
              <li key={name} className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <label className="flex h-10 w-32 cursor-pointer items-center gap-2.5">
                  <input type="checkbox" className="h-4 w-4 accent-[#0F1E45]" checked={rows.length > 0} onChange={(e) => set({ hours: e.target.checked ? [...b.hours, { weekday, opens: "10:00", closes: "16:00" }] : b.hours.filter((h) => h.weekday !== weekday) })} />
                  {name}
                </label>
                <div className="flex-1 space-y-2">
                  {rows.map((h) => (
                    <div key={h.i} className="flex items-center gap-2">
                      <input type="time" aria-label={`${name} from`} value={h.opens} required onChange={(e) => setHour(h.i, { opens: e.target.value })} className={`${field} mt-0`} />
                      <span>to</span>
                      <input type="time" aria-label={`${name} to`} value={h.closes} required onChange={(e) => setHour(h.i, { closes: e.target.value })} className={`${field} mt-0`} />
                      {rows.length > 1 && <button type="button" aria-label={`Remove these ${name} hours`} onClick={() => set({ hours: b.hours.filter((_, j) => j !== h.i) })} className="flex h-10 w-8 shrink-0 items-center justify-center"><X className="h-4 w-4" /></button>}
                    </div>
                  ))}
                  {rows.length === 1 && <button type="button" onClick={() => set({ hours: [...b.hours, { weekday, opens: "17:00", closes: "19:00" }] })} className="text-[var(--ff-secondary)] hover:underline">Add a second block</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>Length<select value={b.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} className={field}>{[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
        <label className={label}>Notice you need<select value={b.noticeHours} onChange={(e) => set({ noticeHours: Number(e.target.value) })} className={field}>{[...new Set([2, 4, 12, 24, 48, b.noticeHours])].sort((x, y) => x - y).map((h) => <option key={h} value={h}>{h} hours</option>)}</select></label>
        <label className={label}>How far ahead<select value={b.daysAhead} onChange={(e) => set({ daysAhead: Number(e.target.value) })} className={field}>{[...new Set([7, 14, 21, 30, b.daysAhead])].sort((x, y) => x - y).map((d) => <option key={d} value={d}>{d} days</option>)}</select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>Video link (optional)<input type="url" value={b.videoLink} onChange={(e) => set({ videoLink: e.target.value })} placeholder="https://" maxLength={300} className={field} /></label>
        <label className={label}>Address to meet (optional)<input value={b.address} onChange={(e) => set({ address: e.target.value })} maxLength={300} className={field} /></label>
      </div>

      <fieldset>
        <legend className="font-semibold">Time off</legend>
        <div className="mt-2 space-y-2">
          {b.timeOff.map((t, i) => {
            const change = (c: Partial<typeof t>) => set({ timeOff: b.timeOff.map((x, j) => (j === i ? { ...x, ...c } : x)) });
            return (
              <div key={i} className="flex items-center gap-2">
                <input type="date" aria-label="First day off" required value={t.from} onChange={(e) => change({ from: e.target.value, to: t.to && t.to > e.target.value ? t.to : e.target.value })} className={`${field} mt-0`} />
                <span>to</span>
                <input type="date" aria-label="Last day off" required value={t.to} onChange={(e) => change({ to: e.target.value })} className={`${field} mt-0`} />
                <button type="button" aria-label="Remove this time off" onClick={() => set({ timeOff: b.timeOff.filter((_, j) => j !== i) })} className="flex h-10 w-8 shrink-0 items-center justify-center"><X className="h-4 w-4" /></button>
              </div>
            );
          })}
          <button type="button" onClick={() => set({ timeOff: [...b.timeOff, { from: "", to: "" }] })} className="min-h-8 text-[var(--ff-secondary)] hover:underline">Add time off</button>
        </div>
      </fieldset>

      {error && <p role="alert" className="text-[#96291A]">{error}</p>}
      <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving" : "Save hours"}</Button>
    </form>
  );
}

const BLANK = { name: "", email: "", phone: "", program: "father_forward" as const, note: "", sendIntake: true };

export function AddPersonDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (id: string) => void }) {
  const [p, setP] = useState<Parameters<typeof addPerson>[0]>(BLANK);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<typeof p>) => setP({ ...p, ...change });
  const adult = p.program === "father_forward" || p.program === "making_moments";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={wide}>
        <DialogTitle className="text-lg font-semibold">Add a person</DialogTitle>
        <DialogDescription>This starts their case and puts it on your list.</DialogDescription>
        <form method="post"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            const r = await addPerson({ ...p, sendIntake: p.sendIntake && adult });
            setBusy(false);
            if (!r.success) return setError(r.error);
            toast.success(r.data.said);
            setP(BLANK);
            onAdded(r.data.id);
            onClose();
          }}
        >
          <label className={label}>Full name<input required value={p.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} className={field} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Email<input type="email" required value={p.email} onChange={(e) => set({ email: e.target.value })} maxLength={200} className={field} /></label>
            <label className={label}>Phone (optional)<input type="tel" value={p.phone} onChange={(e) => set({ phone: e.target.value })} maxLength={40} className={field} /></label>
          </div>
          <label className={label}>Program<select value={p.program} onChange={(e) => set({ program: e.target.value as typeof p.program })} className={field}>
            <option value="father_forward">Father Forward</option>
            <option value="tech_ready_youth">Tech Ready Youth</option>
            <option value="making_moments">Making Moments</option>
            <option value="stories_from_my_future">Stories from My Future</option>
          </select></label>
          {adult ? (
            <>
              <label className="flex cursor-pointer items-start gap-3 text-sm text-[#0F1E45]"><input type="checkbox" className={check} checked={p.sendIntake} onChange={(e) => set({ sendIntake: e.target.checked })} /><span><span className="font-medium">Email them the intake now</span><span className="block text-[var(--ff-muted)]">They can do it on their phone, with no account. Travis can help them.</span></span></label>
              {p.sendIntake && <label className={label}>A line from you (optional)<textarea value={p.note} onChange={(e) => set({ note: e.target.value })} rows={3} maxLength={1000} className={`${field} h-auto py-2`} /></label>}
            </>
          ) : (
            <p className="text-[var(--ff-muted)]">The online intake is for adults. For someone under 18, use the parent or guardian&apos;s email and talk with them.</p>
          )}
          {error && <p role="alert" className="text-sm text-[#96291A]">{error}</p>}
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Adding" : "Add person"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
