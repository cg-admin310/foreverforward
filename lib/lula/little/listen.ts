"use client";

// Hears a kid read, with the speech tool that's already in the browser.
//
// - "device": this browser can turn speech into words by itself. The sound
//   never leaves the device (Chrome and Edge on a computer, so far).
// - "service": it can't, or won't say. The sound may go to the company that
//   makes the browser, so this takes a parent's yes first (lula_kids.listen).
//
// We never record, receive or keep the sound, or the words that were said.
// Only the book's own words, and whether each was heard, leave this file.

import { useCallback, useEffect, useRef, useState } from "react";
import { bare, both, heardOn, type PageWord } from "./heard";
import { lettersIn } from "../tracks/letters";
import { hush } from "./say";

interface Alt { transcript: string }
interface Result extends ArrayLike<Alt> { isFinal: boolean }
interface Ears {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  phrases?: unknown;
  onresult: ((e: { results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface EarsMaker {
  new (): Ears;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
}
type Browser = { SpeechRecognition?: EarsMaker; webkitSpeechRecognition?: EarsMaker; SpeechRecognitionPhrase?: new (phrase: string, boost: number) => unknown };
const LOCAL = { langs: ["en-US"], processLocally: true };
const maker = () => {
  const b = window as unknown as Browser;
  return b.SpeechRecognition ?? b.webkitSpeechRecognition ?? null;
};

/** "get": it can listen on its own, once it downloads the words for English. */
export type Way = "device" | "get" | "service";
/** How this browser can listen. Undefined while we find out, null when it can't. */
export function useWay(): Way | null | undefined {
  const [way, setWay] = useState<Way | null>();
  useEffect(() => {
    let here = true;
    (async (): Promise<Way | null> => {
      const E = maker();
      if (!E || !window.isSecureContext) return null;
      const can = E.available ? await E.available(LOCAL).catch(() => "unavailable") : "unavailable";
      return can === "available" ? "device" : (can === "downloadable" || can === "downloading") && E.install ? "get" : "service";
    })().then((w) => here && setWay(w));
    return () => void (here = false);
  }, []);
  return way;
}

export type Listening = "off" | "getting" | "on" | "done";
const TROUBLE: Record<string, string> = {
  "not-allowed": "I can't hear you yet. Ask a grown-up to let this page use the microphone.",
  "audio-capture": "I can't find a microphone. Ask a grown-up to check it.",
  "no-speech": "I didn't hear anything. Move a little closer and try again.",
  network: "I can't listen without the internet. You can still read it yourself.",
};
const LONGEST = 90_000;
/** One past the last word that was heard. */
const reached = (got: boolean[], words: PageWord[]) => got.findLastIndex((x, i) => x && !!words[i].sound) + 1;

/** `loose` is for a game's password: a close word counts as heard. `exact` is still only the words it heard exactly, for the record. */
export function useListen(words: PageWord[], names: Set<string>, way: Way | null | undefined, onDone: (got: boolean[], upTo: number, left: boolean, exact: boolean[]) => void, loose = false) {
  const [state, setState] = useState<Listening>("off");
  const [got, setGot] = useState<boolean[]>(() => words.map((w) => !w.sound));
  const [trouble, setTrouble] = useState<string | null>(null);
  const ears = useRef<Ears | null>(null);
  const gone = useRef(false);
  const sure = useRef(got);
  const exact = useRef(got);
  /** Words before this one have been reached. Later ones haven't been read yet, so they aren't missed. */
  const [upTo, setUpTo] = useState(0);
  /** They said they're done, so anything not heard was missed. */
  const saidDone = useRef(false);
  /** What's been heard so far, for when they turn the page first. */
  const live = useRef<boolean[] | null>(null);
  const tell = useRef(onDone);
  useEffect(() => void (tell.current = onDone), [onDone]);

  // The mic goes off with the page, and when they switch to something else.
  useEffect(() => {
    gone.current = false;
    const away = () => document.hidden && ears.current?.stop();
    document.addEventListener("visibilitychange", away);
    return () => {
      gone.current = true;
      document.removeEventListener("visibilitychange", away);
      ears.current?.abort();
      ears.current = null;
      // They turned the page or left while it was listening. What they read still counts.
      if (live.current) tell.current(live.current, reached(live.current, words), true, loose ? exact.current : live.current);
      live.current = null;
    };
  }, [words, loose]);

  const start = useCallback(async () => {
    const E = maker();
    if (!E || !way || ears.current) return;
    hush();
    saidDone.current = false;
    setTrouble(null);
    if (way === "get") {
      setState("getting");
      const ok = await E.install!(LOCAL).catch(() => false);
      if (gone.current) return;
      if (!ok) {
        setState("off");
        return setTrouble("I couldn't get ready to listen. You can still read it yourself.");
      }
    }
    const open = (hints: boolean) => {
      const e = new E();
      ears.current = e;
      e.lang = "en-US";
      e.continuous = true;
      e.interimResults = true;
      e.maxAlternatives = 3;
      if (way !== "service") e.processLocally = true;
      const Phrase = (window as unknown as Browser).SpeechRecognitionPhrase;
      // Tell it which words are on the page, so "Mango" isn't a surprise.
      if (hints && Phrase && way !== "service") {
        try {
          e.phrases = [...new Set(words.filter((w) => w.sound).map((w) => bare(w.text)))].map((w) => new Phrase(w, 2));
        } catch {}
      }
      const before = sure.current;
      let now = before;
      let heardAny = false;
      let wrong: string | null = null;
      e.onresult = ({ results }) => {
        const all = Array.from(results);
        heardAny = true;
        const line = (rows: Result[]) => rows.map((r) => r[0]?.transcript ?? "").join(" ");
        const firm = all.filter((r) => r.isFinal);
        const on = (said: string) => {
          // What it heard word for word, kept apart from what was close enough.
          if (loose) exact.current = both(exact.current, heardOn(words, said, names));
          return heardOn(words, said, names, loose);
        };
        let firmGot = both(before, on(line(firm)));
        // Its second and third guesses count too. Kids' voices are hard for it.
        firm.forEach((r, i) => Array.from(r).slice(1).forEach((alt) => (firmGot = both(firmGot, on([line(firm.slice(0, i)), alt.transcript, line(firm.slice(i + 1))].join(" "))))));
        sure.current = firmGot;
        // Some browsers stop without ever being sure, so keep the last guess too.
        now = both(firmGot, on(line(all)));
        live.current = now;
        setGot(now);
        if (firmGot.every(Boolean)) e.stop();
      };
      e.onerror = ({ error }) => void (wrong = error);
      const clock = setTimeout(() => e.stop(), LONGEST);
      e.onend = () => {
        clearTimeout(clock);
        if (ears.current === e) ears.current = null;
        if (gone.current) return;
        live.current = null;
        if (wrong === "phrases-not-supported" && hints) return open(false);
        if (!heardAny) {
          setState("off");
          return setTrouble(TROUBLE[wrong === "service-not-allowed" ? "not-allowed" : (wrong ?? "no-speech")] ?? "I couldn't listen this time. You can still read it yourself.");
        }
        sure.current = now;
        setGot(now);
        const end = saidDone.current ? words.length : reached(now, words);
        setUpTo(end);
        setState("done");
        tell.current(now, end, false, loose ? exact.current : now);
      };
      try {
        e.start();
        setState("on");
      } catch {
        clearTimeout(clock);
        ears.current = null;
        setState("off");
        setTrouble("I couldn't listen this time. You can still read it yourself.");
      }
    };
    open(true);
  }, [way, words, names, loose]);
  const stop = useCallback(() => ears.current?.stop(), []);
  const finish = useCallback(() => {
    saidDone.current = true;
    ears.current?.stop();
  }, []);
  return { state, got, upTo, trouble, start, stop, finish };
}

/** Hears letters said one at a time. `onLetters` gets what it has so far, and the kid fixes it before it counts. */
export function useLetters(word: string, way: Way | null | undefined, onLetters: (letters: string) => void) {
  const [state, setState] = useState<Listening>("off");
  const [trouble, setTrouble] = useState<string | null>(null);
  const ears = useRef<Ears | null>(null);
  const gone = useRef(false);
  const tell = useRef(onLetters);
  useEffect(() => void (tell.current = onLetters), [onLetters]);
  useEffect(() => {
    gone.current = false;
    const away = () => document.hidden && ears.current?.stop();
    document.addEventListener("visibilitychange", away);
    return () => {
      gone.current = true;
      document.removeEventListener("visibilitychange", away);
      ears.current?.abort();
      ears.current = null;
    };
  }, [word]);
  const start = async () => {
    const E = maker();
    if (!E || !way || ears.current) return;
    hush();
    setTrouble(null);
    if (way === "get") {
      setState("getting");
      const ok = await E.install!(LOCAL).catch(() => false);
      if (gone.current) return;
      if (!ok) {
        setState("off");
        return setTrouble("I couldn't get ready to listen. You can put the letters in yourself.");
      }
    }
    const e = new E();
    ears.current = e;
    e.lang = "en-US";
    e.continuous = true;
    e.interimResults = true;
    e.maxAlternatives = 3;
    if (way !== "service") e.processLocally = true;
    let any = false, heard = "", wrong: string | null = null;
    e.onresult = ({ results }) => {
      any = true;
      // Each stretch of talking, read the way that has the most letters in it.
      heard = Array.from(results).map((r) => Array.from(r).map((alt) => lettersIn(alt.transcript, word)).reduce((a, b) => (b.length > a.length ? b : a), "")).join("");
      if (heard) tell.current(heard.slice(0, 24));
    };
    e.onerror = ({ error }) => void (wrong = error);
    const clock = setTimeout(() => e.stop(), 30_000);
    e.onend = () => {
      clearTimeout(clock);
      if (ears.current === e) ears.current = null;
      if (gone.current) return;
      setState(heard ? "done" : "off");
      if (!heard) setTrouble(any ? "I heard you, but not the letters. Say them one at a time, with a little stop between." : (TROUBLE[wrong === "service-not-allowed" ? "not-allowed" : (wrong ?? "no-speech")] ?? "I couldn't listen this time. You can put the letters in yourself.").replace("read it yourself", "put the letters in yourself"));
    };
    try {
      e.start();
      setState("on");
    } catch {
      clearTimeout(clock);
      ears.current = null;
      setState("off");
      setTrouble("I couldn't listen this time. You can put the letters in yourself.");
    }
  };
  return { state, trouble, start, stop: () => ears.current?.stop() };
}
