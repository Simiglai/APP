import { MyGreetings } from './Greetings';
import { Habits } from './Habits';
import { PersonalChallenge } from './PersonalChallenge';
import { todayKey } from '../lib/dates';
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
import { readDraft, writeDraft } from '../lib/draft';

type Done = { day: number; note: string };
export type Intake = { sleep: number | null; body: number | null; mind: number | null; courage: number | null; goal: string; why: string; blockers: string; future_self: string; word: string };
type Seat = { seat: number; total: number } | null;

const AREAS = ['sleep', 'body', 'mind', 'courage'] as const;
const areaLabel = (a: (typeof AREAS)[number]) => ({ sleep: t('Sleep'), body: t('Body'), mind: t('Mind'), courage: t('Courage') })[a];

/** Day 0: where you start. Saved, and shown again on day 30 next to where you end. */
function DayZero({ intake, onSaved }: { intake: Intake | null; onSaved: (i: Intake) => void }) {
  const { userId } = useStore();
  const draftKey = `day0:${userId}`;
  const [draft] = useState(() => (intake ? null : readDraft<Intake>(draftKey)));
  const [f, setF] = useState<Intake>(intake ?? draft ?? { sleep: null, body: null, mind: null, courage: null, goal: '', why: '', blockers: '', future_self: '', word: '' });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof Intake, v: string | number) => setF((x) => { const n = { ...x, [k]: v }; if (!intake) writeDraft(draftKey, n); return n; });
  const ready = AREAS.every((a) => f[a]) && f.goal.trim() && f.future_self.trim();

  const save = async () => {
    setBusy(true); setError('');
    const row = { user_id: userId, ...f, goal: f.goal.trim(), why: f.why.trim(), blockers: f.blockers.trim(), future_self: f.future_self.trim(), word: f.word.trim().slice(0, 40), updated_at: new Date().toISOString() };
    const { error } = await supabase.from('challenge_intake').upsert(row);
    setBusy(false);
    if (error) return setError(error.message);
    writeDraft(draftKey, null);
    onSaved(f); setOpen(false);
  };

  if (!open && intake) {
    return (
      <section className="card challenge__zero is-done">
        <p className="future__when">{t('Day 0 · Where you start')}</p>
        {intake.word && <h2>“{intake.word}”</h2>}
        <p className="challenge__task">{intake.future_self}</p>
        <div className="challenge__scores">{AREAS.map((a) => <div key={a}><strong>{intake[a]}</strong><span>{areaLabel(a)}</span></div>)}</div>
        <p className="muted small">{t('On day 30 you’ll see this again next to where you are then.')}</p>
        <button className="btn btn--link" onClick={() => setOpen(true)}>{t('Edit')}</button>
      </section>
    );
  }
  if (!open) {
    return (
      <section className="card challenge__zero">
        <p className="future__when">{t('Day 0 · Where you start')}</p>
        <h2>{t('Who are you today, and who do you want to be?')}</h2>
        <p className="muted">{t('5 minutes. {coach} reads it and uses it to help you.', { coach: COACH_NAME })}</p>
        <button className="btn" onClick={() => setOpen(true)}>{draft ? t('Continue where you left off') : t('Fill in day 0')}</button>
      </section>
    );
  }
  return (
    <section className="card challenge__zero">
      <p className="future__when">{t('Day 0 · Where you start')}</p>
      <h2>{t('Who are you today, and who do you want to be?')}</h2>
      <p className="muted">{t('5 minutes. Only you and {coach} can see it. Be honest: on day 30 you’ll see how far you have come.', { coach: COACH_NAME })}</p>
      <div className="field">
        <span className="field__label">{t('Where are you today? 1 = not good, 10 = really good')}</span>
        {AREAS.map((a) => (
          <div key={a} className="challenge__scale">
            <span>{areaLabel(a)}</span>
            <div>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className={f[a] === n ? 'is-on' : ''} onClick={() => set(a, n)}>{n}</button>
            ))}</div>
          </div>
        ))}
      </div>
      {([
        ['goal', t('What do you want to achieve in these 30 days?'), 2],
        ['why', t('Why does it matter to you right now?'), 2],
        ['blockers', t('What has stopped you before?'), 2],
        ['future_self', t('Who do you want to be on day 30? Write it as if you already are.'), 3],
      ] as const).map(([k, label, rows]) => (
        <label key={k} className="field">
          <span className="field__label">{label}</span>
          <textarea className="input" rows={rows} maxLength={1000} value={f[k]} onChange={(e) => set(k, e.target.value)} />
        </label>
      ))}
      <label className="field">
        <span className="field__label">{t('One word for your 2027')}</span>
        <input className="input" maxLength={40} value={f.word} onChange={(e) => set('word', e.target.value)} placeholder={t('e.g. Courage')} />
      </label>
      {error && <p className="error">{error}</p>}
      {!ready && <p className="muted small">{t('Still missing: {what}', { what: [!AREAS.every((a) => f[a]) && t('your four numbers'), !f.goal.trim() && t('your goal'), !f.future_self.trim() && t('who you want to be')].filter(Boolean).join(', ') })}</p>}
      <button className="btn btn--big" disabled={busy || !ready} onClick={save}>{busy ? '…' : t('Save my starting point')}</button>
    </section>
  );
}

/** Patrick's welcome to the team (hosted with the app). */
function WelcomeVideo() {
  const [open, setOpen] = useState(false);
  return (
    <section className="card challenge__welcome">
      <button className="challenge__welcome-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        {!open && <img src="/videos/unbreakable-velkomst.jpg" alt="" />}<span>▶︎ {t('Welcome from {coach}', { coach: COACH_NAME })}{!open && <small>{t('1 minute')}</small>}</span><span aria-hidden>{open ? '–' : '›'}</span>
      </button>
      {open && <video className="challenge__clip" src="/videos/unbreakable-velkomst.mp4" poster="/videos/unbreakable-velkomst.jpg" controls playsInline autoPlay />}
    </section>
  );
}

function SeatLine({ seat }: { seat: Seat }) {
  if (!seat?.seat) return null;
  return <p className="challenge__seat">{t('The January team · You are no. {n}', { n: seat.seat })}</p>;
}

/** Seconds until a moment (default: local midnight tonight). Ticks every second. */
function useSecondsLeft(until?: () => Date) {
  const calc = () => {
    const now = new Date();
    const end = until ? until() : (() => { const e = new Date(now); e.setHours(24, 0, 0, 0); return e; })();
    return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => { const id = window.setInterval(() => setLeft(calc()), 1000); return () => window.clearInterval(id); }, []);
  return left;
}
const hms = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function useTimeLeftToday() { return hms(useSecondsLeft()); }

/** Before the round starts: a countdown to day 1 and what to prepare. */
function BeforeStart({ start, onBack, intake, onIntake, seat }: { start: string; onBack?: () => void; intake: Intake | null; onIntake: (i: Intake) => void; seat: Seat }) {
  const { lang } = useLang();
  const { userId } = useStore();
  const left = useSecondsLeft(() => { const [y, m, d] = start.split('-').map(Number); return new Date(y, m - 1, d); });
  const days = Math.floor(left / 86400);
  const date = new Date(`${start}T12:00:00`).toLocaleDateString(lang === 'da' ? 'da-DK' : 'en-GB', { day: 'numeric', month: 'long' });
  const share = async () => {
    const text = t('I’m doing Unbreakable 30 with {coach}, starting {date}. Join me?', { coach: COACH_NAME, date });
    const url = `https://app.patricksimiglai.com${CHALLENGE_PATH}`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); alert(t('Copied: paste it in your story or a message.')); } } catch { /* cancelled */ }
  };
  return (
    <div className="stack challenge">
      {onBack && <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t('‹ Back')}</button>}
      <section className="card card--accent challenge__count">
        <p className="challenge__brand">UNBREAKABLE 30</p>
        <p className="challenge__big">{t('You’re in. We start {date}.', { date })}</p>
        <div className="challenge__countdown">
          {[[days, t('days')], [Math.floor((left % 86400) / 3600), t('hours')], [Math.floor((left % 3600) / 60), t('min')], [left % 60, t('sec')]].map(([n, l]) => (
            <div key={String(l)}><strong>{String(n).padStart(2, '0')}</strong><span>{l}</span></div>
          ))}
        </div>
        <p className="challenge__clock">{t('Everyone starts together. Day 1 opens at midnight.')}</p>
        <SeatLine seat={seat} />
      </section>
      <MyGreetings userId={userId} />
      <WelcomeVideo />
      <DayZero intake={intake} onSaved={onIntake} />
      <section className="card">
        <header className="card__head"><h2>{t('Get ready')}</h2></header>
        <ul className="plan__list">
          <li>{t('Decide why you’re doing it: that’s day 1’s task.')}</li>
          <li>{t('Plan when you’ll do your 30 minutes of movement every day.')}</li>
          <li>{t('Find someone to do it with: it’s much easier together.')}</li>
        </ul>
        <div className="challenge__three">
          <span>{t('Every day for 30 days:')}</span>
          <ul>{DAILY_THREE[lang].map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <button className="btn btn--big" onClick={share}>{t('Invite a friend')}</button>
      </section>
    </div>
  );
}

/** Unbreakable 30: one task a day for 30 days, with a countdown to the finale. */
export default function Challenge({ onBack, onContinue, member }: { onBack?: () => void; onContinue?: () => void; member: boolean }) {
  const { state, userId, refresh } = useStore();
  const { lang } = useLang();
  const start = state.profile.challengeStart ?? null;
  const [done, setDone] = useState<Done[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [intake, setIntake] = useState<Intake | null | undefined>(undefined);
  const [seat, setSeat] = useState<Seat>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('challenge_progress').select('day, note').eq('user_id', userId);
    setDone((data as Done[]) ?? []);
  }, [userId]);
  useEffect(() => {
    supabase.from('challenge_intake').select('sleep, body, mind, courage, goal, why, blockers, future_self, word').eq('user_id', userId).maybeSingle()
      .then(({ data }) => setIntake((data as Intake) ?? null));
    supabase.rpc('challenge_seat').then(({ data }) => setSeat(((data as Seat[] | null) ?? [])[0] ?? null));
  }, [userId, start]);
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

  if (intake === undefined) return <div className="spinner" />;
  if (challengeDay(start) < 1) return <BeforeStart start={start} onBack={onBack} intake={intake} onIntake={setIntake} seat={seat} />;
  return <Running start={start} done={done} reload={load} onBack={onBack} onContinue={onContinue} member={member} intake={intake} onIntake={setIntake} seat={seat} />;
}

function Running({ start, done, reload, onBack, onContinue, member, intake, onIntake, seat }: { start: string; done: Done[] | null; reload: () => void; onBack?: () => void; onContinue?: () => void; member: boolean; intake: Intake | null; onIntake: (i: Intake) => void; seat: Seat }) {
  const { lang } = useLang();
  const { state, userId } = useStore();
  const today = challengeDay(start);
  const open = Math.min(today, CHALLENGE_LENGTH);
  const [sel, setSel] = useState(open);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState<number[]>([]);
  const left = useTimeLeftToday();
  const doneSet = new Set((done ?? []).map((d) => d.day));
  const doneCount = doneSet.size;
  const finished = doneSet.has(CHALLENGE_LENGTH) || today > CHALLENGE_LENGTH;
  const daysToFinale = Math.max(0, CHALLENGE_LENGTH - today);
  const day = CHALLENGE[lang][sel - 1];
  const isDone = doneSet.has(sel);

  const saved = (done ?? []).find((d) => d.day === sel)?.note ?? '';
  const draftKey = `day${sel}:${userId}`;
  useEffect(() => { setNote(readDraft<string>(draftKey) ?? saved); }, [draftKey, saved, done]);
  const write = (v: string) => { setNote(v); writeDraft(draftKey, v === saved ? null : v); };

  // streak: consecutive done days ending today (or yesterday, if today isn't ticked yet)
  let streak = 0;
  for (let d = doneSet.has(open) ? open : open - 1; d >= 1 && doneSet.has(d); d--) streak++;

  const tick = async () => {
    setBusy(true);
    const { error } = isDone && note === saved
      ? await supabase.rpc('undo_challenge_day', { d: sel })
      : await supabase.rpc('complete_challenge_day', { d: sel, reflection: note });
    setBusy(false);
    if (error) return alert(error.message);
    writeDraft(draftKey, null);
    reload();
  };

  // post the day to the Team feed, never the private answer: an explicit tap, so this one post is shared whatever the default setting is
  const toTeam = async () => {
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { data: post, error } = await supabase.from('activities').insert({
      user_id: u.user!.id, kind: 'post', sport: 'other', title: `Unbreakable 30 · ${t('Day {n}', { n: sel })}: ${day.title}`.slice(0, 120), note: '', day: todayKey(), topic: 'unbreakable',
    }).select('id').single();
    if (!error && post) await supabase.from('activities').update({ shared: true }).eq('id', post.id);
    setBusy(false);
    if (error) return alert(error.message);
    setShared((s) => [...s, sel]);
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

      <section className="card card--accent challenge__count challenge__count--row">
        <div className="challenge__ring" style={{ ['--p' as string]: `${pct}%` }}>
          <div>
            <small>{t('Day')}</small>
            <strong>{Math.min(today, CHALLENGE_LENGTH)}</strong>
            <small>{t('of {n}', { n: CHALLENGE_LENGTH })}</small>
          </div>
        </div>
        <div className="challenge__now">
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
        </div>
        <SeatLine seat={seat} />
      </section>

      <MyGreetings userId={userId} />
      {today <= 3 && <WelcomeVideo />}
      {!intake && today <= 3 && <DayZero intake={null} onSaved={onIntake} />}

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
          <p className="challenge__morning">☀️ {day.morning}</p>
          <p className="challenge__task">{day.task}</p>
          <p className="muted">{day.why}</p>
          {day.video && (
            day.video.startsWith('/')
              ? <video className="challenge__clip" src={day.video} poster={day.video.replace(/\.mp4$/, '.jpg')} controls playsInline preload="none" />
              : <div className="challenge__video"><iframe src={day.video} title={day.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>
          )}
          <div className="challenge__three">
            <span>{t('And as every day:')}</span>
            <ul>{DAILY_THREE[lang].map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <label className="field">
            <span className="field__label">🌙 {t('Tonight')}: {day.evening}</span>
            <textarea className="input" rows={3} value={note} onChange={(e) => write(e.target.value)} placeholder={t('Write freely (optional)')} />
            <span className="muted small">🔒 {t('Only you and {coach} can see your answer. It is never shared with the team.', { coach: COACH_NAME })}</span>
          </label>
          <button className={`btn btn--big${isDone ? ' btn--ghost' : ''}`} disabled={busy} onClick={tick}>
            {busy ? '…' : !isDone ? t('Done ✓') : note !== saved ? t('Save') : t('Done ✓ · tap to undo')}
          </button>
          {isDone && (shared.includes(sel)
            ? <p className="done-banner">{t('✓ Shared in Team. Go and cheer on the others.')}</p>
            : <button className="btn btn--ghost" disabled={busy} onClick={toTeam}>{t('Share the day in Team 💬')}</button>)}
          {sel === 7 && isDone && <p className="done-banner">🏅 {t('First week done. Most people stop here. You didn’t.')}</p>}
        </section>
      )}

      {!intake && today > 3 && today <= CHALLENGE_LENGTH && <DayZero intake={null} onSaved={onIntake} />}
      {today <= CHALLENGE_LENGTH && <Habits userId={userId} />}
      {today <= CHALLENGE_LENGTH && <PersonalChallenge userId={userId!} start={start} />}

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
