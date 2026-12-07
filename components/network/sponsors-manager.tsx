"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  assignSignatureSlot,
  deleteSponsor,
  saveSponsor,
  type SponsorInput,
  type SponsorRow,
  type SponsorsData,
} from "@/lib/actions/network/sponsors";
import { MAX_SPONSOR_SLOTS, normalizeHex } from "@/lib/network/constants";
import type { BusinessType } from "@/lib/network/types";
import { SPONSOR_FONTS } from "@/components/network/scenes/theme";
import { SponsorPage } from "@/components/network/signature/sponsor-page";
import { ColorField, ImageField } from "@/components/network/settings-form";
import { Button, Field, Notice, Panel, Pill, inputClass, useConfirm } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const BUSINESS: { value: BusinessType; label: string; shows: string }[] = [
  { value: "store", label: "Store", shows: "registers, self-checkout, stockroom" },
  { value: "restaurant", label: "Restaurant", shows: "host stand, kitchen display, POS" },
  { value: "office", label: "Office", shows: "desks, shared printer, front desk" },
  { value: "clinic", label: "Clinic", shows: "exam rooms, check-in, billing" },
  { value: "warehouse", label: "Warehouse", shows: "packing stations, dock scanners" },
  { value: "school", label: "School", shows: "classroom screens, library, front office" },
];

const EMPTY: SponsorInput = {
  name: "",
  logoUrl: null,
  logoOnDarkUrl: null,
  primaryColor: "#0F1E45",
  accentColor: "#F2A93B",
  font: "sans",
  message: "",
  linkUrl: "",
  videoUrl: "",
  businessType: "office",
};

function toInput(s: SponsorRow): SponsorInput {
  return {
    name: s.name,
    logoUrl: s.logo_url,
    logoOnDarkUrl: s.logo_on_dark_url,
    primaryColor: s.primary_color,
    accentColor: s.accent_color,
    font: s.font,
    message: s.message ?? "",
    linkUrl: s.link_url ?? "",
    videoUrl: s.video_url ?? "",
    businessType: s.business_type,
  };
}

export function SponsorsManager({ orgId, data, fontVars }: { orgId: string; data: SponsorsData; fontVars: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(data.sponsors.length === 0 ? "new" : null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const remove = async (s: SponsorRow) => {
    const where = s.uses.length
      ? `It's on ${s.uses.length} course${s.uses.length === 1 ? "" : "s"}; ${data.isHost ? "its slots will be emptied" : "its sponsor pages will be removed"}. `
      : "";
    const ok = await confirm({
      title: `Delete ${s.name}?`,
      body: `${where}This can't be undone.`,
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    const res = await deleteSponsor(orgId, s.id);
    setMessage(res.success ? { tone: "good", text: `${s.name} deleted.` } : { tone: "bad", text: res.error ?? "Could not delete." });
    router.refresh();
  };

  return (
    <div className={cn("space-y-8", fontVars)}>
      {confirmDialog}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {data.isHost && data.signature.length > 0 && (
        <section aria-labelledby="slots-heading">
          <h2 id="slots-heading" className="text-lg font-bold">
            Forever Forward course sponsors
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ff-muted)]">
            {`Each course has ${MAX_SPONSOR_SLOTS} slots.`} A slot&apos;s sponsor presents its chapter: the network map becomes their
            place, in their colors, with their logo and typeface. Change a slot and every member sees the new sponsor next
            time they open that chapter. Empty slots show Forever Forward.
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {data.signature.map((course) => (
              <Panel key={course.courseId} className="p-5">
                <p className="font-semibold">{course.title}</p>
                <ul className="mt-3 space-y-2.5">
                  {course.slots.map((slot) => (
                    <SlotRow key={slot.slot} orgId={orgId} courseId={course.courseId} slot={slot} sponsors={data.sponsors} onDone={() => router.refresh()} />
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="list-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="list-heading" className="text-lg font-bold">
              Your sponsors
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--ff-muted)]">
              {data.isHost
                ? "Add a sponsor once they've agreed and sent their own logo and colors, then put them in a slot above."
                : `Add a sponsor here, then place their page in any course you build, up to ${MAX_SPONSOR_SLOTS} per course. Sponsor pages can't go in Forever Forward courses.`}
            </p>
          </div>
          {editing !== "new" && (
            <Button onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" aria-hidden />
              Add a sponsor
            </Button>
          )}
        </div>

        {editing === "new" && (
          <SponsorForm
            orgId={orgId}
            isHost={data.isHost}
            initial={EMPTY}
            onCancel={data.sponsors.length ? () => setEditing(null) : undefined}
            onSaved={(name, note) => {
              setEditing(null);
              setMessage({ tone: "good", text: `${name} added.${note}` });
              router.refresh();
            }}
          />
        )}

        <ul className="mt-4 space-y-3">
          {data.sponsors.map((s) => (
            <li key={s.id}>
              {editing === s.id ? (
                <SponsorForm
                  orgId={orgId}
                  isHost={data.isHost}
                  sponsorId={s.id}
                  initial={toInput(s)}
                  onCancel={() => setEditing(null)}
                  onSaved={(name, note) => {
                    setEditing(null);
                    setMessage({ tone: "good", text: `${name} saved.${note}` });
                    router.refresh();
                  }}
                />
              ) : (
                <Panel className="flex flex-wrap items-center gap-4 p-4">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#D5DBEA]"
                    style={{ background: normalizeHex(s.primary_color, "#0F1E45") }}
                  >
                    {s.logo_on_dark_url || s.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={(s.logo_on_dark_url || s.logo_url) as string} alt="" className="h-full w-full object-contain p-1.5" />
                    ) : (
                      <span className="text-lg font-bold text-white">{s.name.slice(0, 1)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span style={{ fontFamily: (SPONSOR_FONTS[s.font] ?? SPONSOR_FONTS.sans).css }}>{s.name}</span>
                      {s.is_sample && <Pill tone="warn">Sample</Pill>}
                    </p>
                    {s.uses.length === 0 ? (
                      <p className="mt-0.5 text-sm text-[var(--ff-muted)]">Not on any course yet.</p>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-sm text-[var(--ff-muted)]">
                        {s.uses.map((u) => (
                          <li key={`${u.courseId}-${u.slot}`}>
                            {u.chapter ? `${u.courseTitle}, presenting “${u.chapter}”` : `${u.courseTitle}, sponsor page ${u.slot}`}
                            <span className="text-[#0F1E45]">
                              {". "}
                              {u.reached === 1 ? "1 member reached it" : `${u.reached} members reached it`}
                              {u.reached > 0 ? `, ${u.finished} finished the course` : ""}.
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(s.id)}>
                      <Pencil className="h-4 w-4" aria-hidden />
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(s)} aria-label={`Delete ${s.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </Panel>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SlotRow({
  orgId,
  courseId,
  slot,
  sponsors,
  onDone,
}: {
  orgId: string;
  courseId: string;
  slot: { slot: number; sponsorId: string | null; chapters: string[] };
  sponsors: SponsorRow[];
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = `slot-${courseId}-${slot.slot}`;
  return (
    <li>
      <label htmlFor={id} className="block text-sm">
        <span className="font-semibold">Slot {slot.slot}</span>{" "}
        <span className="text-[var(--ff-muted)]">
          {slot.chapters.length ? `presents “${slot.chapters.join("” and “")}”` : "isn't on a chapter yet"}
        </span>
      </label>
      <select
        id={id}
        className={cn(inputClass, "mt-1")}
        value={slot.sponsorId ?? ""}
        disabled={busy}
        onChange={async (e) => {
          setBusy(true);
          setError(null);
          const res = await assignSignatureSlot(orgId, courseId, slot.slot, e.target.value || null);
          setBusy(false);
          if (!res.success) setError(res.error ?? "Could not change the slot.");
          onDone();
        }}
      >
        <option value="">Empty (shows Forever Forward)</option>
        {sponsors.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
            {s.is_sample ? " (sample)" : ""}
          </option>
        ))}
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-[#96291A]">{error}</p>}
    </li>
  );
}

function SponsorForm({
  orgId,
  isHost,
  sponsorId,
  initial,
  onCancel,
  onSaved,
}: {
  orgId: string;
  isHost: boolean;
  sponsorId?: string;
  initial: SponsorInput;
  onCancel?: () => void;
  /** `note` is extra text for the confirmation, or empty. */
  onSaved: (name: string, note: string) => void;
}) {
  const [v, setV] = useState<SponsorInput>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof SponsorInput>(k: K) => (value: SponsorInput[K]) => setV((prev) => ({ ...prev, [k]: value }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await saveSponsor(orgId, sponsorId ?? null, v);
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Could not save the sponsor.");
      return;
    }
    onSaved(
      v.name.trim(),
      res.data?.videoNotSaved ? " The video wasn't saved: videos need a database update that hasn't been applied yet." : ""
    );
  };

  return (
    <Panel className="mt-4 overflow-hidden">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4 p-5 sm:p-6">
          <p className="font-semibold">{sponsorId ? `Edit ${initial.name}` : "New sponsor"}</p>
          <Field label="Name" hint="Exactly as the sponsor writes it.">
            <input className={inputClass} value={v.name} onChange={(e) => set("name")(e.target.value)} maxLength={80} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField orgId={orgId} label="Logo" hint="PNG, JPG, WebP or SVG." value={v.logoUrl} onChange={set("logoUrl")} />
            <ImageField
              orgId={orgId}
              label="Logo for dark backgrounds"
              hint="Optional. Used on dark pages and scenes."
              value={v.logoOnDarkUrl}
              onChange={set("logoOnDarkUrl")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField label="Main color" hint="Their brand color." value={v.primaryColor} onChange={set("primaryColor")} />
            <ColorField label="Second color" hint="An accent from their brand." value={v.accentColor} onChange={set("accentColor")} />
          </div>
          <Field label="Typeface for their name" hint="The closest match to their brand. Brand fonts are licensed, so sponsors pick from these.">
            <select className={inputClass} value={v.font} onChange={(e) => set("font")(e.target.value)}>
              {Object.entries(SPONSOR_FONTS).map(([key, f]) => (
                <option key={key} value={key}>
                  {f.label}
                </option>
              ))}
            </select>
          </Field>
          {isHost && (
            <Field label="Kind of business" hint={`On the network map: ${BUSINESS.find((b) => b.value === v.businessType)?.shows}.`}>
              <select className={inputClass} value={v.businessType} onChange={(e) => set("businessType")(e.target.value as BusinessType)}>
                {BUSINESS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Their message" hint="Two or three sentences in the sponsor's words. Up to 400 characters.">
            <textarea className={cn(inputClass, "min-h-[96px] resize-y")} value={v.message} onChange={(e) => set("message")(e.target.value)} maxLength={400} />
          </Field>
          <Field label="Link" hint="Optional. Where “Visit” on their page goes.">
            <input className={inputClass} value={v.linkUrl} onChange={(e) => set("linkUrl")(e.target.value)} placeholder="https://" inputMode="url" />
          </Field>
          <Field
            label="Sponsorship video"
            hint="A YouTube or Vimeo link, up to about 90 seconds. Turn on captions: every video on our site needs them."
          >
            <input
              className={inputClass}
              value={v.videoUrl}
              onChange={(e) => set("videoUrl")(e.target.value)}
              placeholder="https://"
              inputMode="url"
              maxLength={300}
            />
          </Field>
          {error && <Notice tone="bad">{error}</Notice>}
          <div className="flex flex-wrap gap-2">
            <Button busy={busy} onClick={submit}>
              {sponsorId ? "Save sponsor" : "Add sponsor"}
            </Button>
            {onCancel && (
              <Button variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </div>
        <div className="border-t border-[#E9EDF6] bg-[#F0F3FA] ff-light p-5 sm:p-6 lg:border-l lg:border-t-0">
          <p className="mb-3 text-sm font-semibold text-[var(--ff-muted)]">What members see</p>
          <div className="pointer-events-none origin-top scale-[0.92]" inert>
            <SponsorPage
              tone="light"
              sponsor={{
                id: "preview",
                name: v.name || "Sponsor name",
                logo_url: v.logoUrl,
                logo_on_dark_url: v.logoOnDarkUrl,
                primary_color: v.primaryColor,
                accent_color: v.accentColor,
                font: v.font,
                message: v.message || "Their message appears here.",
                link_url: v.linkUrl || null,
                video_url: v.videoUrl || null,
                business_type: v.businessType,
                is_sample: false,
              }}
              onContinue={() => {}}
            />
          </div>
        </div>
      </div>
    </Panel>
  );
}
