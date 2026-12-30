"use client";

// Find an educator: by name, by what they're into, by subject, by the day
// they teach. Searching happens on the page, and nobody sees what you type.

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { BUCKETS, bucket, type BucketId } from "@/lib/lula/buckets";
import { gradeName, type School } from "@/lib/lula/school";
import { DAYS } from "@/lib/lula/tutor-style";
import type { Tutor } from "@/lib/lula/tutors";
import { Banner } from "../banner";
import { TutorFace } from "./bits";

function Card({ t }: { t: Tutor }) {
  const days = [...new Set(t.hours.map((h) => h.day))].sort((a, b) => a - b);
  return (
    <Link href={`/lula/educators/${t.slug}`} className="edu-card group" style={{ "--c": t.color, "--b": t.color2 } as React.CSSProperties}>
      <span className="edu-pic">
        <Banner color={t.color} back={t.color2} pattern={t.pattern} className="absolute inset-0 h-full w-full opacity-40" />
        {t.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.photo} alt="" loading="lazy" />
        ) : (
          <span className="absolute inset-0 grid place-items-center">
            <TutorFace tutor={t} size={150} />
          </span>
        )}
        <span className="edu-ask">
          <strong className="block">Ask me</strong>
          {t.ask_me}
        </span>
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="font-bold text-[color:var(--c)]">
          {t.subjects.map((s) => bucket(s).name).join(" and ")}
          {t.grade !== undefined && `, ${gradeName(t.grade)}`}
        </span>
        <span className="lula-shout mt-1.5 text-3xl">{t.display_name}</span>
        <span className="mt-2 text-lg leading-snug">{t.headline}</span>
        <span className="mt-auto flex gap-1 pt-5" role="img" aria-label={days.length ? `Teaches ${days.map((d) => DAYS[d]).join(", ")}` : "Times not posted yet"}>
          {DAYS.map((d, i) => (
            <span key={d} className={cn("grid h-8 flex-1 place-items-center rounded-md text-sm font-extrabold", days.includes(i) ? "bg-[var(--c)] text-[#0b1230]" : "bg-[#ffffff14] text-[var(--soft)]")}>
              {d[0]}
            </span>
          ))}
        </span>
        {t.sample && <span className="mt-3 text-sm text-[var(--soft)]">Sample, not a real person</span>}
      </span>
    </Link>
  );
}

const chip = (on: boolean) => cn("min-h-12 rounded-xl px-4 text-lg font-bold", on ? "bg-[var(--gold)] text-[#0b1230]" : "bg-[var(--panel)] hover:bg-[var(--line)]");
export function Discover({ tutors, school }: { tutors: Tutor[]; /** An account's own school. Visitors choose. */ school: School | null }) {
  const [text, setText] = useState("");
  const [only, setOnly] = useState<BucketId | null>(null);
  const [day, setDay] = useState("");
  const [where, setWhere] = useState<School | "">("");
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const list = tutors.filter((t) => {
    const about = [t.display_name, t.headline, t.how_i_teach, t.ask_me, t.bio, ...t.interests, ...t.subjects.map((s) => bucket(s).name)].join(" ").toLowerCase();
    return (!only || t.subjects.includes(only)) && (!day || t.hours.some((h) => h.day === Number(day))) && (!where || t.schools?.includes(where)) && words.every((w) => about.includes(w.length > 3 ? w.replace(/s$/, "") : w));
  });
  const picked = !!(text || only || day || where);
  return (
    <section id="find" className="scroll-mt-24" aria-labelledby="find-t">
      <h2 id="find-t" className="lula-shout text-4xl sm:text-6xl">
        Find your person
      </h2>
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <label className="relative block">
          <span className="sr-only">Search educators</span>
          <Search className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[#4A5677]" aria-hidden />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Try chess, spades or a name" className="min-h-14 w-full rounded-xl bg-white pl-13 pr-4 text-lg text-[#0b1230]" />
        </label>
        <select aria-label="Day they teach" value={day} onChange={(e) => setDay(e.target.value)} className="min-h-14 rounded-xl bg-[var(--panel)] px-4 text-lg font-bold">
          <option value="">Any day</option>
          {DAYS.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </select>
        {!school && (
          <select aria-label="School" value={where} onChange={(e) => setWhere(e.target.value as School | "")} className="min-h-14 rounded-xl bg-[var(--panel)] px-4 text-lg font-bold">
            <option value="">6th to 12th grade</option>
            <option value="middle">Middle school</option>
            <option value="high">High school</option>
          </select>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Subject">
        {BUCKETS.map((b) => (
          <button key={b.id} type="button" aria-pressed={only === b.id} onClick={() => setOnly(only === b.id ? null : b.id)} className={chip(only === b.id)}>
            {b.name}
          </button>
        ))}
      </div>
      <p className="mt-5 flex min-h-11 items-center gap-5 text-lg" aria-live="polite">
        {list.length === 0 ? "Nobody matches all of that." : `${list.length} ${list.length === 1 ? "educator" : "educators"}`}
        {picked && (
          <button type="button" className="font-bold underline underline-offset-4" onClick={() => (setText(""), setOnly(null), setDay(""), setWhere(""))}>
            Show everybody
          </button>
        )}
      </p>
      <ul className="mt-2 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((t) => (
          <li key={t.member_id}>
            <Card t={t} />
          </li>
        ))}
      </ul>
    </section>
  );
}
