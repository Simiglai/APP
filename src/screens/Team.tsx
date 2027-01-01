import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { COACH_NAME } from '../config';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { todayKey } from '../lib/dates';
import { locale, t } from '../i18n';
import { PRIVACY_PATH } from '../lib/paths';
import { Card } from '../ui';

/**
 * Team feed, Strava style: members share workouts and streak milestones and cheer each other on
 * with kudos (👏) and comments. Sharing is opt-in; only workouts, posts and streaks are ever shared.
 */

type Sport = 'run' | 'bike' | 'swim' | 'strength' | 'mobility' | 'walk' | 'other';
type Activity = {
  id: string; user_id: string; name: string; kind: 'workout' | 'streak' | 'post'; sport: Sport | null; title: string; note: string;
  minutes: number | null; distance_km: number | null; day: string; created_at: string; kudos: number; kudoed: boolean; comments: number; mine: boolean;
  topic: Topic | null; pinned: boolean; from_coach: boolean;
};

export type Topic = 'unbreakable' | 'training' | 'food' | 'mindset' | 'askpatrick';
export const TOPICS: { id: Topic; label: string }[] = [
  { id: 'unbreakable', label: '#Unbreakable' },
  { id: 'training', label: '#Training' },
  { id: 'food', label: '#Food' },
  { id: 'mindset', label: '#Mindset' },
  { id: 'askpatrick', label: '#AskPatrick' },
];
const topicLabel = (id: Topic | null) => (id ? t(TOPICS.find((x) => x.id === id)?.label ?? '') : '');
type Comment = { id: string; user_id: string; name: string; text: string; created_at: string; mine: boolean };

export const SPORTS: { id: Sport; icon: string; label: string }[] = [
  { id: 'run', icon: '🏃', label: 'Run' },
  { id: 'bike', icon: '🚴', label: 'Bike' },
  { id: 'swim', icon: '🏊', label: 'Swim' },
  { id: 'strength', icon: '🏋️', label: 'Strength' },
  { id: 'mobility', icon: '🧘', label: 'Mobility' },
  { id: 'walk', icon: '🚶', label: 'Walk' },
  { id: 'other', icon: '⚡', label: 'Other' },
];
const sportOf = (s: Sport | null) => SPORTS.find((x) => x.id === s);
const PAGE = 30;

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  if (s < 60) return t('just now');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  if (s < 7 * 86400) return rtf.format(-Math.round(s / 86400), 'day');
  return new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
}

export default function Team() {
  const { state } = useStore();
  const isCoach = state.profile.role === 'coach';
  const [topic, setTopic] = useState<Topic | null>(null);
  const [pinned, setPinned] = useState<Activity[]>([]);
  const [sharing, setSharing] = useState<boolean | null>(null);
  const [items, setItems] = useState<Activity[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(false);

  const load = useCallback(async (before?: string) => {
    setLoading(true);
    const [{ data, error }, pins] = await Promise.all([
      supabase.rpc('team_feed', { before: before ?? null, max_rows: PAGE, topic_filter: topic, pinned_only: false }),
      before ? Promise.resolve(null) : supabase.rpc('team_feed', { before: null, max_rows: 5, topic_filter: null, pinned_only: true }),
    ]);
    setLoading(false);
    if (error) return setError(error.message);
    const pinRows = pins ? ((pins.data ?? []) as Activity[]) : null;
    if (pinRows) setPinned(pinRows);
    const pinIds = new Set((pinRows ?? pinned).map((x) => x.id));
    const rows = ((data ?? []) as Activity[]).filter((x) => topic || !pinIds.has(x.id));
    setItems((prev) => (before ? [...prev, ...rows] : rows));
    setMore((data ?? []).length === PAGE);
  }, [topic]); // eslint-disable-line react-hooks/exhaustive-deps

  const pin = async (a: Activity) => {
    const { error } = await supabase.rpc('coach_pin', { activity: a.id, on_top: !a.pinned });
    if (error) return setError(error.message);
    load();
  };

  useEffect(() => {
    load();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from('profiles').select('share_activity').eq('id', data.user.id).single();
      setSharing(!!p?.share_activity);
    });
  }, [load]);

  const toggleSharing = async (on: boolean) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const { error } = await supabase.from('profiles').update({ share_activity: on }).eq('id', data.user.id);
    if (error) return setError(error.message);
    setSharing(on);
  };

  const kudo = async (a: Activity) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user || a.mine) return;
    setItems((xs) => xs.map((x) => (x.id === a.id ? { ...x, kudoed: !a.kudoed, kudos: x.kudos + (a.kudoed ? -1 : 1) } : x)));
    const res = a.kudoed
      ? await supabase.from('kudos').delete().eq('activity_id', a.id).eq('user_id', data.user.id)
      : await supabase.from('kudos').insert({ activity_id: a.id, user_id: data.user.id });
    if (res.error) load();
  };

  const remove = async (a: Activity) => {
    if (!confirm(t('Delete this activity?'))) return;
    const { error } = await supabase.from('activities').delete().eq('id', a.id);
    if (error) return setError(error.message);
    setItems((xs) => xs.filter((x) => x.id !== a.id));
  };

  // moderation: report → coach gets it in the chat; block → that member's posts and comments disappear for you
  const report = async (activity: string | null, comment: string | null) => {
    if (!confirm(t('Report this to {coach}? It will be reviewed and removed if it breaks the team rules.', { coach: COACH_NAME }))) return;
    const { error } = await supabase.rpc('report_content', { activity, comment });
    alert(error ? t('Something went wrong — please try again.') : t('Thanks. {coach} has been told.', { coach: COACH_NAME }));
  };
  const block = async (a: Activity) => {
    if (!confirm(t('Block {name}? You won’t see their posts or comments any more.', { name: a.name || t('Team member') }))) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const { error } = await supabase.from('team_blocks').insert({ user_id: data.user.id, blocked_id: a.user_id });
    if (error) return setError(error.message);
    setItems((xs) => xs.filter((x) => x.user_id !== a.user_id));
  };

  const firstName = state.profile.name.split(' ')[0];

  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('Team Simiglai')}</h1>
        <p className="muted">{t('See what the team is doing. Cheer each other on.')}</p>
      </header>

      {sharing === false && (
        <Card accent>
          <h2 style={{ margin: 0, color: '#fff' }}>{t('Share your training with the team')}</h2>
          <p style={{ margin: 0 }}>{t('When you tick off training or reach a streak, the team sees it and can give you 👏. Only your first name, your workouts and your streaks are shared: never your mood, sleep, food or reflections.')}</p>
          <p className="small" style={{ margin: 0 }}>{t('Team rule: be kind. Offensive posts and comments are not tolerated: report them and they are removed.')}</p>
          <button className="btn btn--ghost" onClick={() => toggleSharing(true)}>{t('Yes, share my training')}</button>
          <p className="small" style={{ margin: 0, opacity: 0.8 }}>
            {t('You can turn it off at any time.')} <a href={PRIVACY_PATH} target="_blank" rel="noopener" style={{ color: 'inherit' }}>{t('privacy policy')}</a>
          </p>
        </Card>
      )}

      {!topic && pinned.map((a) => <ActivityCard key={a.id} a={a} onKudo={() => kudo(a)} onDelete={() => remove(a)} onReport={report} onBlock={() => block(a)} onPin={isCoach ? () => pin(a) : undefined} />)}

      <div className="chips team__topics">
        <button className={`chip${!topic ? ' is-on' : ''}`} onClick={() => setTopic(null)}>{t('All')}</button>
        {TOPICS.map((x) => <button key={x.id} className={`chip${topic === x.id ? ' is-on' : ''}`} onClick={() => setTopic(x.id)}>{t(x.label)}</button>)}
      </div>

      {composing ? (
        <Composer onCancel={() => setComposing(false)} onSaved={() => { setComposing(false); load(); }} sharing={!!sharing || isCoach} defaultTopic={topic} />
      ) : (
        <button className="btn" onClick={() => setComposing(true)}>＋ {t('Write a post')}</button>
      )}

      {error && <p className="error">{error}</p>}
      {loading && items.length === 0 && <div className="spinner" />}
      {!loading && items.length === 0 && (
        <p className="empty">{t('No activity yet. Tick off today’s training, or share a workout, and be the first, {name}!', { name: firstName || '💪' })}</p>
      )}
      {items.map((a) => <ActivityCard key={a.id} a={a} onKudo={() => kudo(a)} onDelete={() => remove(a)} onReport={report} onBlock={() => block(a)} onPin={isCoach ? () => pin(a) : undefined} />)}
      {more && <button className="btn btn--ghost" disabled={loading} onClick={() => load(items[items.length - 1]?.created_at)}>{loading ? '…' : t('Show more')}</button>}

      {sharing && (
        <button className="btn btn--link small" style={{ alignSelf: 'center' }} onClick={() => toggleSharing(false)}>{t('Stop sharing my training')}</button>
      )}
    </div>
  );
}

type Report = (activity: string | null, comment: string | null) => void;

function ActivityCard({ a, onKudo, onDelete, onReport, onBlock, onPin }: { a: Activity; onKudo: () => void; onDelete: () => void; onReport: Report; onBlock: () => void; onPin?: () => void }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [count, setCount] = useState(a.comments);
  const sport = sportOf(a.sport);
  const icon = a.kind === 'streak' ? '🔥' : a.from_coach ? '📣' : a.topic === 'askpatrick' ? '❓' : a.topic && !a.minutes && !a.distance_km ? '💬' : sport?.icon ?? '💪';
  const title =
    a.kind === 'streak'
      ? t('{n} days in a row with a morning check-in!', { n: a.title })
      : a.title || (a.kind === 'workout' ? t('Completed today’s training') : t(sport?.label ?? 'Workout'));
  const stats = [
    a.minutes ? t('{n} min', { n: a.minutes }) : '',
    a.distance_km ? `${Number(a.distance_km).toLocaleString(locale(), { maximumFractionDigits: 2 })} km` : '',
    a.minutes && a.distance_km && a.sport === 'run' ? pace(a.minutes, Number(a.distance_km)) : '',
  ].filter(Boolean);

  return (
    <article className={`card activity${a.kind === 'streak' ? ' activity--streak' : ''}${a.pinned ? ' activity--pinned' : ''}${a.from_coach ? ' activity--coach' : ''}`}>
      {(a.pinned || a.from_coach || a.topic) && (
        <div className="activity__tags">
          {a.pinned && <span className="tag">📌 {t('Pinned')}</span>}
          {a.from_coach && <span className="tag tag--coach">{t('From {coach}', { coach: COACH_NAME.split(' ')[0] })}</span>}
          {a.topic && <span className="tag tag--topic">{topicLabel(a.topic)}</span>}
          {onPin && <button className="btn btn--link small" style={{ marginLeft: 'auto' }} onClick={onPin}>{a.pinned ? t('Unpin') : t('Pin to top')}</button>}
        </div>
      )}
      {!a.pinned && !a.from_coach && !a.topic && onPin && <button className="btn btn--link small" style={{ alignSelf: 'flex-end' }} onClick={onPin}>{t('Pin to top')}</button>}
      <header className="activity__head">
        <span className="activity__avatar" aria-hidden>{(a.name || '?')[0].toUpperCase()}</span>
        <div>
          <strong>{a.mine ? t('You') : a.name || t('Team member')}</strong>
          <span className="muted small"> · {ago(a.created_at)}</span>
        </div>
        {a.mine ? (
          <button className="activity__more" onClick={onDelete} aria-label={t('Delete')}>✕</button>
        ) : (
          <button className="activity__more" onClick={() => setMenu(!menu)} aria-label={t('More')} aria-expanded={menu}>⋯</button>
        )}
      </header>
      {menu && (
        <div className="activity__menu">
          <button className="btn btn--ghost" onClick={() => { setMenu(false); onReport(a.id, null); }}>🚩 {t('Report')}</button>
          <button className="btn btn--ghost" onClick={() => { setMenu(false); onBlock(); }}>🚫 {t('Block {name}', { name: a.name || t('Team member') })}</button>
        </div>
      )}
      <div className="activity__body">
        <span className="activity__icon" aria-hidden>{icon}</span>
        <div>
          <h3>{title}</h3>
          {stats.length > 0 && <div className="activity__stats">{stats.map((s) => <span key={s}>{s}</span>)}</div>}
          {a.note && <p className="activity__note">{a.note}</p>}
        </div>
      </div>
      <footer className="activity__foot">
        <button className={`activity__kudo${a.kudoed ? ' is-on' : ''}`} onClick={onKudo} disabled={a.mine} aria-pressed={a.kudoed}>
          👏 <span>{a.kudos > 0 ? a.kudos : ''}</span>
        </button>
        <button className="activity__cmt" onClick={() => setOpen(!open)}>💬 <span>{count > 0 ? count : ''}</span></button>
      </footer>
      {open && <Thread activity={a} onCount={setCount} onReport={onReport} />}
    </article>
  );
}

function pace(minutes: number, km: number) {
  const p = minutes / km;
  const m = Math.floor(p);
  const s = Math.round((p - m) * 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

function Thread({ activity, onCount, onReport }: { activity: Activity; onCount: (n: number) => void; onReport: Report }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [kudos, setKudos] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [c, k] = await Promise.all([
      supabase.rpc('activity_thread', { activity: activity.id }),
      supabase.rpc('activity_kudos', { activity: activity.id }),
    ]);
    const rows = (c.data ?? []) as Comment[];
    setComments(rows);
    onCount(rows.length);
    setKudos((k.data ?? []) as string[]);
  }, [activity.id, onCount]);
  useEffect(() => { load(); }, [load, activity.kudos]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const { data } = await supabase.auth.getUser();
    if (!text.trim() || !data.user) return;
    setBusy(true);
    await supabase.from('activity_comments').insert({ activity_id: activity.id, user_id: data.user.id, text: text.trim().slice(0, 500) });
    setBusy(false);
    setText('');
    load();
  };
  const del = async (c: Comment) => {
    await supabase.from('activity_comments').delete().eq('id', c.id);
    load();
  };

  return (
    <div className="activity__thread">
      {kudos.length > 0 && <p className="muted small" style={{ margin: 0 }}>👏 {kudos.join(', ')}</p>}
      {comments.map((c) => (
        <div key={c.id} className="activity__comment">
          <strong>{c.mine ? t('You') : c.name}</strong> {c.text}
          {(c.mine || activity.mine) && <button className="activity__more" onClick={() => del(c)} aria-label={t('Delete')}>✕</button>}
          {!c.mine && <button className="activity__more" onClick={() => onReport(null, c.id)} aria-label={t('Report')} title={t('Report')}>🚩</button>}
        </div>
      ))}
      <form className="activity__reply" onSubmit={send}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Write something encouraging…')} maxLength={500} />
        <button className="btn" disabled={busy || !text.trim()}>{t('Send')}</button>
      </form>
    </div>
  );
}

function Composer({ onCancel, onSaved, sharing, defaultTopic }: { onCancel: () => void; onSaved: () => void; sharing: boolean; defaultTopic: Topic | null }) {
  const [kind, setKind] = useState<'workout' | 'text'>(defaultTopic && defaultTopic !== 'training' ? 'text' : 'workout');
  const [topic, setTopic] = useState<Topic | null>(defaultTopic);
  const [sport, setSport] = useState<Sport>('run');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState('');
  const [km, setKm] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const num = (v: string) => (v.trim() ? Number(v.replace(',', '.')) : null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    setBusy(true);
    const { data: post, error } = await supabase.from('activities').insert({
      user_id: data.user.id, kind: 'post', sport: kind === 'workout' ? sport : 'other', title: title.trim(), note: note.trim(), topic,
      minutes: kind === 'workout' && num(minutes) ? Math.round(num(minutes)!) : null, distance_km: kind === 'workout' ? num(km) : null, day: todayKey(),
    }).select('id').single();
    // a written post is meant for the team, so it is shared even when automatic training sharing is off
    const res = !error && kind === 'text' ? await supabase.from('activities').update({ shared: true }).eq('id', post.id) : null;
    setBusy(false);
    if (error || res?.error) return setError((error ?? res?.error)!.message);
    onSaved();
  };

  return (
    <Card title={t('Write a post')}>
      <form className="stack" onSubmit={save}>
        <div className="chips">
          <button type="button" className={`chip${kind === 'text' ? ' is-on' : ''}`} onClick={() => setKind('text')}>💬 {t('Post or question')}</button>
          <button type="button" className={`chip${kind === 'workout' ? ' is-on' : ''}`} onClick={() => setKind('workout')}>💪 {t('Workout')}</button>
        </div>
        <div className="chips">
          {TOPICS.map((x) => (
            <button type="button" key={x.id} className={`chip${topic === x.id ? ' is-on' : ''}`} onClick={() => setTopic(topic === x.id ? null : x.id)}>{t(x.label)}</button>
          ))}
        </div>
        {kind === 'workout' && <div className="chips">
          {SPORTS.map((s) => (
            <button type="button" key={s.id} className={`chip${sport === s.id ? ' is-on' : ''}`} onClick={() => setSport(s.id)}>{s.icon} {t(s.label)}</button>
          ))}
        </div>}
        <label className="field">
          <span className="field__label">{t('Title')}</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required={kind === 'text'} placeholder={kind === 'text' ? (topic === 'askpatrick' ? t('E.g. How do I keep going when I’m tired?') : t('What’s on your mind?')) : t('E.g. Morning run by the lake')} />
        </label>
        {kind === 'workout' && <div className="activity__nums">
          <label className="field">
            <span className="field__label">{t('Minutes')}</span>
            <input className="input" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^0-9]/g, ''))} />
          </label>
          <label className="field">
            <span className="field__label">{t('Distance (km)')}</span>
            <input className="input" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value.replace(/[^0-9.,]/g, ''))} />
          </label>
        </div>}
        <label className="field">
          <span className="field__label">{kind === 'text' ? t('Text') : t('How did it go?')}</span>
          <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </label>
        {kind === 'text' && <p className="muted small" style={{ margin: 0 }}>{t('Everyone on the team can see your post and your first name.')}</p>}
        {kind === 'workout' && !sharing && <p className="muted small" style={{ margin: 0 }}>{t('Sharing is off, so only you can see this. Turn sharing on above to show it to the team.')}</p>}
        {error && <p className="error">{error}</p>}
        <div className="activity__nums">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>{t('Cancel')}</button>
          <button className="btn" disabled={busy}>{busy ? '…' : t('Share')}</button>
        </div>
      </form>
    </Card>
  );
}
