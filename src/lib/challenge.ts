/**
 * Unbreakable 30 (free 30-day challenge). The public link app.patricksimiglai.com/unbreakable remembers
 * (on this device) that the person came for the challenge, so sign-up shows the challenge version.
 */
import { CHALLENGE_LENGTH } from '../content/challenge';
import { todayKey } from './dates';

export const CHALLENGE_PATH = '/unbreakable';
/** The current round (must match challenge_cohort_start() in the database). Sign-ups until a week after join it. */
export const COHORT_START = '2027-01-01';
export const joinsCohort = (today = todayKey()) => challengeDay(COHORT_START, today) <= 7;
const KEY = 'ps-challenge';

export function rememberChallenge() {
  try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
}
export function cameForChallenge() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
export function forgetChallenge() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** Day number today (1 = start date). */
export const challengeDay = (start: string, today = todayKey()) => Math.round((Date.parse(today) - Date.parse(start)) / 86_400_000) + 1;
/** A few days after day 30 to finish the finale and catch up. */
export const GRACE_DAYS = 3;
/** Participants get Basis (and Team) from sign-up until 2 days after day 30, like is_member() in the database. */
export const inChallengeWindow = (start: string | null | undefined, today = todayKey()) => {
  if (!start) return false;
  const n = challengeDay(start, today);
  return n >= -13 && n <= CHALLENGE_LENGTH + 3;
};
export const challengeRunning = (start: string | null | undefined) => !!start && challengeDay(start) <= CHALLENGE_LENGTH + GRACE_DAYS;
