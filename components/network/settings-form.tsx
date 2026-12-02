"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, X } from "lucide-react";
import { updateOrgSettings } from "@/lib/actions/network/orgs";
import { normalizeHex, orgThemeVars, readableBackground } from "@/lib/network/constants";
import { attempt, SAVE_FAILED } from "@/lib/network/report-error";
import type { NetOrg } from "@/lib/network/types";
import { Button, Field, Notice, OrgMark, Panel, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

async function upload(orgId: string, file: File): Promise<{ url?: string; error?: string }> {
  const form = new FormData();
  form.append("orgId", orgId);
  form.append("file", file);
  try {
    const res = await fetch("/api/network/upload", { method: "POST", body: form });
    const data = (await res.json()) as { url?: string; error?: string };
    return res.ok ? { url: data.url } : { error: data.error ?? "Upload failed." };
  } catch {
    return { error: "Upload failed. Check your connection and try again." };
  }
}

export function ColorField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={normalizeHex(value, "#0F1E45")}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-[#6B7695] bg-white ff-light p-1"
          aria-label={`${label} picker`}
        />
        <input
          className={cn(inputClass, "font-mono uppercase")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label}, hex code`}
        />
      </div>
      {readableBackground(normalizeHex(value, "#0F1E45")) !== normalizeHex(value, "#0F1E45") && (
        <p className="mt-1.5 text-sm text-[var(--ff-muted)]">
          So text on it stays readable, members will see a slightly adjusted shade:{" "}
          <span
            className="inline-block h-3.5 w-3.5 rounded-sm align-middle ring-1 ring-black/20"
            style={{ background: readableBackground(normalizeHex(value, "#0F1E45")) }}
            aria-hidden
          />{" "}
          <span className="font-mono">{readableBackground(normalizeHex(value, "#0F1E45"))}</span>
        </p>
      )}
    </Field>
  );
}

export function ImageField({
  orgId,
  label,
  hint,
  value,
  onChange,
  wide = false,
}: {
  orgId: string;
  label: string;
  hint: string;
  value: string | null;
  onChange: (url: string | null) => void;
  wide?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#C2CADD] bg-[#F0F3FA] ff-light",
            wide ? "h-20 w-32" : "h-20 w-20"
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className={cn("h-full w-full", wide ? "object-cover" : "object-contain p-1.5")} />
          ) : (
            <span className="text-xs text-[var(--ff-subtle)]">None</span>
          )}
        </div>
        <div className="space-y-1.5">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="sr-only"
            tabIndex={-1}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(null);
              const res = await upload(orgId, file);
              setBusy(false);
              if (res.url) onChange(res.url);
              else setError(res.error ?? "Upload failed.");
              e.target.value = "";
            }}
          />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" busy={busy} onClick={() => input.current?.click()}>
              {!busy && <Upload className="h-4 w-4" aria-hidden />}
              {value ? "Replace" : "Upload"}
            </Button>
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-[var(--ff-subtle)]">{error ?? hint}</p>
        </div>
      </div>
    </div>
  );
}

export function SettingsForm({ org }: { org: NetOrg }) {
  const router = useRouter();
  const [name, setName] = useState(org.name);
  const [tagline, setTagline] = useState(org.tagline ?? "");
  const [about, setAbout] = useState(org.about ?? "");
  const [logo, setLogo] = useState(org.logo_url);
  const [hero, setHero] = useState(org.hero_image_url);
  const [primary, setPrimary] = useState(org.primary_color);
  const [accent, setAccent] = useState(org.accent_color);
  const [website, setWebsite] = useState(org.website_url ?? "");
  const [email, setEmail] = useState(org.contact_email ?? "");
  const [headline, setHeadline] = useState(org.landing_headline ?? "");
  const [body, setBody] = useState(org.landing_body ?? "");
  const [points, setPoints] = useState<string[]>(org.landing_points.length ? org.landing_points : [""]);
  const [joinMode, setJoinMode] = useState(org.join_mode);
  const [servesMinors, setServesMinors] = useState(!!org.serves_minors);
  const [whoCanPost, setWhoCanPost] = useState<"everyone" | "leaders">(org.who_can_post ?? "everyone");
  const [collectDemographics, setCollectDemographics] = useState(!!org.collect_demographics);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await attempt(() => updateOrgSettings(org.id, {
      name,
      tagline,
      about,
      logo_url: logo,
      hero_image_url: hero,
      primary_color: primary,
      accent_color: accent,
      website_url: website,
      contact_email: email,
      landing_headline: headline,
      landing_body: body,
      landing_points: points,
      join_mode: joinMode,
      serves_minors: servesMinors,
      who_can_post: whoCanPost,
      collect_demographics: collectDemographics,
    }));
    setBusy(false);
    setMessage(res.success ? { tone: "good", text: "Saved. Your site is updated." } : { tone: "bad", text: res.error ?? SAVE_FAILED });
    if (res.success) router.refresh();
  };

  const preview = orgThemeVars({ primary_color: primary, accent_color: accent }) as React.CSSProperties;

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <Panel className="space-y-5 p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight">Your brand</h2>
          <Field label="Organization name">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Tagline" hint="One line under your name on the sign-up window.">
            <input className={inputClass} value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={140} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <ColorField label="Main color" hint="Your header and sign-up window." value={primary} onChange={setPrimary} />
            <ColorField label="Button color" hint="Buttons and progress bars." value={accent} onChange={setAccent} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <ImageField orgId={org.id} label="Logo" hint="PNG or SVG works best. Under 4 MB." value={logo} onChange={setLogo} />
            <ImageField
              orgId={org.id}
              label="Landing page photo"
              hint="Optional. A wide photo of your people or place."
              value={hero}
              onChange={setHero}
              wide
            />
          </div>
        </Panel>

        <Panel className="space-y-5 p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight">Your landing page</h2>
          <Field label="Headline">
            <input className={inputClass} value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={120} />
          </Field>
          <Field label="Welcome message" hint="A sentence or two under the headline.">
            <textarea className={cn(inputClass, "min-h-[84px] resize-y")} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium">What members get</p>
            <div className="space-y-2">
              {points.map((point, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    className={cn(inputClass, "py-2")}
                    value={point}
                    onChange={(e) => setPoints(points.map((p, n) => (n === i ? e.target.value : p)))}
                    placeholder="Free courses you can take at your own pace"
                    aria-label={`Point ${i + 1}`}
                    maxLength={140}
                  />
                  <button
                    type="button"
                    onClick={() => setPoints(points.filter((_, n) => n !== i))}
                    className="rounded-md p-2 text-[var(--ff-subtle)] hover:bg-black/5"
                    aria-label={`Remove point ${i + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {points.length < 6 && (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setPoints([...points, ""])}>
                <Plus className="h-4 w-4" aria-hidden />
                Add a point
              </Button>
            )}
          </div>
          <Field label="About your organization">
            <textarea className={cn(inputClass, "min-h-[120px] resize-y")} value={about} onChange={(e) => setAbout(e.target.value)} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your website">
              <input className={inputClass} value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="yourorg.org" />
            </Field>
            <Field label="Contact email">
              <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight">Who can join</h2>
          <div className="mt-4 space-y-2">
            {(
              [
                ["open", "Anyone with the link", "People who sign up get in right away."],
                ["approval", "I approve each person", "New sign-ups wait until an admin approves them."],
              ] as const
            ).map(([value, title, blurb]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5",
                  joinMode === value ? "border-[#0F1E45] bg-[#F0F3FA] ff-light" : "border-[#D5DBEA] hover:border-[#0F1E45]/40"
                )}
              >
                <input
                  type="radio"
                  name="join"
                  checked={joinMode === value}
                  onChange={() => setJoinMode(value)}
                  className="mt-1 h-4 w-4 accent-[#0F1E45]"
                />
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-[var(--ff-muted)]">{blurb}</span>
                </span>
              </label>
            ))}
          </div>
          <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-[#E9EDF6] pt-5">
            <input
              type="checkbox"
              checked={servesMinors}
              onChange={(e) => setServesMinors(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0F1E45]"
            />
            <span>
              <span className="block font-semibold">Teens 13 to 17 can join</span>
              <span className="block text-sm text-[var(--ff-muted)]">
                We ask each teen for a parent or guardian&apos;s email and only let them in once that person agrees. You can
                also record a signed paper form from the Members page. Nobody under 13 can have an account. Leave this off
                if your group is adults only.
              </span>
            </span>
          </label>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight">Who can post</h2>
          <div className="mt-4 space-y-2">
            {(
              [
                ["everyone", "All members", "Anyone can post on the wall and start discussions."],
                ["leaders", "Admins and instructors", "Only leaders start posts and discussions. Members can still reply."],
              ] as const
            ).map(([value, title, blurb]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5",
                  whoCanPost === value ? "border-[#0F1E45] bg-[#F0F3FA] ff-light" : "border-[#D5DBEA] hover:border-[#0F1E45]/40"
                )}
              >
                <input
                  type="radio"
                  name="who-can-post"
                  checked={whoCanPost === value}
                  onChange={() => setWhoCanPost(value)}
                  className="mt-1 h-4 w-4 accent-[#0F1E45]"
                />
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-[var(--ff-muted)]">{blurb}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm text-[var(--ff-muted)]">Members can always report a post or reply. Reports go to your admins.</p>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-tight">Reporting</h2>
          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={collectDemographics}
              onChange={(e) => setCollectDemographics(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0F1E45]"
            />
            <span>
              <span className="block font-semibold">Ask members who they are</span>
              <span className="block text-sm text-[var(--ff-muted)]">
                Adds an optional &quot;Help us report who we serve&quot; card to members&apos; profiles: zip code, gender, race
                and ethnicity, veteran status, work, education and groups funders ask about. Only for members 18 and
                over. Only totals are ever shown, and any group under 5 is hidden. Turn it on if your funders need it.
              </span>
            </span>
          </label>
        </Panel>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-xl border border-[#D5DBEA] bg-white ff-light" style={preview}>
          <p className="border-b border-[#E9EDF6] px-4 py-2.5 text-sm font-medium text-[var(--ff-muted)]">Preview</p>
          <div className="bg-[var(--org-primary)] px-4 py-4 text-[var(--org-on-primary)]">
            <div className="flex items-center gap-2.5">
              <OrgMark org={{ name: name || "?", logo_url: logo }} size={32} />
              <span className="truncate text-sm font-semibold">{name || "Your organization"}</span>
            </div>
            <p className="mt-4 text-xl font-bold leading-tight">{headline || `Welcome to ${name}`}</p>
            <span className="mt-3 inline-block rounded-lg bg-[var(--org-accent)] px-3.5 py-2 text-sm font-semibold text-[var(--org-on-accent)]">
              Join {name || "us"}
            </span>
          </div>
          <div className="space-y-3 px-4 py-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-[#E3E8F3] ff-light">
              <div className="h-full w-3/5 rounded-full bg-[var(--org-accent)]" />
            </div>
            <p className="text-sm">
              Links and highlights look like <span className="font-semibold text-[var(--org-ink)]">this</span>.
            </p>
          </div>
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <Button type="submit" size="lg" busy={busy} className="w-full">
          Save changes
        </Button>
      </aside>
    </form>
  );
}
