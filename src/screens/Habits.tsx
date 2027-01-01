import { useCallback, useEffect, useState } from 'react';
import { t } from '../i18n';
import { addDays, todayKey, weekdays, weekdayIndex } from '../lib/dates';
import { readDraft, writeDraft } from '../lib/draft';
import { supabase } from '../lib/supabase';
import { COACH_NAME } from '../config';
import { Card } from '../ui';

type Habit = { id: string; slot: number; text: string };

function useHabits(userId: string, end: string) {
  const [habits, setHabits] = useState<Habit[] | null>(null);
  const [checks, setChecks] = useState<Set<string>>(new Set());
  const load = useCallback(async () => {
    const [h, c] = await Promise.all([
      supabase.from('habits').select('id, slot, text').eq('user_id', userId).is('archived_at', null).order('slot'),
      supabase.from('habit_checks').select('habit_id, day').eq('user_id', userId).gte('day', addDays(end, -6)).lte('day', end),
    ]);
    if (h.error || c.error) return;
    setHabits(h.data as Habit[]);
    setChecks(new Set(c.data.map((x) => `${x.habit_id}:${x.day}`)));
  }, [userId, end]);
  useEffect(() => { load(); }, [load]);
  return { habits, checks, setChecks, load };
}

/** The last 7 days of one habit as dots. */
function Week({ id, end, checks }: { id: string; end: string; checks: Set<string> }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const n = days.filter((d) => checks.has(`${id}:${d}`)).length;
  return (
    <span className="habit__week">
      {days.map((d) => <i key={d} title={d} className={checks.has(`${id}:${d}`) ? 'is-on' : ''}>{weekdays()[weekdayIndex(d)][0]}</i>)}
      <small>{t('{n} of 7 days', { n })}</small>
    </span>
  );
}

/** The person's own three habits: write them down, tick them off every day. */
export function Habits({ userId, date = todayKey() }: { userId: string; date?: string }) {
  const { habits, checks, setChecks, load } = useHabits(userId, date);
  const draftKey = `habits:${userId}`;
  const [edit, setEdit] = useState<string[] | null>(() => readDraft<string[]>(draftKey));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!habits) return null;

  const canTick = date >= addDays(todayKey(), -6);
  const now = [1, 2, 3].map((s) => habits.find((h) => h.slot === s)?.text ?? '');
  const values = edit ?? now;
  const change = (i: number, v: string) => { const n = values.map((x, j) => (j === i ? v : x)); setEdit(n); writeDraft(draftKey, n); };
  const close = () => { setEdit(null); setError(''); writeDraft(draftKey, null); };
  const save = async () => {
    setBusy(true); setError('');
    const { error } = await supabase.rpc('set_habits', { texts: values });
    if (!error) { await load(); close(); } else setError(t('Could not save. Check your connection and try again.'));
    setBusy(false);
  };
  const toggle = async (h: Habit) => {
    const key = `${h.id}:${date}`, on = checks.has(key);
    const flip = (add: boolean) => setChecks((s) => { const n = new Set(s); if (add) n.add(key); else n.delete(key); return n; });
    flip(!on); setError('');
    const { error } = on
      ? await supabase.from('habit_checks').delete().eq('habit_id', h.id).eq('day', date)
      : await supabase.from('habit_checks').insert({ habit_id: h.id, user_id: userId, day: date });
    if (error && error.code !== '23505') { flip(on); setError(t('Could not save. Check your connection and try again.')); }
  };

  if (edit || !habits.length) {
    return (
      <Card title={t('My 3 habits')} hint={t('Which habits or routines do you want to be held accountable for? {coach} can see them, and you get a reminder by email every morning.', { coach: COACH_NAME })}>
        {values.map((v, i) => (
          <label key={i} className="field">
            <span className="field__label">{t('Habit {n}', { n: i + 1 })}</span>
            <input className="input" maxLength={120} value={v} onChange={(e) => change(i, e.target.value)} placeholder={[t('e.g. Move for 30 minutes'), t('e.g. In bed by 10 pm'), t('e.g. Read 10 pages')][i]} />
          </label>
        ))}
        <p className="muted small">{t('Make them small and concrete, so you can say yes or no every evening. If you change a habit, its count starts over.')}</p>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy || !values.some((v) => v.trim())} onClick={save}>{busy ? '…' : t('Hold me to it')}</button>
        {habits.length > 0 && <button className="btn btn--link" onClick={close}>{t('Cancel')}</button>}
      </Card>
    );
  }
  return (
    <Card title={t('My 3 habits')} hint={t('Tick off what you did. {coach} is watching.', { coach: COACH_NAME })}>
      {habits.map((h) => {
        const on = checks.has(`${h.id}:${date}`);
        return (
          <button key={h.id} className={`habit${on ? ' is-on' : ''}`} aria-pressed={on} disabled={!canTick} onClick={() => toggle(h)}>
            <span className="habit__box" aria-hidden>{on ? '✓' : ''}</span>
            <span className="habit__text"><strong>{h.text}</strong><Week id={h.id} end={date} checks={checks} /></span>
          </button>
        );
      })}
      {error && <p className="error">{error}</p>}
      <button className="btn btn--link" onClick={() => setEdit(now)}>{t('Edit my habits')}</button>
    </Card>
  );
}

/** Coach: what this person wants to be held accountable for, and the last 7 days. */
export function CoachHabits({ clientId }: { clientId: string }) {
  const end = todayKey();
  const { habits, checks } = useHabits(clientId, end);
  if (!habits) return null;
  return (
    <Card title={t('Habits to be held accountable for')}>
      {habits.length === 0 && <p className="muted">{t('Has not written any habits yet.')}</p>}
      {habits.map((h) => <div key={h.id} className="habit__text"><strong>{h.text}</strong><Week id={h.id} end={end} checks={checks} /></div>)}
    </Card>
  );
}
