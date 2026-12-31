"use client";

// Before a job: what you need to know, then three questions. You can't get
// stuck. A wrong answer explains itself and lets you try again.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { BOT_NAMES } from "@/lib/lula/outpost/bots";
import type { Job } from "@/lib/lula/outpost/jobs";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { Panel } from "@/components/lula/center/panel";

export function Briefing({ job, crew, onGo, onClose }: { job: Job; crew: number; onGo: () => void; onClose: () => void }) {
  const save = useLula();
  const [known] = useState(() => save.done.includes(`clr:${job.id}`));
  const [at, setAt] = useState(known ? 99 : 0);
  const [said, setSaid] = useState<number | null>(null);
  const cards = job.learn.length;
  const total = cards + job.quiz.length;
  const q = job.quiz[at - cards];
  return (
    <Panel title={job.name} onClose={onClose}>
      {at < total && (
        <div className="mb-5 flex gap-1.5" role="progressbar" aria-label="Briefing" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn("h-2 flex-1 rounded-full", i < at ? "bg-[var(--gold)]" : i === at ? "bg-white" : "bg-[var(--panel)]")} />
          ))}
        </div>
      )}
      {at < cards ? (
        <div>
          {at === 0 && <p className="mb-5 text-lg leading-relaxed">{job.call}</p>}
          <h3 className="text-2xl font-extrabold">{job.learn[at].t}</h3>
          <p className="mt-2 text-lg leading-relaxed">{job.learn[at].d}</p>
          <button type="button" className="lula-btn mt-6" onClick={() => setAt(at + 1)}>
            {at + 1 < cards ? "Next" : "Get cleared for the job"}
          </button>
        </div>
      ) : q ? (
        <div>
          <h3 className="text-xl font-extrabold leading-snug">{q.q}</h3>
          <div className="mt-4 space-y-2.5">
            {q.options.map((o, i) => (
              <button
                key={o}
                type="button"
                disabled={said === q.right}
                onClick={() => {
                  setSaid(i);
                  (i === q.right ? sfx.right : sfx.wrong)();
                }}
                className={cn("min-h-12 w-full rounded-xl bg-white px-4 py-2.5 text-left font-semibold text-[var(--ink)]", said === i && (i === q.right ? "bg-[#8DEBC5]" : "bg-[#FFB3A1]"))}
              >
                {o}
              </button>
            ))}
          </div>
          <p className="mt-4 min-h-7 text-lg" aria-live="polite">
            {said === null ? "" : said === q.right ? q.why : "Not that one. Try again."}
          </p>
          {said === q.right && (
            <button
              type="button"
              className="lula-btn mt-3"
              onClick={() => {
                setSaid(null);
                setAt(at + 1);
                if (at + 1 === total && doneOnce(`clr:${job.id}`)) award(job.bucket, 15, { title: job.name, skill: "Briefing" });
              }}
            >
              Next
            </button>
          )}
        </div>
      ) : (
        <div>
          <p className="text-lg leading-relaxed">{known ? job.call : "You're cleared. That's 15 points."}</p>
          <p className="mt-4 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">
            <strong className="text-[#FFB3A1]">Heads up:</strong> a stray signal scrambled {job.waves} robots out there, mostly {BOT_NAMES[job.rogue]}s. Your pulse resets them. When one swells up, move.
          </p>
          <button type="button" className="lula-btn mt-6 w-full text-lg" onClick={onGo} autoFocus>
            {crew > 0 ? "Go with your crew" : "Take the job"}
          </button>
        </div>
      )}
    </Panel>
  );
}
