// "Say It": a short conversation with a made-up person, one turn at a time.
// Each turn the other person says something; the learner picks one of three
// replies. One works, with a one-line why. A weak reply takes the talk
// somewhere realistic (never a dead end), and the learner tries the turn again.
// The end shows how it went and "the words that worked", to copy for real life.
//
// The settings live in settings-*.ts, one file per course group; this file
// lists them, picks one with `config.setting`, and holds the helpers. Nothing
// a learner picks is sent anywhere or kept beyond this device.

import type { Reply, SaySetting, Turn } from "./types";
import {
  BUILT_TO_LAST_FAMILY_TALK,
  CREDIT_COMEBACK_COLLECTOR,
  KEYS_APPRAISAL,
  MONEY_FORWARD_LOWER_RATE,
  OWN_IT_OFFER,
  OWN_IT_PRICE,
  OWN_IT_TEEN_PRICE,
} from "./settings-money";
import {
  BEFORE_YOU_SIGN_ADD_ON,
  BEFORE_YOU_SIGN_REPAIR,
  HANG_UP_LOOK_UP_BANK,
  HANG_UP_LOOK_UP_GRANDCHILD,
} from "./settings-quick";
import {
  IN_YOUR_CORNER_CONFERENCE,
  IN_YOUR_CORNER_EVALUATION,
  LAUNCH_YEAR_COUNSELOR,
  MOTHER_FORWARD_PUMPING,
} from "./settings-family";
import {
  HEAVY_DAYS_ASK_HELP,
  HEAVY_DAYS_FRIEND,
  HEAVY_DAYS_SCHEDULE,
  HEAVY_DAYS_TEEN_ADULT,
  HEAVY_DAYS_TEEN_POST,
  KNOW_YOUR_NUMBERS_CLINIC,
  KNOW_YOUR_NUMBERS_VISIT,
} from "./settings-health";
import {
  FIRST_TICKET_ANGRY,
  FIRST_TICKET_CALL,
  FIRST_TICKET_RESET,
  FRESH_START_RECORD,
  GET_HIRED_INTERVIEW,
  TRY_THE_JOB_CARE,
  TRY_THE_JOB_SECURITY,
} from "./settings-careers";

export type { Reply, SayNote, SaySetting, SayTask, Turn } from "./types";

const ALL: SaySetting[] = [
  // Money
  MONEY_FORWARD_LOWER_RATE,
  CREDIT_COMEBACK_COLLECTOR,
  KEYS_APPRAISAL,
  BUILT_TO_LAST_FAMILY_TALK,
  OWN_IT_OFFER,
  OWN_IT_PRICE,
  OWN_IT_TEEN_PRICE,
  // Quick wins
  BEFORE_YOU_SIGN_REPAIR,
  BEFORE_YOU_SIGN_ADD_ON,
  HANG_UP_LOOK_UP_GRANDCHILD,
  HANG_UP_LOOK_UP_BANK,
  // Family and youth
  MOTHER_FORWARD_PUMPING,
  IN_YOUR_CORNER_EVALUATION,
  IN_YOUR_CORNER_CONFERENCE,
  LAUNCH_YEAR_COUNSELOR,
  // Health and life
  KNOW_YOUR_NUMBERS_CLINIC,
  KNOW_YOUR_NUMBERS_VISIT,
  HEAVY_DAYS_SCHEDULE,
  HEAVY_DAYS_ASK_HELP,
  HEAVY_DAYS_FRIEND,
  HEAVY_DAYS_TEEN_ADULT,
  HEAVY_DAYS_TEEN_POST,
  // Careers
  FIRST_TICKET_CALL,
  FIRST_TICKET_RESET,
  FIRST_TICKET_ANGRY,
  FRESH_START_RECORD,
  GET_HIRED_INTERVIEW,
  TRY_THE_JOB_CARE,
  TRY_THE_JOB_SECURITY,
];

export const SETTINGS: Record<string, SaySetting> = Object.fromEntries(ALL.map((s) => [s.id, s]));

export const DEFAULT_SETTING = MONEY_FORWARD_LOWER_RATE.id;

export function settingFor(config: Record<string, unknown>): SaySetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  return SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
}

/** The index of the reply that works on a turn. */
export function workingIndex(turn: Turn): number {
  const i = turn.replies.findIndex((r) => r.works);
  return i < 0 ? 0 : i;
}

export function workingReply(turn: Turn): Reply {
  return turn.replies[workingIndex(turn)];
}

/**
 * The order the three replies are shown in: turned a different amount each
 * turn and each run, so the one that works isn't always in the same place.
 * Deterministic, so the server and the browser agree.
 */
export function replyOrder(turnIndex: number, run: number): number[] {
  const shift = (turnIndex * 2 + run) % 3;
  return [0, 1, 2].map((i) => (i + shift) % 3);
}

/**
 * "The words that worked": each turn's working reply, with stage directions in
 * [brackets] taken out. A reply that is all direction (writing a ticket, a
 * hand-off note) keeps its words, without the brackets.
 */
export function wordsThatWorked(setting: SaySetting): string[] {
  return setting.turns
    .map((t) => {
      const text = workingReply(t).text;
      const spoken = text.replace(/\[[^\]]*\]/g, "").replace(/\s{2,}/g, " ").trim();
      return spoken || text.replace(/[[\]]/g, "").trim();
    })
    .filter((w) => w.length > 0);
}
