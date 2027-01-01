import { useCallback, useEffect, useState } from 'react';
import { t, useLang } from '../i18n';
import { supabase } from '../lib/supabase';
import { challengeDay } from '../lib/challenge';
import { FOCUSES, TRACKS, challengeWeek, type Focus } from '../content/challengeTracks';
import { COACH_NAME } from '../config';
import { Card } from '../ui';

type Custom = { week: number; text: string; created_at: string };

function usePersonal(userId: string) {
  const [focus, setFocus] = useState<Focus | null | undefined>(undefined);
  const [custom, setCustom] = useState<Custom[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const load = useCallback(async () => {
    const [f, c, d] = await Promise.all([
      supabase.from('challenge_focus').select('focus').eq('user_id', userId).maybeSingle(),
      supabase.from('challenge_custom').select('week, text, created_at').eq('user_id', userId),
      supabase.from('challenge_weekly_done').select('week, done_at').eq('user_id', userId),
    ]);
    setFocus((f.data?.focus as Focus) ?? null);
    setCustom((c.data as Custom[]) ?? []);
    // a challenge the coach wrote after the week was ticked off counts as new
    const written = new Map(((c.data as Custom[]) ?? []).map((x) => [x.week, Date.parse(x.created_at)]));
    setDone((d.data ?? []).filter((x) => Date.parse(x.done_at) >= (written.get(x.week) ?? 0)).map((x) => x.week as number));
  }, [userId]);
  useEffect(() => { load(); }, [load]);
  return { focus, custom, done, load };
}

/** The participant's own track next to the shared 30 days: pick a focus, get one challenge a week. */
export function PersonalChallenge({ userId, start }: { userId: string; start: string }) {
  const { lang } = useLang();
  const { focus, custom, done, load } = usePersonal(userId);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const week = challengeWeek(challengeDay(start));
  const mine = custom.find((c) => c.week === week);
  const isDone = done.includes(week);

  const pick = async (f: Focus) => {
    setBusy(true);
    const { error } = await supabase.from('challenge_focus').upsert({ user_id: userId, focus: f, updated_at: new Date().toISOString() });
    await load();
    setBusy(false);
    if (error) return alert(error.message);
    setPicking(false);
  };
  const toggle = async () => {
    setBusy(true);
    const { error } = isDone
      ? await supabase.from('challenge_weekly_done').delete().eq('user_id', userId).eq('week', week)
      : await supabase.from('challenge_weekly_done').delete().eq('user_id', userId).eq('week', week)
        .then(() => supabase.from('challenge_weekly_done').insert({ user_id: userId, week }));
    await load();
    setBusy(false);
    if (error) alert(error.message);
  };

  if (focus === undefined) return null;
  if (picking || (!focus && !mine)) {
    return (
      <section className="card challenge__personal">
        <p className="future__when">{t('Your personal challenge')}</p>
        <h2>{t('What do you want to work on?')}</h2>
        <p className="muted">{t('Choose one area. You get one challenge a week, alongside the 30 days. You can change it at any time.')}</p>
        {FOCUSES.map((f) => (
          <button key={f} className={`challenge__focus${f === focus ? ' is-on' : ''}`} disabled={busy} onClick={() => pick(f)}>
            <span aria-hidden>{TRACKS[lang][f].icon}</span>
            <span><strong>{TRACKS[lang][f].name}</strong><small>{TRACKS[lang][f].about}</small></span>
          </button>
        ))}
        {picking && <button className="btn btn--link" onClick={() => setPicking(false)}>{t('Cancel')}</button>}
      </section>
    );
  }
  const track = focus ? TRACKS[lang][focus] : null;
  return (
    <section className={`card challenge__personal${isDone ? ' is-done' : ''}`}>
      <p className="future__when">{t('Your personal challenge')} · {t('Week {n}', { n: week })}</p>
      <h2>{mine ? `💌 ${t('From {coach} to you', { coach: COACH_NAME.split(' ')[0] })}` : `${track!.icon} ${track!.name}`}</h2>
      <p className="challenge__task" style={{ whiteSpace: 'pre-line' }}>{mine ? mine.text : track!.weeks[week - 1]}</p>
      <button className={`btn${isDone ? ' btn--ghost' : ''}`} disabled={busy} onClick={toggle}>{isDone ? t('Done ✓ · tap to undo') : t('I did it this week ✓')}</button>
      <button className="btn btn--link" onClick={() => setPicking(true)}>{focus ? t('Change area') : t('Choose an area')}</button>
    </section>
  );
}

/** Coach: see what a participant works on, and write them a personal challenge for a week. */
export function CoachPersonal({ clientId, start }: { clientId: string; start: string }) {
  const { lang } = useLang();
  const { focus, custom, done, load } = usePersonal(clientId);
  const [week, setWeek] = useState(challengeWeek(challengeDay(start)));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const saved = custom.find((c) => c.week === week)?.text ?? '';
  useEffect(() => { setText(saved); }, [saved, week]);

  const save = async () => {
    setBusy(true);
    const { error } = text.trim()
      ? await supabase.from('challenge_custom').upsert({ user_id: clientId, week, text: text.trim(), created_at: new Date().toISOString() })
      : await supabase.from('challenge_custom').delete().eq('user_id', clientId).eq('week', week);
    await load();
    setBusy(false);
    if (error) alert(error.message);
  };

  return (
    <Card title={t('Personal challenge')}>
      <p><strong>{t('Works on:')}</strong> {focus ? `${TRACKS[lang][focus].icon} ${TRACKS[lang][focus].name}` : t('Not chosen yet')}</p>
      <div className="chips">
        {[1, 2, 3, 4].map((w) => <button key={w} className={`chip${w === week ? ' is-on' : ''}`} onClick={() => setWeek(w)}>{t('Week {n}', { n: w })}{done.includes(w) ? ' ✓' : ''}</button>)}
      </div>
      {focus && <p className="muted small">{t('Standard challenge:')} {TRACKS[lang][focus].weeks[week - 1]}</p>}
      <label className="field">
        <span className="field__label">{t('Write your own to them (replaces the standard one)')}</span>
        <textarea className="input" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button className="btn" disabled={busy || text.trim() === saved} onClick={save}>{busy ? '…' : t('Save')}</button>
    </Card>
  );
}
