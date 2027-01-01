"use client";

import { useState } from "react";
import { bucket } from "@/lib/lula/buckets";
import { laDay } from "@/lib/lula/day";
import { GROWS } from "@/lib/lula/planet";
import { missedOf } from "@/lib/lula/learning";
import { award, syncNow, useLula, useSaveStatus } from "@/lib/lula/progress";
import { COUNT, numbers, patterns, secret, wordHunt } from "@/lib/lula/little/sheets";
import { BANDS, subjects, type Band, type Sheet } from "@/lib/lula/little/activities";


export function CheckWork({sheet,band,seed,peek,painted}:{
  sheet:{name:string;id:string}; band?:Band; seed:number; peek?:boolean; painted?:()=>boolean
}) {
  const [done,setDone] = useState("");
  const [paper,setPaper] = useState(false);
  const [error,setError] = useState("");
  const [today] = useState(()=>laDay(Date.now()));
  const status = useSaveStatus();
  const history = useLula().history;
  const id = painted ? "color" : sheet.id as Sheet["id"];
  const [subject,skill] = subjects[id];
  const page = [id,sheet.id,band,seed].join("-");
  const used = history.some(a=>a.page===page && a.points>0 && laDay(a.at)===today);
  const answers = id==="numbers" ? numbers(seed,band!).map(q=>String(q.answer))
    : id==="next" ? patterns(seed,band!).flatMap(q=>q.next.map(String))
    : id==="code" ? [secret(seed).text] : [];
  const of = answers.length || (id==="word-hunt" ? wordHunt(seed,band!).words.length : ["maze","robot"].includes(id)?1:0);
  const manual = paper || (!answers.length && !painted);
  const SIGN = {add:"+", times:"×", share:"÷"};
  const asks = id==="numbers" ? numbers(seed,band!).map(q=>q.kind==="count" ? "Count to "+q.a : [q.a,SIGN[q.kind],q.b].join(" ")) : answers.map((_,i)=>"Answer "+(i+1));
  const tidy = (x:string)=>x.toLowerCase().replace(/\s/g,"");
  return <section className="rounded-3xl bg-white p-5 text-lg text-[#101d38] shadow-sm print:hidden">
    <h2 className="text-2xl font-bold">{sheet.name} · {bucket(subject).name}</h2>
    <p>{skill} · Grows {GROWS[subject].many}</p>
    {done ? <p role="status" className="mt-3 font-bold">{done} {status==="guest"?"Saved on this device only.":status==="saved"?"Saved to your account.":status==="retry"?"Waiting to sync.":"Saving…"}</p> :
    <form method="post" className="mt-3 grid gap-3" onSubmit={e=>{
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      if (!manual && painted && !painted()) return setError("Color a shape first.");
      const good = answers.map((v,i)=>tidy(String(data.get("a"+i)))===tidy(v));
      const right = manual ? Number(data.get("score")) : good.filter(Boolean).length;
      const points = used ? 0 : of ? 5+Math.round(10*right/of) : 10;
      award(subject,points,{title:sheet.name, skill, page, level:band?BANDS[band]:"", mode:manual?"Paper review":painted?"Coloring":peek?"Answer key opened":"Online answers",
        ...(of?{right,of}:{}), ...(data.get("help")?{hints:1}:{}), ...(manual || id==="code" ? {} : missedOf(asks.filter((_,i)=>!good[i])))});
      setDone((of?right+" of "+of+" correct. ":"Practice recorded. ")+(used?"This page already earned points today.":"+"+points+" planet points."));
      void syncNow();
    }}>
      {(!!answers.length || painted) && <label><input type="checkbox" checked={paper} onChange={e=>{setPaper(e.target.checked);setError("")}}/> A grown-up checked my paper copy</label>}
      {manual ? <>
        {id==="robot" && <p>Count any route that reaches the goal and avoids the rocks.</p>}
        {of>0 && <label>Correct out of {of} <input className="w-20 rounded-lg border p-2" required type="number" name="score" min={0} max={of}/></label>}
        <label><input type="checkbox" required/> I reviewed the finished page with my child or student.</label>
      </> : answers.length>0 && <>
        <p>{id==="next"?"Pick the pictures or type the numbers in order.":id==="code"?"Type the secret message.":"Type your answers in order."}</p>
        <div className="flex flex-wrap gap-3">{answers.map((_,i)=><label key={i}>{i+1}. {id==="next" && isNaN(Number(answers[i])) ? <select required name={"a"+i} defaultValue="" className="rounded-lg border p-2"><option value="" disabled>Choose</option>{COUNT.map(c=><option key={c}>{c}</option>)}</select> : <input className="max-w-full rounded-lg border p-2" name={"a"+i} required pattern=".*\S.*" size={id==="code"?22:8} inputMode={id==="numbers"?"numeric":"text"}/>}</label>)}</div>
        {peek && <p>The answer key was opened. This try will be listed separately.</p>}
      </>}
      <label><input type="checkbox" name="help"/> I had help doing this.</label>
      {error && <p role="alert">{error}</p>}
      <button className="little-btn justify-self-start">{!manual && of?"Check answers":"Record finished work"}</button>
      <small>{used?"Another try will count as practice.":"Each page earns points once a day."}</small>
    </form>}
  </section>;
}
