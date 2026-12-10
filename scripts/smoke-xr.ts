/**
 * XR practice smoke test: the headset half of the simulator's mock test
 * (forever-forward-lab/mock/test.js), run against this site.
 *
 *   npx tsx scripts/smoke-xr.ts --offline              # the rules only, no site or database
 *   npx tsx scripts/smoke-xr.ts                        # + headset endpoints on http://localhost:3000
 *   XR_SMOKE_TEST_DB=1 npx tsx scripts/smoke-xr.ts --class <cohortId>
 *                                                      # + a full pair / job / result cycle in that class
 *
 * The full cycle writes to the database in .env.local (one headset row and a
 * few job rows, removed at the end), so it only runs against a TEST project
 * with migrations up to 029 applied:
 * it refuses unless XR_SMOKE_TEST_DB=1 is set, and the class's org must have
 * XR practice switched on. Never point it at the live site's database.
 * Exits 1 if anything fails.
 */
import { createHash, randomBytes } from "crypto";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { XR_CODE_ALPHABET, XR_CODE_LENGTH, validateResult } from "../lib/network/xr";

config({ path: resolve(process.cwd(), ".env.local"), quiet: true });

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] ?? null : null;
};
const BASE = (arg("--base") ?? "http://localhost:3000").replace(/\/$/, "");
const OFFLINE = args.includes("--offline");
const CLASS_ID = arg("--class");

const failures: string[] = [];
let passed = 0;
function check(ok: boolean, what: string) {
  if (ok) passed += 1;
  else failures.push(what);
}

/* ---------- the rules ---------- */
function rules() {
  const good = { done: true, errors: [], hintsUsed: 0, seconds: 120 };
  check(validateResult(good) === null, "a good result is accepted");
  check(validateResult(null) === "bad_json", "null is bad_json");
  check(validateResult([]) === "bad_json", "an array is bad_json");
  check(validateResult({ ...good, done: "yes" }) === "done_must_be_boolean", "done must be boolean");
  check(validateResult({ ...good, errors: ["made_up"] }) === "unknown_error_code", "unknown error codes are refused");
  check(validateResult({ ...good, errors: ["wrong_drive", "wrong_port"] }) === null, "known error codes are accepted");
  check(validateResult({ ...good, hintsUsed: -1 }) === "bad_hints", "negative hints refused");
  check(validateResult({ ...good, hintsUsed: 1.5 }) === "bad_hints", "fractional hints refused");
  check(validateResult({ ...good, seconds: 86401 }) === "bad_seconds", "over a day refused");
  check(validateResult({ ...good, memberId: "x" }) === "no_member_data_allowed", "member id refused");
  check(validateResult({ ...good, fullName: "x" }) === "no_member_data_allowed", "full name refused");
  check(XR_CODE_LENGTH === 6 && !/[0O1IL2Z5S8B]/.test(XR_CODE_ALPHABET), "code alphabet has no look-alikes");
}

/* ---------- HTTP helpers ---------- */
async function call(method: string, path: string, opts: { token?: string; json?: unknown; body?: Buffer } = {}) {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.body) {
    headers["Content-Type"] = "image/jpeg";
    body = new Uint8Array(opts.body);
  }
  const res = await fetch(BASE + path, { method, headers, body });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* not JSON */
  }
  return { status: res.status, data };
}

/* ---------- headset endpoints that need no pairing ---------- */
async function endpoints(): Promise<{ deviceId: string; code: string } | null> {
  const start = await call("POST", "/api/xr/pair/start");
  check(start.status === 200, `pair/start answers 200 (got ${start.status})`);
  const deviceId = String(start.data.deviceId ?? "");
  const code = String(start.data.code ?? "");
  check(code.length === 6 && [...code].every((c) => XR_CODE_ALPHABET.includes(c)), "pair/start gives a 6-character code");
  check(start.data.expiresInSeconds === 600, "codes last 10 minutes");

  const pending = await call("GET", `/api/xr/pair/status?device=${encodeURIComponent(deviceId)}`);
  check(pending.status === 200 && pending.data.status === "pending", "pair/status is pending before pairing");
  const unknown = await call("GET", "/api/xr/pair/status?device=nope");
  check(unknown.status === 404 && unknown.data.error === "unknown_device", "pair/status 404 for an unknown headset");

  for (const [method, path] of [
    ["GET", "/api/xr/turn"],
    ["POST", "/api/xr/bye"],
    ["POST", "/api/xr/turn/nope/result"],
  ] as const) {
    const none = await call(method, path, method === "POST" ? { json: {} } : {});
    check(none.status === 401 && none.data.error === "bad_token", `${path} refuses no token`);
    const bad = await call(method, path, { token: "not-a-token", ...(method === "POST" ? { json: {} } : {}) });
    check(bad.status === 401 && bad.data.error === "bad_token", `${path} refuses a bad token`);
  }
  const view = await call("POST", "/api/xr/view", { token: "not-a-token", body: Buffer.from([0xff, 0xd8, 0, 0]) });
  check(view.status === 401, "view refuses a bad token");
  const state = await call("GET", "/api/network/xr/state?org=x&class=y");
  check(state.status === 403, "instructor state refuses a signed-out caller");
  const picture = await call("GET", "/api/network/xr/view/x?org=x&class=y");
  check(picture.status === 403, "instructor picture refuses a signed-out caller");
  return deviceId ? { deviceId, code } : null;
}

/* ---------- full cycle in a test class (service role stands in for the instructor) ---------- */
async function cycle(device: { deviceId: string }, classId: string) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: cohort } = await db.from("net_cohorts").select("id, org_id").eq("id", classId).maybeSingle();
  if (!cohort) {
    failures.push("--class: no such class");
    return;
  }
  const { data: enrollment } = await db.from("net_enrollments").select("id").eq("cohort_id", classId).limit(1).maybeSingle();
  if (!enrollment) {
    failures.push("--class: the class has no learners");
    return;
  }

  // Pair, as pairHeadset does.
  const token = randomBytes(24).toString("base64url");
  const now = new Date().toISOString();
  await db
    .from("net_xr_devices")
    .update({
      code: null,
      code_expires_at: null,
      org_id: cohort.org_id,
      cohort_id: classId,
      name: "Smoke test headset",
      token_hash: createHash("sha256").update(token).digest("hex"),
      token_pickup: token,
      token_expires_at: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      paired_at: now,
      last_seen_at: now,
    })
    .eq("id", device.deviceId);
  const turnIds: string[] = [];
  try {
    const paired = await call("GET", `/api/xr/pair/status?device=${device.deviceId}`);
    check(paired.status === 200 && paired.data.status === "paired" && paired.data.token === token, "pair/status hands over the token");

    const idle = await call("GET", "/api/xr/turn", { token });
    if (idle.status === 401) {
      failures.push("the class's org has XR practice switched off (turn it on for the test org first)");
      return;
    }
    check(idle.status === 200 && idle.data.turn === null, "a paired headset with nothing assigned gets turn: null");
    const again = await call("GET", `/api/xr/pair/status?device=${device.deviceId}`);
    check(again.status === 404, "the token can't be collected again once used");

    // Start a job, as startTurn does.
    const turnId = "t-smoke-" + randomBytes(4).toString("hex");
    turnIds.push(turnId);
    await db.from("net_xr_turns").insert({
      id: turnId,
      device_id: device.deviceId,
      org_id: cohort.org_id,
      cohort_id: classId,
      enrollment_id: enrollment.id,
      first_name: "Thomas",
      module: "lab_power",
      stage: 2,
      theme: "ember",
    });
    const second = await db.from("net_xr_turns").insert({
      id: turnId + "b",
      device_id: device.deviceId,
      org_id: cohort.org_id,
      cohort_id: classId,
      enrollment_id: enrollment.id,
      first_name: "Thomas",
      module: "lab_power",
    });
    check(second.error?.code === "23505", "the database refuses a second running job on one headset");

    const got = await call("GET", "/api/xr/turn", { token });
    const turn = got.data.turn as Record<string, unknown> | null;
    check(!!turn && turn.id === turnId && turn.firstName === "Thomas" && turn.control === "run", "the headset gets its job");
    check(!!turn && Object.keys(turn).sort().join() === "control,firstName,id,module,stage,theme,version,watch", "the job carries nothing else about the learner");

    const notWatching = await call("POST", "/api/xr/view", { token, body: Buffer.from([0xff, 0xd8, 1, 2]) });
    check(notWatching.status === 409 && notWatching.data.error === "not_watching", "view refused while not watching");
    await db.from("net_xr_turns").update({ watch: true, watch_until: new Date(Date.now() + 600000).toISOString(), view_fetched_at: now }).eq("id", turnId);
    const notJpeg = await call("POST", "/api/xr/view", { token, body: Buffer.from("hello") });
    check(notJpeg.status === 400 && notJpeg.data.error === "not_a_jpeg", "view refuses a non-JPEG");
    const jpeg = await call("POST", "/api/xr/view", { token, body: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
    check(jpeg.status === 204, `view accepts a JPEG while watching (got ${jpeg.status})`);

    const result = { done: true, errors: ["wrong_port"], hintsUsed: 1, seconds: 95 };
    const badResult = await call("POST", `/api/xr/turn/${turnId}/result`, { token, json: { ...result, memberId: "m1" } });
    check(badResult.status === 400 && badResult.data.error === "no_member_data_allowed", "a result naming a member is refused");
    const sent = await call("POST", `/api/xr/turn/${turnId}/result`, { token, json: result });
    check(sent.status === 202 && sent.data.status === "awaiting_confirmation", "a result is accepted and waits for the instructor");
    const repeat = await call("POST", `/api/xr/turn/${turnId}/result`, { token, json: result });
    check(repeat.status === 200 && repeat.data.status === "awaiting_confirmation", "a repeated result is answered 200");
    const unknownTurn = await call("POST", "/api/xr/turn/nope/result", { token, json: result });
    check(unknownTurn.status === 404 && unknownTurn.data.error === "unknown_turn", "a result for an unknown job is 404");
    const { data: row } = await db.from("net_xr_turns").select("status, watch, hints_used").eq("id", turnId).maybeSingle();
    check(row?.status === "awaiting_confirmation" && row.watch === false && row.hints_used === 1, "the stored job ended and stopped watching");
    const freed = await call("GET", "/api/xr/turn", { token });
    check(freed.status === 200 && freed.data.turn === null, "the headset is free again");

    const bye = await call("POST", "/api/xr/bye", { token });
    check(bye.status === 200 && bye.data.ok === true, "bye is accepted");
    // Org headsets stay paired between classes: the site never answers 410 session_ended.
    const back = await call("GET", "/api/xr/turn", { token });
    check(back.status === 200 && back.data.turn === null, "after bye the headset can poll again (never 410)");

    // A result still in the outbox for a job whose headset was removed (device_id cleared) is accepted, and marked late.
    const orphanId = "t-smoke-" + randomBytes(4).toString("hex");
    turnIds.push(orphanId);
    await db.from("net_xr_turns").insert({
      id: orphanId,
      device_id: null,
      org_id: cohort.org_id,
      cohort_id: classId,
      enrollment_id: enrollment.id,
      first_name: "Thomas",
      module: "lab_power",
      status: "interrupted",
      end_reason: "The headset was removed.",
      ended_at: new Date().toISOString(),
    });
    const late = await call("POST", `/api/xr/turn/${orphanId}/result`, { token, json: result });
    check(late.status === 202, `a late result for the org's own job is accepted (got ${late.status})`);
    const { data: lateRow } = await db.from("net_xr_turns").select("status, result_late").eq("id", orphanId).maybeSingle();
    check(lateRow?.status === "awaiting_confirmation" && lateRow.result_late === "reconnected", "the late result is marked for the instructor");
  } finally {
    if (turnIds.length) await db.from("net_xr_turns").delete().in("id", [...turnIds, turnIds[0] + "b"]);
    await db.storage.from("xr-view").remove([`${device.deviceId}.jpg`]);
    await db.from("net_xr_devices").delete().eq("id", device.deviceId);
  }
}

async function main() {
  rules();
  if (!OFFLINE) {
    const device = await endpoints();
    if (CLASS_ID) {
      if (process.env.XR_SMOKE_TEST_DB !== "1") {
        failures.push("--class writes to the database: set XR_SMOKE_TEST_DB=1, and only for a test project");
      } else if (device) {
        await cycle(device, CLASS_ID);
      }
    }
  }
  console.log(`${passed} passed, ${failures.length} failed`);
  for (const f of failures) console.log("  FAIL " + f);
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
