"use client";

// An educator's photo and videos. Files go straight to storage, with progress.

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { finishPhoto, finishVideo, removeVideo, startPhoto, startVideo } from "@/lib/actions/lula-media";
import { BUCKETS } from "@/lib/lula/buckets";
import { MAX_PHOTO, MAX_VIDEO } from "@/lib/lula/tutor-style";
import type { Tutor, TutorVideo } from "@/lib/lula/tutors";
import { TutorFace } from "./educators/bits";

const box = "mt-1.5 min-h-12 w-full rounded-xl bg-white px-4 py-2.5 text-[var(--ink)]";

/** XHR, because fetch can't say how much of an upload is done. */
function put(url: string, file: Blob, onPart?: (done: number) => void): Promise<boolean> {
  return new Promise((resolve) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", file.type);
    x.upload.onprogress = (e) => e.lengthComputable && onPart?.(e.loaded / e.total);
    x.onload = () => resolve(x.status >= 200 && x.status < 300);
    x.onerror = () => resolve(false);
    x.send(file);
  });
}
/** How long the video is, and a still from one second in. */
function peek(file: File): Promise<{ seconds: number; still: Blob | null }> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const end = (seconds: number, still: Blob | null) => (clearTimeout(late), URL.revokeObjectURL(url), resolve({ seconds, still }));
    const len = () => (Number.isFinite(v.duration) ? Math.min(3600, v.duration) : 0);
    // Some browsers can't open some formats. The upload still works without a still.
    const late = setTimeout(() => end(len(), null), 8000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onerror = () => end(0, null);
    v.onloadeddata = () => (v.currentTime = Math.min(1, (v.duration || 2) / 2));
    v.onseeked = () => {
      const c = document.createElement("canvas");
      const k = Math.min(1, 1280 / (v.videoWidth || 1280));
      c.width = Math.round((v.videoWidth || 1280) * k);
      c.height = Math.round((v.videoHeight || 720) * k);
      c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob((b) => end(len(), b), "image/jpeg", 0.82);
    };
    v.src = url;
  });
}

export function PhotoBox({ tutor }: { tutor: Tutor | null }) {
  const router = useRouter();
  const [say, setSay] = useState<string | null>(null);
  async function send(file: File) {
    if (file.size > MAX_PHOTO) return setSay("Use a photo under 5 MB.");
    setSay("Uploading…");
    const s = await startPhoto(file.type).catch(() => null);
    if (!s?.success) return setSay(s?.error ?? "That didn't upload. Try again.");
    if (!(await put(s.data.url, file))) return setSay("That didn't upload. Try again.");
    const f = await finishPhoto(s.data.path);
    setSay(f.success ? "Photo saved. We'll look at it before kids see it." : f.error);
    if (f.success) router.refresh();
  }
  if (!tutor) return null;
  return (
    <div className="mt-6 flex items-center gap-5">
      <TutorFace tutor={tutor} size={104} />
      <div>
        <label className="lula-btn lula-btn-quiet cursor-pointer focus-within:outline-3">
          {tutor.photo ? "Change your photo" : "Add your photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void send(e.target.files[0])} />
        </label>
        <p className="mt-2" aria-live="polite">
          {say ?? "Just you in it, please. No kids."}
        </p>
      </div>
    </div>
  );
}

export function Videos({ videos, ready }: { videos: TutorVideo[]; ready: boolean }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [part, setPart] = useState<number | null>(null);
  const [say, setSay] = useState<{ ok: boolean; text: string } | null>(null);
  async function send(f: FormData) {
    const file = f.get("file");
    const bad = (text: string) => (setPart(null), setSay({ ok: false, text }));
    if (!(file instanceof File) || !file.size) return bad("Choose a video.");
    if (file.size > MAX_VIDEO) return bad("That video is over 50 MB. Trim it, or save it at 720p, and try again.");
    setSay(null);
    setPart(0);
    const { seconds, still } = await peek(file);
    const get = (k: string) => String(f.get(k) ?? "");
    const s = await startVideo({ bucket: get("bucket"), title: get("title"), line: get("line"), words: get("words"), is_intro: f.get("intro") === "on", type: file.type, size: file.size, seconds }).catch(() => null);
    if (!s?.success) return bad(s?.error ?? "That didn't upload. Check your connection.");
    if (!(await put(s.data.video.url, file, setPart))) return bad("The upload stopped partway. Try again.");
    if (still) await put(s.data.poster.url, still);
    const done = await finishVideo(s.data.id).catch(() => null);
    if (!done?.success) return bad(done?.error ?? "That didn't save. Try again.");
    setPart(null);
    setSay({ ok: true, text: "Uploaded. We'll watch it, then it goes up." });
    form.current?.reset();
    router.refresh();
  }
  return (
    <section>
      <h2 className="lula-shout text-3xl">New video</h2>
      <p className="mt-2 text-[var(--soft)]">One idea, under two minutes. Only you on camera, never a kid. Up to 50 MB.</p>
      <form method="post"
        ref={form}
        className="mt-6 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void send(new FormData(e.currentTarget));
        }}
      >
        <label className="block font-semibold">
          Video
          <input name="file" type="file" required accept="video/mp4,video/webm,video/quicktime" className={cn(box, "file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--ink)] file:px-3 file:py-1.5 file:font-semibold file:text-white")} />
        </label>
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <label className="block font-semibold">
            Title
            <input name="title" required minLength={3} maxLength={70} className={box} />
          </label>
          <label className="block font-semibold">
            Subject
            <select name="bucket" className={box}>
              {BUCKETS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block font-semibold">
          One line under it (optional)
          <input name="line" maxLength={200} className={box} />
        </label>
        <label className="block font-semibold">
          What you say in it, typed out
          <textarea name="words" required minLength={10} maxLength={8000} rows={4} className={box} />
        </label>
        <label className="flex items-center gap-3 font-semibold">
          <input name="intro" type="checkbox" className="h-6 w-6 accent-[#FFC93C]" />
          Use this as my intro, at the top of my page
        </label>
        {part !== null && (
          <div role="progressbar" aria-label="Upload" aria-valuenow={Math.round(part * 100)} aria-valuemin={0} aria-valuemax={100} className="h-4 overflow-hidden rounded-full bg-[var(--panel)]">
            <span className="block h-full bg-[var(--gold)] transition-[width]" style={{ width: `${part * 100}%` }} />
          </div>
        )}
        {say && (
          <p role={say.ok ? "status" : "alert"} className={cn("font-semibold", !say.ok && "text-[#FFB3A1]")}>
            {say.text}
          </p>
        )}
        <button type="submit" className="lula-btn" disabled={!ready || part !== null}>
          {!ready ? "Save your profile first" : part !== null ? `Uploading ${Math.round(part * 100)}%` : "Upload"}
        </button>
      </form>
      <ul className="mt-8 space-y-3">
        {videos.map((v) => (
          <li key={v.id} className="flex items-center gap-4 rounded-xl bg-[var(--panel)] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {v.poster ? <img src={v.poster} alt="" className="h-16 w-28 rounded-lg object-cover" /> : <span className="h-16 w-28 rounded-lg bg-[var(--line)]" />}
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{v.title}</strong>
              <span className="text-sm text-[var(--soft)]">
                {v.status === "approved" ? "Live" : "Waiting for review"}
                {v.is_intro && ", intro"}
              </span>
            </span>
            <button type="button" className="min-h-11 px-2 font-semibold underline underline-offset-4" onClick={() => window.confirm(`Delete "${v.title}" for good?`) && void removeVideo(v.id).then(() => router.refresh())}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
