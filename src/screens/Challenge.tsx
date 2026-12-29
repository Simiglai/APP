import { useCallback, useEffect, useState } from 'react';
import { t, useLang } from '../i18n';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { CAN_BUY } from '../lib/native';
import { CHALLENGE, CHALLENGE_LENGTH, DAILY_THREE } from '../content/challenge';
import { CHALLENGE_PATH, challengeDay, forgetChallenge } from '../lib/challenge';
import { PHOTOS } from '../content/photos';
import { COACH_NAME } from '../config';
import { PhotoHead } from '../ui';

type Done = { day: number; note: string };

/** Time left until local midnight, as h:mm:ss. Ticks every second. */
function useTimeLeftToday() {
  const calc = () => {
    const now = new Date();
    const end = new Date(now); end.setHours(24, 0, 0, 0);
    const s = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
    return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => { const id = window.setInterval(() => setLeft(calc()), 1000); return () => window.clearInterval(id); }, []);
  return left;
}

/** Unbreakable 30: one task a day for 30 days, with a countdown to the finale. */
export default function Challenge({ onBack, onContinue, member }: { onBack?: () => void; onContinue?: () => void; member: boolean }) {
  const { state, userId, refresh } = useStore();
  const { lang } = useLang();
  const start = state.profile.challengeStart ?? null;
  const [done, setDone] = useState<Done[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('challenge_progress').select('day, note').eq('user_id', userId);
    setDone((data as Done[]) ?? []);
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  const begin = async () => {
    setBusy(true);
    const { error } = await supabase.rpc('start_challenge', { marketing: false });
    setBusy(false);
    if (error) return setError(error.message);
    forgetChallenge();
    refresh();
  };

  if (!start) {
    return (
      <div className="stack challenge">
        {onBack && <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t('‹ Back')}</button>}
        <PhotoHead photo={PHOTOS.river} tall title="Unbreakable 30" sub={t('30 days. No excuses.')} />
        <section className="card">
          <p>{t('One task a day for 30 days, with a short video from {coach}. Body, mind and courage, and a finale on day 30.', { coach: COACH_NAME })}</p>
          <ul className="plan__list">{DAILY_THREE[lang].map((x) => <li key={x}>{x}</li>)}</ul>
          {error && <p className="error">{error}</p>}
          <button className="btn btn--big" disabled={busy} onClick={begin}>{busy ? '…' : t('Start today')}</button>
        </section>
      </div>
    );
  }

  return <Running start={start} done={done} reload={load} onBack={onBack} onContinue={onContinue} member={member} />;
}

function Running({ start, done, reload, onBack, onContinue, member }: { start: string; done: Done[] | null; reload: () => void; onBack?: () => void; onContinue?: () => void; member: boolean }) {
  const { lang } = useLang();
  const { state } = useStore();
  const today = challengeDay(start);
  const open = Math.min(today, CHALLENGE_LENGTH);
  const [sel, setSel] = useState(open);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const left = useTimeLeftToday();
  const doneSet = new Set((done ?? []).map((d) => d.day));
  const doneCount = doneSet.size;
  const finished = doneSet.has(CHALLENGE_LENGTH) || today > CHALLENGE_LENGTH;
  const daysToFinale = Math.max(0, CHALLENGE_LENGTH - today);
  const day = CHALLENGE[lang][sel - 1];
  const isDone = doneSet.has(sel);

  useEffect(() => { setNote((done ?? []).find((d) => d.day === sel)?.note ?? ''); }, [sel, done]);

  // streak: consecutive done days ending today (or yesterday, if today isn't ticked yet)
  let streak = 0;
  for (let d = doneSet.has(open) ? open : open - 1; d >= 1 && doneSet.has(d); d--) streak++;

  const tick = async () => {
    setBusy(true);
    const { error } = isDone && note === ((done ?? []).find((d) => d.day === sel)?.note ?? '')
      ? await supabase.rpc('undo_challenge_day', { d: sel })
      : await supabase.rpc('complete_challenge_day', { d: sel, reflection: note });
    setBusy(false);
    if (error) return alert(error.message);
    reload();
  };

  const share = async () => {
    const text = t('I completed Unbreakable 30 with {coach} 💪 30 days. No excuses.', { coach: COACH_NAME });
    const url = `https://app.patricksimiglai.com${CHALLENGE_PATH}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); alert(t('Copied: paste it in your story or a message.')); }
    } catch { /* cancelled */ }
  };

  const pct = Math.round((Math.min(today, CHALLENGE_LENGTH) / CHALLENGE_LENGTH) * 100);

  return (
    <div className="stack challenge">
      {onBack && <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t('‹ Back')}</button>}

      <section className="card card--accent challenge__count">
        <p className="challenge__brand">UNBREAKABLE 30</p>
        <div className="challenge__ring" style={{ ['--p' as string]: `${pct}%` }}>
          <div>
            <small>{t('Day')}</small>
            <strong>{Math.min(today, CHALLENGE_LENGTH)}</strong>
            <small>{t('of {n}', { n: CHALLENGE_LENGTH })}</small>
          </div>
        </div>
        {finished ? (
          <p className="challenge__big">{doneSet.has(CHALLENGE_LENGTH) ? t('You did it. 🏁') : t('The 30 days are over.')}</p>
        ) : (
          <>
            <p className="challenge__big">{daysToFinale === 0 ? t('The finale is today 🏁') : daysToFinale === 1 ? t('1 day to the finale') : t('{n} days to the finale', { n: daysToFinale })}</p>
            <p className="challenge__clock">
              {doneSet.has(open) ? t('✓ Today is done. Next task in {time}', { time: left }) : t('⏱ {time} left to complete today', { time: left })}
            </p>
          </>
        )}
        <div className="challenge__stats">
          <div><strong>{doneCount}</strong><span>{t('days done')}</span></div>
          <div><strong>{streak}</strong><span>{t('day streak 🔥')}</span></div>
        </div>
      </section>

      {finished && (
        <section className="card challenge__diploma">
          <p className="challenge__brand">DIPLOMA</p>
          <h2>{state.profile.name || t('You')}</h2>
          <p>{t('completed Unbreakable 30 with {coach}: {n} of 30 days.', { coach: COACH_NAME, n: doneCount })}</p>
          <button className="btn" onClick={share}>{t('Share it')}</button>
        </section>
      )}

      {!member && CAN_BUY && onContinue && today >= 21 && (
        <section className="card challenge__offer">
          <h2>{finished ? t('Keep going with {coach}', { coach: COACH_NAME }) : t('Don’t stop on day 30')}</h2>
          <p>{t('Continue in Basic and keep your streak, your goals and your data. Join at the opening price of 350 kr./month and keep it.')}</p>
          <button className="btn btn--big" onClick={onContinue}>{t('Continue in Basic')}</button>
        </section>
      )}

      {sel <= open && day && (
        <section className={`card challenge__day${isDone ? ' is-done' : ''}`}>
          <p className="future__when">{day.week} · {t('Day {n}', { n: sel })}</p>
          <h2>{day.title}</h2>
          <p className="challenge__task">{day.task}</p>
          <p className="muted">{day.why}</p>
          {day.video && (
            <div className="challenge__video"><iframe src={day.video} title={day.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>
          )}
          <div className="challenge__three">
            <span>{t('And as every day:')}</span>
            <ul>{DAILY_THREE[lang].map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <label className="field">
            <span className="field__label">{day.question}</span>
            <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Optional: write a few words')} />
          </label>
          <button className={`btn btn--big${isDone ? ' btn--ghost' : ''}`} disabled={busy} onClick={tick}>
            {busy ? '…' : !isDone ? t('Done ✓') : note !== ((done ?? []).find((d) => d.day === sel)?.note ?? '') ? t('Save') : t('Done ✓ · tap to undo')}
          </button>
          {sel === 7 && isDone && <p className="done-banner">🏅 {t('First week done. Most people stop here. You didn’t.')}</p>}
        </section>
      )}

      <section className="card">
        <header className="card__head"><h2>{t('Your 30 days')}</h2><p className="card__hint">{t('Missed a day? Tap it and catch up.')}</p></header>
        <div className="challenge__grid">
          {Array.from({ length: CHALLENGE_LENGTH }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              className={`challenge__cell${doneSet.has(n) ? ' is-done' : n < open ? ' is-missed' : ''}${n === sel ? ' is-sel' : ''}${n > open ? ' is-locked' : ''}`}
              disabled={n > open}
              onClick={() => setSel(n)}
              aria-label={t('Day {n}', { n })}
            >
              {doneSet.has(n) ? '✓' : n}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
