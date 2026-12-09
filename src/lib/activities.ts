/**
 * What kind of day the training actually made it — from the synced Strava activities.
 * Keep in sync with `actualDayType` in supabase/functions/health-agent/index.ts.
 *
 *   long      a run of ≥ 20 km, or ≥ 110 min of running
 *   hardplus  a quality run with a big load (Strava relative effort ≥ 75: threshold, 20/20 …)
 *   hard      a quality run (intervals, 4x4, tempo … by name or workout type, or relative effort ≥ 30)
 *   easy      ≥ 300 kcal of training (sauna and yoga don't count)
 *   rest      less than that
 * A big training day without a quality run still needs the fuel: ≥ 2,000 training kcal counts as long, ≥ 1,200 as hard.
 */
export type Activity = {
  id: number;
  date: string;
  start_local: string;
  sport_type: string;
  name: string;
  moving_time_s: number | null;
  distance_m: number | null;
  kcal: number | null;
  avg_hr: number | null;
  relative_effort: number | null;
  workout_type: number | null;
};
export type ActualDayType = 'rest' | 'easy' | 'hard' | 'hardplus' | 'long';

const RUN = /Run$/; // Run, TrailRun, VirtualRun
const QUALITY = /interval|4x4|threshold|tempo|20\/20|speed|fartlek|hill|bakke|tærskel|stair master/i;
const NOT_TRAINING = /sauna|yoga|stretch|meditation/i;

/** Seconds of real movement: drops broken recordings (e.g. a 43-hour "stair master" with 3 km). */
const moving = (a: Activity) => {
  const s = a.moving_time_s ?? 0;
  const speed = s > 0 ? (a.distance_m ?? 0) / s : 0;
  return s > 6 * 3600 && speed < 0.3 ? 0 : s;
};

export function actualDayType(acts: Activity[]): ActualDayType | null {
  if (!acts.length) return null;
  const runs = acts.filter((a) => RUN.test(a.sport_type));
  const runKm = runs.reduce((s, a) => s + (a.distance_m ?? 0), 0) / 1000;
  const runMin = runs.reduce((s, a) => s + moving(a), 0) / 60;
  if (runKm >= 20 || runMin >= 110) return 'long';
  const quality = runs.filter((a) => a.workout_type === 3 || QUALITY.test(a.name) || (a.relative_effort ?? 0) >= 30);
  if (quality.some((a) => (a.relative_effort ?? 0) >= 75 && (a.relative_effort ?? 0) < 1000)) return 'hardplus';
  if (quality.length) return trainingKcal(acts) >= 2000 ? 'long' : 'hard';
  const kcal = trainingKcal(acts);
  if (kcal >= 2000) return 'long';
  if (kcal >= 1200) return 'hard';
  return kcal >= 300 ? 'easy' : 'rest';
}

/** Calories burned in training (Strava estimate), without sauna/yoga. */
export const trainingKcal = (acts: Activity[]) =>
  acts.filter((a) => !NOT_TRAINING.test(a.name) && !NOT_TRAINING.test(a.sport_type)).reduce((s, a) => s + (a.kcal ?? 0), 0);

/** For runs of 90 min or more: carbs to take during the run, 60–90 g per hour. */
export const duringRunCarbs = (acts: Activity[]) => {
  const longest = Math.max(0, ...acts.filter((a) => RUN.test(a.sport_type)).map(moving)) / 3600;
  return longest >= 1.5 ? { hours: longest, min: Math.round(longest * 60), max: Math.round(longest * 90) } : null;
};

export const fmtDuration = (s: number | null) => {
  if (!s) return '';
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, '0')} h` : `${m} min`;
};
