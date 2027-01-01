import "server-only";
// The loop both Travis chats run on: Claude answers, asks for a tool, we run
// it, and it goes on until it's done. Text streams to the page as it's
// written. Nothing here sends, books or saves anything a person didn't
// approve: those tools only write a draft.
//
// Past turns are replayed as plain text (no old tool calls or thinking), so
// Travis looks a case up again each turn and always works from today's data.

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { ChatMessage, TravisEvent } from "@/lib/travis/types";

export const TRAVIS_MODEL = "claude-opus-5-6";
const MAX_ROUNDS = 8;

export function travisEnabled(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export interface TravisTool {
  name: string;
  description: string;
  /** Shown to the person while it runs ("Reading the case"). */
  status: string;
  input: z.ZodType;
  run: (input: never) => Promise<unknown>;
}

/** Keeps `input` and `run` in step without repeating the type. */
export function tool<S extends z.ZodType>(t: {
  name: string;
  description: string;
  status: string;
  input: S;
  run: (input: z.infer<S>) => Promise<unknown>;
}): TravisTool {
  return t as unknown as TravisTool;
}

export async function runTravis(opts: {
  system: string;
  /** Facts that change (today's date, which case is open). Kept out of the system prompt so it caches. */
  context: string;
  history: ChatMessage[];
  message: string;
  tools: TravisTool[];
  emit: (e: TravisEvent) => void;
  signal?: AbortSignal;
  effort?: "low" | "medium";
  maxTokens?: number;
}): Promise<string> {
  const client = new Anthropic();
  const tools = opts.tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: z.toJSONSchema(t.input) as Anthropic.Beta.BetaTool.InputSchema,
  }));
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...opts.history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: `<context>\n${opts.context}\n</context>\n\n${opts.message}` },
  ];

  let said = "";
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const body = {
      model: TRAVIS_MODEL,
      max_tokens: opts.maxTokens ?? 16000,
      output_config: { effort: opts.effort ?? ("medium" as const) },
      system: [{ type: "text" as const, text: opts.system, cache_control: { type: "ephemeral" as const } }],
      tools,
      messages,
      // If a safety check declines a turn, the API retries it on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    };
    const stream = client.beta.messages.stream(body, { signal: opts.signal });
    let first = true;
    stream.on("text", (d) => {
      // A new round starts a new paragraph.
      const text = first && said && !said.endsWith("\n") ? `\n\n${d}` : d;
      first = false;
      said += text;
      opts.emit({ t: "text", d: text });
    });
    const message = await stream.finalMessage();

    if (message.stop_reason === "refusal") {
      const line = `${said ? "\n\n" : ""}I can't help with that one. Please bring it to a person on the team.`;
      opts.emit({ t: "text", d: line });
      return said + line;
    }
    if (message.stop_reason !== "tool_use") {
      if (!said.trim()) throw new Error(`Travis stopped with nothing to say (${message.stop_reason})`);
      return said;
    }

    messages.push({ role: "assistant", content: message.content });
    const calls = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const call of calls) {
      const t = opts.tools.find((x) => x.name === call.name);
      const parsed = t?.input.safeParse(call.input);
      if (!t || !parsed?.success) {
        const why = parsed && !parsed.success ? z.prettifyError(parsed.error) : "No such tool.";
        results.push({ type: "tool_result", tool_use_id: call.id, is_error: true, content: why });
        continue;
      }
      opts.emit({ t: "status", d: t.status });
      try {
        const out = await t.run(parsed.data as never);
        results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(out ?? { ok: true }) });
      } catch (err) {
        console.error(`Travis tool ${call.name} failed:`, err);
        results.push({ type: "tool_result", tool_use_id: call.id, is_error: true, content: "That lookup failed. Say so plainly; don't guess." });
      }
    }
    messages.push({ role: "user", content: results });
  }
  const line = "\n\nThat took more steps than I allow myself. Ask me about one part of it and I'll pick it up from there.";
  opts.emit({ t: "text", d: line });
  return said + line;
}

/** A streaming response of newline-delimited events, with errors said plainly. */
export function travisResponse(work: (emit: (e: TravisEvent) => void) => Promise<void>, name = "Travis"): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (e: TravisEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
        } catch {
          open = false; // The person closed the page; let the work finish quietly.
        }
      };
      try {
        await work(emit);
        emit({ t: "done" });
      } catch (err) {
        console.error("Travis failed:", err);
        const busy = err instanceof Anthropic.RateLimitError || (err instanceof Anthropic.APIError && (err.status ?? 0) >= 500);
        emit({ t: "error", d: busy ? `${name} is busy right now. Try again in a minute.` : `${name} couldn't finish that. Try again in a minute.` });
      }
      if (open) controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
