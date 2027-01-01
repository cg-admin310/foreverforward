"use client";

import { useState } from "react";
import { BUCKETS, bucket } from "@/lib/lula/buckets";
import { laDate } from "@/lib/lula/day";
import { booksRead, missedLately, pagesRead, trends, type Attempt } from "@/lib/lula/learning";
import { GROWS } from "@/lib/lula/planet";
import type { TrackRecord } from "@/lib/lula/record";

const date = (a:{at:number})=>laDate(a.at);
const many = (n:number, one:string, more=one+"s")=>n+" "+(n===1 ? one : more);
const context = (a:Attempt)=>[a.skill,a.level,a.mode,a.hints ? "With help" : ""].filter(Boolean).join(" · ");
const count = (rows:Attempt[])=>rows.filter(a=>a.mode!=="Bonus" && a.mode!=="Second subject").length;
const score = (a:Attempt)=>a.of ? a.right+" / "+a.of : "Practice";

export function LearningReport({record}:{record:Pick<TrackRecord,"history"|"points"|"words"|"unfinished">}) {
  const [days,setDays]=useState(30);
  const [subject,setSubject]=useState("");
  const [now]=useState(()=>Date.now());
  const [limit,setLimit]=useState(8);
  const all = record.history.filter(a=>a.mode!=="Arcade" && (!subject || a.subject===subject));
  const start = days ? now-days*86400000 : 0;
  const arcade = record.history.filter(a=>a.mode==="Arcade" && a.at>=start);
  const rows = all.filter(a=>a.at>=start);
  const previous = all.filter(a=>a.at<start && a.at>=2*start-now);
  const seconds = rows.reduce((sum,a)=>sum+(a.seconds??0),0);
  const comparisons = trends(rows);
  const books = booksRead(rows);
  const missed = missedLately(rows).slice(0,6);
  const next = comparisons.filter(t=>t.last.right! / t.last.of! < .8).sort((a,b)=>a.last.right!/a.last.of!-b.last.right!/b.last.of!)[0];
  return <section className="my-5 min-w-0 break-words rounded-3xl bg-[#fffdf5] p-5 text-left text-[#101d38] sm:p-6">
    <h2 className="text-2xl font-extrabold">Learning over time</h2>
    <div className="my-4 flex flex-wrap gap-2">
      <select aria-label="Subject" className="rounded-xl border bg-white p-2" value={subject} onChange={e=>setSubject(e.target.value)}>
        <option value="">All subjects</option>{BUCKETS.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <select aria-label="Period" className="rounded-xl border bg-white p-2" value={days} onChange={e=>setDays(+e.target.value)}>
        <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={0}>All saved activity</option>
      </select>
    </div>
    <p className="text-xl font-bold">{many(count(rows),"finish","finishes")} · {rows.reduce((n,a)=>n+a.points,0)} planet points</p>
    {seconds>0 && <p>About {Math.max(1,Math.round(seconds/60))} min of screen activity recorded. Paper time and long pauses are excluded.</p>}
    {!!days && <p>{many(count(previous),"finish","finishes")} in the previous {days} days</p>}
    <ul className="my-4 grid gap-2">{BUCKETS.filter(b=>!subject||b.id===subject).map(b=>{
      const work=rows.filter(a=>a.subject===b.id);
      return <li key={b.id} className="rounded-lg border-l-8 bg-white px-3 py-2" style={{borderColor:b.color}}>
        <strong>{b.name}</strong> · {many(work.filter(a=>a.mode!=="Bonus").length,"activity","activities")} · +{work.reduce((n,a)=>n+a.points,0)} points
        <div className="text-sm">{record.points[b.id]} lifetime points toward {GROWS[b.id].many}</div>
      </li>;
    })}</ul>
    {books.length>0 && <>
      <h3 className="text-xl font-bold">Books read ({books.length})</h3>
      <ul className="mb-4 mt-2 divide-y">{books.map(b=><li key={b.title} className="py-2">
        <strong>{b.title}</strong>
        <p className="text-sm">{[b.alone>0 && "Read alone "+many(b.alone,"time"), b.heard>0 && "Sprig read it "+many(b.heard,"time"), b.chapters.size>0 && many(b.chapters.size,"chapter"), b.of>0 && "Best score "+b.best+" of "+b.of, "Last read "+date(b)].filter(Boolean).join(" · ")}</p>
        {b.aloud && <p className="text-sm">{b.aloud.pages ? <>Read {b.aloud.pages} out loud. Sprig heard {b.aloud.heard} of {b.aloud.of} words on {b.aloud.pages.startsWith("1 of") ? "that page" : "those pages"}.</> : <>Read out loud: Sprig heard {b.aloud.heard} of {b.aloud.of} words.</>}{b.aloud.tricky && <> Words to practice: <strong>{b.aloud.tricky}</strong>.</>}</p>}
      </li>)}</ul>
      {books.some(b=>b.aloud) && <p className="mb-4 text-sm">Listening isn&apos;t perfect, and it mishears kids sometimes. Use the words to practice, not as a grade.</p>}
    </>}
    {(!subject || subject==="words") && <WordList words={record.words} />}
    {missed.length>0 && <>
      <h3 className="text-xl font-bold">Missed on the first try</h3>
      <p className="text-sm">From the latest time they did each one. Getting it all right next time clears it.</p>
      <ul className="mb-4 mt-2 divide-y">{missed.map(a=><li key={a.id} className="py-2">
        <strong>{a.title}</strong> · {date(a)}
        <ul className="ml-5 list-disc">{a.missed!.split("\n").map(q=><li key={q}>{q}</li>)}</ul>
      </li>)}</ul>
    </>}
    {!subject && record.unfinished.length>0 && <>
      <h3 className="text-xl font-bold">Started, not finished</h3>
      <ul className="mb-4 mt-2 divide-y">{record.unfinished.map(u=><li key={u.title} className="py-2"><strong>{u.title}</strong><p className="text-sm">{u.where} · {date(u)}</p></li>)}</ul>
    </>}
    <h3 className="text-xl font-bold">First and latest checks</h3>
    <p className="text-sm">We compare the same task, level and recorded help. Practice counts toward the planet. Only scored checks show a change in accuracy.</p>
    {next && <p className="my-3 rounded-xl bg-[#ffebba] p-3"><strong>Try next</strong> · Practice {next.last.title} again. Focus on {next.last.skill.toLowerCase()}.</p>}
    {!comparisons.length && <p className="my-3">No scored checks in this period yet.</p>}
    {comparisons.map(({first,last,change,count,strong})=><div className="my-3 rounded-xl bg-white p-3" key={last.id}>
      <strong>{last.title}</strong> · {bucket(last.subject).name} · {count} {count===1?"try":"tries"}
      <p className="text-sm">{context(last)}</p>
      <p>{date(first)} · {score(first)} {count>1 ? <> → {date(last)} · {score(last)} <strong>({change>0?"+":""}{change} percentage points)</strong></>:" · Check again to compare."}</p>
      {strong && <strong className="text-[#00695b]">★ Three checks in a row at 80% or higher</strong>}
    </div>)}
    <details className="my-4">
      <summary className="cursor-pointer font-bold">Activity history ({rows.length})</summary>
      {[...rows].reverse().slice(0,limit).map(a=><div className="border-b py-2" key={a.id}>
        <strong>{a.title}</strong> · {bucket(a.subject).name} · +{a.points}
        <p className="text-sm">{date(a)} · {context(a)}{a.page && /-\d+$/.test(a.page) && a.page.split("-").at(-1)!=="1" ? " · Page "+a.page.split("-").at(-1) : ""} · {score(a)}{a.seconds ? " · "+a.seconds+"s active":""}{a.hints && a.skill==="Reading comprehension" ? " · "+a.hints+" audio taps":""}{pagesRead(a) ? " · "+pagesRead(a)+" out loud":""}</p>
      </div>)}
      {rows.length>limit && <button className="py-2 underline" onClick={()=>setLimit(n=>n+20)}>Show more</button>}
    </details>
    {!subject && arcade.length>0 && <details className="my-4">
      <summary className="cursor-pointer font-bold">Arcade play ({arcade.length})</summary>
      <p>Just for fun. These games are separate from schoolwork and earn no points.</p>
      {[...arcade].reverse().slice(0,limit).map(a=><p key={a.id}>{date(a)} · {a.title}</p>)}
      {arcade.length>limit && <button className="underline" onClick={()=>setLimit(n=>n+20)}>Show more games</button>}
    </details>}
    <p className="text-sm">Dates are Los Angeles time. History keeps the latest 600 entries from when tracking began. Paper reviews are self-reported. A book check measures understanding of the story. &ldquo;Read alone&rdquo; means they chose to read it themselves.</p>
  </section>;
}

const LISTS = [["tricky","Needs practice","Tapped to hear it, or not read or spelled right yet."],["practicing","Getting there","Right without help on one day."],["sure","Right on different days","Right without help on two or more days, with no trouble since."]] as const;
function WordList({words}:{words:TrackRecord["words"]}) {
  const [open,setOpen]=useState<Record<string,boolean>>({});
  if (!words.length) return null;
  return <>
    <h3 className="text-xl font-bold">Words</h3>
    <p className="text-sm">Words from books and spelling games, all time. A tap counts as asking for help. Words read without listening or tapping aren&apos;t here, because we can&apos;t tell how they went.</p>
    <dl className="mb-4 mt-2 grid gap-3">{LISTS.map(([level,name,about])=>{
      const all=words.filter(w=>w.level===level);
      const key=(w:typeof all[number])=>w.word+w.spelled;
      return <div key={level} className="rounded-xl bg-white p-3">
        <dt className="font-bold">{name} ({all.length}) <span className="block text-sm font-normal">{about}</span></dt>
        {all.length>0 && <dd className="mt-2 flex flex-wrap gap-2">
          {all.slice(0,open[level]?undefined:24).map(w=><span key={key(w)} className="rounded-lg border px-2 py-1"><strong>{w.word}</strong>{w.spelled && " (spelling)"}{level==="tricky" && w.help+w.missed>1 && <span className="text-sm"> · {w.help+w.missed} times</span>}</span>)}
          {all.length>24 && !open[level] && <button type="button" className="px-2 py-1 underline" onClick={()=>setOpen({...open,[level]:true})}>Show all {all.length}</button>}
        </dd>}
      </div>;
    })}</dl>
  </>;
}
