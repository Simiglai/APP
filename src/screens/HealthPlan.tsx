import { useCallback, useEffect, useState } from 'react';
import { t } from '../i18n';
import { supabase } from '../lib/supabase';
import { addDays, prettyDate, todayKey } from '../lib/dates';
import { Card } from '../ui';
import { actualDayType, duringRunCarbs, fmtDuration, trainingKcal, type Activity } from '../lib/activities';

/** Training plan, nutrition phases (build / cut) and lab results for the health agent. */

export type DayType = 'rest' | 'easy' | 'hard' | 'hardplus' | 'long';
export type Targets = { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
export type Phase = { id: string; kind: 'build' | 'cut' | 'maintain'; start_date: string; end_date: string; weekly_change_kg_min: number | null; weekly_change_kg_max: number | null; targets: Partial<Record<DayType, Targets>>; note: string };
export type PlanDay = { date: string; day_type: DayType; sessions: string };

export const DAY_TYPES: { id: DayType; label: string; icon: string }[] = [
  { id: 'rest', label: 'Rest day', icon: '⚪' },
  { id: 'easy', label: 'Easy day', icon: '🟢' },
  { id: 'hard', label: 'Hard day', icon: '🟠' },
  { id: 'hardplus', label: 'Hard day+', icon: '🔴' },
  { id: 'long', label: 'Long run', icon: '🟣' },
];
export const dayTypeLabel = (d: DayType) => {
  const x = DAY_TYPES.find((y) => y.id === d)!;
  return `${x.icon} ${t(x.label)}`;
};
const PHASE_LABEL = { build: 'Build muscle', cut: 'Cut fat', maintain: 'Performance' } as const;

/**
 * The plan, phase and targets for one day. Once Strava activities are synced for the day, what was actually
 * done sets the day type (and so the targets); before that, the plan does. Days with neither count as easy.
 */
export function useDayPlan(userId: string, date: string, refresh = 0) {
  const [state, setState] = useState<{ plan: PlanDay | null; phase: Phase | null; activities: Activity[] }>({ plan: null, phase: null, activities: [] });
  useEffect(() => {
    Promise.all([
      supabase.from('health_training_plan').select('date, day_type, sessions').eq('user_id', userId).eq('date', date).maybeSingle(),
      supabase.from('health_phases').select('*').eq('user_id', userId).lte('start_date', date).gte('end_date', date).order('start_date', { ascending: false }).limit(1),
      supabase.from('health_activities').select('id, date, start_local, sport_type, name, moving_time_s, distance_m, kcal, avg_hr, relative_effort, workout_type').eq('user_id', userId).eq('date', date).order('start_local'),
    ]).then(([{ data: plan }, { data: phases }, { data: acts }]) =>
      setState({ plan: (plan as PlanDay) ?? null, phase: ((phases as Phase[]) ?? [])[0] ?? null, activities: (acts as Activity[]) ?? [] }));
  }, [userId, date, refresh]);
  const actual = actualDayType(state.activities);
  const type: DayType = actual ?? state.plan?.day_type ?? 'easy';
  const targets = state.phase?.targets?.[type] ?? null;
  return { ...state, type, actual, targets };
}

/** Card at the top of the Log tab: planned vs. actual training, day type and phase. */
export function DayPlanCard({ plan, phase, type, actual, activities }: { plan: PlanDay | null; phase: Phase | null; type: DayType; actual: DayType | null; activities: Activity[] }) {
  if (!plan && !phase && !activities.length) return null;
  const fuel = duringRunCarbs(activities);
  return (
    <Card title={plan || actual ? dayTypeLabel(type) : t('No training planned')} hint={phase ? `${t(PHASE_LABEL[phase.kind])} · ${prettyDate(phase.start_date)} – ${prettyDate(phase.end_date)}` : undefined}>
      {plan?.sessions && <p className="small" style={{ margin: 0 }}>{t('Planned')}: {plan.sessions}</p>}
      {activities.length > 0 && (
        <>
          <ul className="activity-list">
            {activities.map((a) => (
              <li key={a.id}>
                <span>{a.name}</span>
                <small className="muted">
                  {[fmtDuration(a.moving_time_s), a.distance_m ? `${(a.distance_m / 1000).toFixed(1)} km` : '', a.kcal ? `${a.kcal} kcal` : ''].filter(Boolean).join(' · ')}
                </small>
              </li>
            ))}
          </ul>
          <small className="muted">
            {t('Strava: {kcal} kcal in training', { kcal: trainingKcal(activities).toLocaleString() })}
            {actual && plan && actual !== plan.day_type ? ` · ${t('planned {planned} — targets follow what you did', { planned: dayTypeLabel(plan.day_type) })}` : ''}
          </small>
          {fuel && <small className="muted">{t('During the run: {min}–{max} g carbs ({h} h × 60–90 g)', { min: fuel.min, max: fuel.max, h: fuel.hours.toFixed(1) })}</small>}
        </>
      )}
      {phase?.note && <small className="muted">{phase.note}</small>}
    </Card>
  );
}

/** Setup: the next 3 weeks of the plan, with the day type editable, plus the phases. */
export function PlanEditor({ userId }: { userId: string }) {
  const [days, setDays] = useState<PlanDay[] | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const load = useCallback(async () => {
    const from = todayKey();
    const [{ data: d }, { data: p }] = await Promise.all([
      supabase.from('health_training_plan').select('date, day_type, sessions').eq('user_id', userId).gte('date', from).lte('date', addDays(from, 20)).order('date'),
      supabase.from('health_phases').select('*').eq('user_id', userId).gte('end_date', from).order('start_date'),
    ]);
    setDays((d as PlanDay[]) ?? []);
    setPhases((p as Phase[]) ?? []);
  }, [userId]);
  useEffect(() => {
    load();
  }, [load]);

  const setType = async (d: PlanDay, day_type: DayType) => {
    setDays((xs) => xs?.map((x) => (x.date === d.date ? { ...x, day_type } : x)) ?? null);
    await supabase.from('health_training_plan').update({ day_type }).eq('user_id', userId).eq('date', d.date);
  };

  return (
    <>
      {phases.map((p) => (
        <Card key={p.id} title={t(PHASE_LABEL[p.kind])} hint={`${prettyDate(p.start_date)} – ${prettyDate(p.end_date)}`}>
          {p.note && <small className="muted">{p.note}</small>}
          <div className="plan-targets">
            <span />
            <small className="muted">kcal</small><small className="muted">P</small><small className="muted">C</small><small className="muted">F</small>
            {DAY_TYPES.filter((d) => p.targets[d.id]).map((d) => (
              <PlanTargetRow key={d.id} label={dayTypeLabel(d.id)} v={p.targets[d.id]!} />
            ))}
          </div>
        </Card>
      ))}
      <Card title={t('Training plan')} hint={t('Next 3 weeks. Change the day type if a session moves — the day’s targets follow.')}>
        {days === null ? <div className="spinner" /> : days.length === 0 ? <p className="muted small">{t('No plan yet.')}</p> : (
          <div className="list">
            {days.map((d) => (
              <div key={d.date} className="list__item plan-day">
                <span>
                  <strong>{d.date === todayKey() ? t('Today') : prettyDate(d.date)}</strong>
                  <small className="muted">{d.sessions || '—'}</small>
                </span>
                <select className="input plan-day__type" value={d.day_type} onChange={(e) => setType(d, e.target.value as DayType)}>
                  {DAY_TYPES.map((x) => <option key={x.id} value={x.id}>{x.icon} {t(x.label)}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

function PlanTargetRow({ label, v }: { label: string; v: Targets }) {
  return (
    <>
      <small>{label}</small>
      <small><strong>{v.kcal.toLocaleString()}</strong></small>
      <small>{v.protein_g}</small>
      <small>{v.carbs_g}</small>
      <small>{v.fat_g}</small>
    </>
  );
}

// ───────────────────────────── Lab results ─────────────────────────────
type Lab = { id: string; date: string; test: string; marker: string; value: number; unit: string; ref_low: number | null; ref_high: number | null; target_low: number | null; target_high: number | null; note: string };
type Reminder = { id: string; due_date: string; title: string; note: string; done_at: string | null };

const status = (l: Lab): 'ok' | 'low' | 'high' => {
  const lo = l.target_low ?? l.ref_low;
  const hi = l.target_high ?? l.ref_high;
  if (lo != null && l.value < lo) return 'low';
  if (hi != null && l.value > hi) return 'high';
  return 'ok';
};
const range = (lo: number | null, hi: number | null) => (lo != null && hi != null ? `${lo}–${hi}` : lo != null ? `> ${lo}` : hi != null ? `< ${hi}` : '');

export function LabsTab({ userId }: { userId: string }) {
  const [labs, setLabs] = useState<Lab[] | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const [{ data: l }, { data: r }] = await Promise.all([
      supabase.from('health_labs').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('health_reminders').select('*').eq('user_id', userId).order('due_date'),
    ]);
    setLabs((l as Lab[]) ?? []);
    setReminders((r as Reminder[]) ?? []);
  }, [userId]);
  useEffect(() => {
    load();
  }, [load]);

  const toggleDone = async (r: Reminder) => {
    await supabase.from('health_reminders').update({ done_at: r.done_at ? null : new Date().toISOString() }).eq('id', r.id);
    load();
  };

  if (!labs) return <div className="spinner" />;
  // newest result per marker, grouped by test
  const latest = new Map<string, Lab>();
  const count = new Map<string, number>();
  for (const l of labs) {
    if (!latest.has(l.marker)) latest.set(l.marker, l);
    count.set(l.marker, (count.get(l.marker) ?? 0) + 1);
  }
  const groups = new Map<string, Lab[]>();
  for (const l of latest.values()) groups.set(l.test || t('Other'), [...(groups.get(l.test || t('Other')) ?? []), l]);
  const flagged = [...latest.values()].filter((l) => status(l) !== 'ok');
  const open = reminders.filter((r) => !r.done_at);

  return (
    <>
      {open.length > 0 && (
        <Card title={t('Upcoming tests')}>
          {open.map((r) => (
            <button key={r.id} className="supp-row" onClick={() => toggleDone(r)}>
              <span className="checkbox" aria-hidden />
              <span>
                <strong>{prettyDate(r.due_date)} · {r.title}</strong>
                {r.note && <small className="muted">{r.note}</small>}
              </span>
            </button>
          ))}
        </Card>
      )}

      {flagged.length > 0 && (
        <Card title={t('Outside target')} hint={t('Based on your personal target where you have one, otherwise the lab’s range.')}>
          {flagged.map((l) => <LabRow key={l.id} l={l} n={count.get(l.marker) ?? 1} />)}
        </Card>
      )}

      {[...groups.entries()].map(([test, rows]) => (
        <Card key={test} title={test} hint={prettyDate(rows[0].date)}>
          {rows.map((l) => <LabRow key={l.id} l={l} n={count.get(l.marker) ?? 1} />)}
        </Card>
      ))}

      {adding ? <AddLab userId={userId} onDone={() => { setAdding(false); load(); }} /> : (
        <button className="btn btn--ghost" onClick={() => setAdding(true)}>+ {t('Add a result')}</button>
      )}
    </>
  );
}

function LabRow({ l, n }: { l: Lab; n: number }) {
  const s = status(l);
  const target = range(l.target_low, l.target_high);
  return (
    <div className="lab-row">
      <span>
        <strong>{l.marker}</strong>
        <small className="muted">
          {t('Ref.')} {range(l.ref_low, l.ref_high) || '—'}{target ? ` · ${t('Target')} ${target}` : ''}{n > 1 ? ` · ${t('{n} results', { n })}` : ''}
        </small>
        {l.note && <small className="muted">{l.note}</small>}
      </span>
      <span className={`lab-row__value lab-row__value--${s}`}>
        {s === 'low' ? '↓ ' : s === 'high' ? '↑ ' : '✓ '}{l.value.toLocaleString()} <small>{l.unit}</small>
      </span>
    </div>
  );
}

function AddLab({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [v, setV] = useState({ date: todayKey(), test: '', marker: '', value: '', unit: '', ref_low: '', ref_high: '', target_low: '', target_high: '' });
  const [error, setError] = useState('');
  const n = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
  const save = async () => {
    if (!v.marker.trim() || n(v.value) === null) return setError(t('Add at least a marker and a value.'));
    const { error: e } = await supabase.from('health_labs').insert({
      user_id: userId, date: v.date, test: v.test.trim(), marker: v.marker.trim(), value: n(v.value), unit: v.unit.trim(),
      ref_low: n(v.ref_low), ref_high: n(v.ref_high), target_low: n(v.target_low), target_high: n(v.target_high),
    });
    if (e) setError(e.message);
    else onDone();
  };
  const f = (k: keyof typeof v, label: string, mode: 'text' | 'decimal' = 'decimal') => (
    <label className="field">
      <span className="field__label">{t(label)}</span>
      <input className="input" type={k === 'date' ? 'date' : 'text'} inputMode={mode} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
    </label>
  );
  return (
    <Card title={t('Add a result')}>
      <div className="health-grid">
        {f('date', 'Date', 'text')}
        {f('test', 'Test / lab', 'text')}
        {f('marker', 'Marker (e.g. Ferritin)', 'text')}
        {f('value', 'Value')}
        {f('unit', 'Unit', 'text')}
        <span />
        {f('ref_low', 'Ref. low')}
        {f('ref_high', 'Ref. high')}
        {f('target_low', 'Target low')}
        {f('target_high', 'Target high')}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn" onClick={save}>{t('Save')}</button>
        <button className="btn btn--link" onClick={onDone}>{t('Cancel')}</button>
      </div>
    </Card>
  );
}
