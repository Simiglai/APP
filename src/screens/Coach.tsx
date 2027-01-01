import { SendGreeting } from './Greetings';
import { CoachHabits } from './Habits';
import { CoachPersonal } from './PersonalChallenge';
import type { Intake } from './Challenge';
import { challengeDay } from '../lib/challenge';
import { locale, t } from '../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { daySummary, emptyDay, useStore } from '../lib/store';
import { addDays, prettyDate, todayKey } from '../lib/dates';
import { PLANS, planById, type Tier } from '../lib/plans';
import { getWorksheets } from '../content/worksheets';
import type { DayEntry, WeekReview } from '../lib/types';
import { BrandLogo, Card, TextField } from '../ui';
import { CUSTOMER_PATH } from '../lib/existingCustomer';
import CoachWorkouts from './CoachWorkouts';
import Team from './Team';
import Health from './Health';
import { CoachUniverse } from './Universe';

type SignupStatus = { id: string; confirmed: boolean; logged_in: boolean; day0: boolean };
type ClientRow = Partial<SignupStatus> & {
  habits?: number;
  habits_today?: number;
  id: string;
  name: string;
  plan: Tier;
  plan_status: string;
  created_at: string;
  last_checkin: string | null;
  checkins_7d: number;
  mood_7d: number | null;
  energy_7d: number | null;
  rating_7d: number | null;
  unread: number;
  requested_tier: Tier | null;
  requested_at: string | null;
  approved_tiers: Tier[];
  access_requested_at: string | null;
  challenge_start: string | null;
  challenge_done: number;
  marketing_consent_at: string | null;
};

/** Asked for a call about Perform/Elite and not approved for it yet. */
const pendingRequest = (c: ClientRow) => (c.requested_tier && !c.approved_tiers.includes(c.requested_tier) ? c.requested_tier : null);

const daysSince = (date: string | null) => (date ? Math.round((Date.parse(todayKey()) - Date.parse(date)) / 86_400_000) : null);

/** Why a client needs attention right now (empty = all good). */
const flags = (c: ClientRow) => {
  const f: string[] = [];
  const since = daysSince(c.last_checkin);
  if (since === null) f.push(t('Never checked in'));
  else if (since >= 2) f.push(t('No check-in for {n} days', { n: since }));
  if (c.mood_7d !== null && c.mood_7d <= 2.5) f.push(t('Low mood'));
  if (c.energy_7d !== null && c.energy_7d <= 2.5) f.push(t('Low energy'));
  if (c.plan_status === 'past_due') f.push(t('Payment failed'));
  return f;
};

export default function Coach() {
  const [clients, setClients] = useState<ClientRow[] | null>(null);
  const [open, setOpen] = useState<ClientRow | null>(null);
  const [tab, setTab] = useState<'clients' | 'team' | 'workouts' | 'universe' | 'events' | 'health'>(() => (new URLSearchParams(location.search).has('strava') ? 'health' : 'clients'));
  const { userId, setCoachView } = useStore();
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const [{ data, error }, { data: status }, { data: habits }, { data: ticks }] = await Promise.all([
      supabase.from('coach_client_overview').select('*'),
      supabase.rpc('coach_signup_status'),
      supabase.from('habits').select('id, user_id').is('archived_at', null),
      supabase.from('habit_checks').select('habit_id').eq('day', todayKey()),
    ]);
    setFailed(!!error);
    if (error) return; // keep showing the last list instead of an empty one
    const by = new Map(((status ?? []) as SignupStatus[]).map((s) => [s.id, s]));
    const ticked = new Set((ticks ?? []).map((x) => x.habit_id));
    setClients(((data as ClientRow[]) ?? []).map((c) => {
      const mine = (habits ?? []).filter((h) => h.user_id === c.id);
      return { ...c, ...by.get(c.id), habits: mine.length, habits_today: mine.filter((h) => ticked.has(h.id)).length };
    }));
  }, []);

  // the phone's back gesture closes the client instead of leaving the app
  useEffect(() => {
    const onPop = () => { setOpen(null); load(); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [load]);
  const openClient = (c: ClientRow) => { history.pushState({ client: c.id }, ''); setOpen(c); window.scrollTo({ top: 0 }); };

  useEffect(() => {
    load();
    // refresh the list when any client writes a message or checks in
    const ch = supabase
      .channel('coach-overview')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [load]);

  if (open) return <main className="app"><ClientDetail client={open} onBack={() => history.back()} /></main>;

  const sorted = [...(clients ?? [])].sort((a, b) => Number(!!pendingRequest(b)) - Number(!!pendingRequest(a)) || b.unread - a.unread || flags(b).length - flags(a).length || a.name.localeCompare(b.name));
  const active = sorted.filter((c) => c.plan_status === 'active' || c.plan_status === 'trialing');
  // payment failed still counts as a member (flagged); everyone else signed up without paying
  const isMember = (c: ClientRow) => ['active', 'trialing', 'past_due'].includes(c.plan_status);
  const members = sorted.filter(isMember);
  const waiting = sorted.filter((c) => !isMember(c) && c.access_requested_at);
  const challengers = sorted.filter((c) => !isMember(c) && !c.access_requested_at && c.challenge_start);
  const unpaid = sorted.filter((c) => !isMember(c) && !c.access_requested_at && !c.challenge_start);
  // members who slip, and anyone waiting for an answer. People who only looked around are not your problem today.
  const needAttention = sorted.filter((c) => (isMember(c) && flags(c).length) || c.unread || pendingRequest(c) || (c.access_requested_at && !isMember(c)));

  return (
    <main className="app">
      <div className="stack">
        <header className="hero">
          <div className="brandbar">
            <BrandLogo />
            <button className="btn btn--link" onClick={() => supabase.auth.signOut()}>{t("Log out")}</button>
          </div>
          <h1>{t("Coach dashboard")}</h1>
          <div className="hero__stats">
            <div><strong>{active.length}</strong><span>{t("active clients")}</span></div>
            <div><strong>{needAttention.length}</strong><span>{t("need attention")}</span></div>
            <div><strong>{sorted.reduce((n, c) => n + c.unread, 0)}</strong><span>{t("unread")}</span></div>
          </div>
          <div className="coach-open">
            <button className="btn btn--invert" onClick={() => setCoachView('private')}>{t('My own app')}</button>
            <button className="btn btn--invert" onClick={() => setCoachView('accountable')}>{t('See as Basic')}</button>
          </div>
          <div className="segmented segmented--tabs">
            <button className={tab === 'clients' ? 'is-on' : ''} onClick={() => setTab('clients')}>{t('Clients')}</button>
            <button className={tab === 'team' ? 'is-on' : ''} onClick={() => setTab('team')}>{t('Team')}</button>
            <button className={tab === 'workouts' ? 'is-on' : ''} onClick={() => setTab('workouts')}>{t('Workouts')}</button>
            <button className={tab === 'universe' ? 'is-on' : ''} onClick={() => setTab('universe')}>{t('Universe')}</button>
            <button className={tab === 'events' ? 'is-on' : ''} onClick={() => setTab('events')}>{t('Events')}</button>
            <button className={tab === 'health' ? 'is-on' : ''} onClick={() => setTab('health')}>{t('My health')}</button>
          </div>
        </header>

        {tab === 'team' ? (
          <Team />
        ) : tab === 'health' ? (
          <Health userId={userId} />
        ) : tab === 'workouts' ? (
          <CoachWorkouts />
        ) : tab === 'universe' ? (
          <CoachUniverse />
        ) : tab === 'events' ? (
          <EventsManager />
        ) : clients === null ? (
          <div className="spinner" />
        ) : sorted.length === 0 ? (
          <p className="empty">{t("No clients yet. When clients sign up in the app they appear here.")}</p>
        ) : (
          <>
            {failed && <p className="error">{t('Could not update the list. Check your connection.')}</p>}
            <ChallengeStats rows={sorted} isMember={isMember} />
            {[
              { title: t('Existing customers: activate'), hint: t('Came via your customer link. Open them and choose their plan under “Plan”: they get access right away, without paying in the app.'), rows: waiting },
              { title: t('Members'), hint: t('Paying members ({n})', { n: members.length }), rows: members },
              { title: 'Unbreakable 30', hint: t('Free challenge ({n}). Day 21–30 is the best time to invite them to continue.', { n: challengers.length }), rows: challengers },
              { title: t('Not paid yet'), hint: t('Created an account but haven’t chosen a plan or paid. They only see the plan page, not your messages, until they pay.'), rows: unpaid },
            ].filter((g) => g.rows.length > 0).map((g) => (
              <Card key={g.title} title={g.title} hint={g.hint}>
                <div className="list">
                  {g.rows.map((c) => {
                    const paying = isMember(c);
                    const f = paying ? flags(c) : c.confirmed === false ? [t('Has not confirmed the email: cannot log in')] : [];
                    return (
                      <button key={c.id} className="list__item client-row" onClick={() => openClient(c)}>
                        <span>
                          <strong>
                            {c.name || t('Unnamed')} {c.unread > 0 && <span className="badge">{c.unread}</span>}
                          </strong>
                          <small className="muted">
                            {paying
                              ? `${planById(c.plan).name} · ${t('{n}/7 check-ins', { n: c.checkins_7d })}`
                              : c.challenge_start && !c.access_requested_at
                              ? `${challengeDay(c.challenge_start) < 1 ? t('Starts {date}', { date: c.challenge_start }) : t('Day {n} of 30', { n: Math.min(30, challengeDay(c.challenge_start)) })} · ${t('{n} days done', { n: c.challenge_done })}${c.day0 ? ` · ${t('Day 0 ✓')}` : ''}${c.marketing_consent_at ? ' · ✉️' : ''}`
                              : `${c.access_requested_at ? t('Existing customer') : t('No plan')} · ${t('signed up')} ${c.created_at.slice(0, 10)}`}
                            {!!c.habits && ` · ${t('habits today {n}/{m}', { n: c.habits_today ?? 0, m: c.habits })}`}
                            {c.mood_7d !== null && ` · ${t('mood')} ${c.mood_7d}`}
                            {c.rating_7d !== null && ` · ${t('day')} ${c.rating_7d}/10`}
                          </small>
                          {pendingRequest(c) && <small className="request">{t('📞 Call requested for {plan} — approve after the call', { plan: planById(pendingRequest(c)!).name })}</small>}
                          {f.length > 0 && <small className="flag">⚠ {f.join(' · ')}</small>}
                        </span>
                        <span aria-hidden>›</span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            ))}
            <CustomerLink />
          </>
        )}
      </div>
    </main>
  );
}

/** The link to send existing customers: they sign up and wait for the coach to activate their plan. */
function CustomerLink() {
  const url = `https://app.patricksimiglai.com${CUSTOMER_PATH}`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt(t('Copy the link:'), url);
    }
  };
  return (
    <Card title={t('Invite existing customers')} hint={t('Send this link to customers who already pay you. They create an account without paying and show up here, so you can choose their plan.')}>
      <div className="row" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <code style={{ wordBreak: 'break-all' }}>{url}</code>
        <button className="btn btn--ghost" onClick={copy}>{copied ? t('Copied ✓') : t('Copy link')}</button>
      </div>
    </Card>
  );
}

/** They never tapped the link in the first email, so they cannot log in. The coach can send it again. */
function ResendConfirmation({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const send = async () => {
    setState('busy');
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: 'https://app.patricksimiglai.com' } });
    setState(error ? 'idle' : 'sent');
    if (error) alert(error.message);
  };
  return (
    <section className="card">
      <p className="flag">⚠ {t('Has not confirmed the email: cannot log in')}</p>
      <button className="btn btn--ghost" disabled={state !== 'idle'} onClick={send}>{state === 'sent' ? t('✓ Sent') : t('Send the confirmation email again')}</button>
    </section>
  );
}

function ClientDetail({ client, onBack }: { client: ClientRow; onBack: () => void }) {
  const { userId } = useStore();
  const [profile, setProfile] = useState<{ identity: string; becoming: string; purpose: string; values: string[]; plan: Tier; plan_status: string; approved_tiers: Tier[]; requested_tier: Tier | null } | null>(null);
  const [days, setDays] = useState<DayEntry[]>([]);
  const [weeks, setWeeks] = useState<WeekReview[]>([]);
  const [sheets, setSheets] = useState<{ worksheet_id: string; data: Record<string, string | number>; shared_at: string }[]>([]);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [intake, setIntake] = useState<Intake | null>(null);

  useEffect(() => {
    const since = addDays(todayKey(), -27);
    Promise.all([
      supabase.from('profiles').select('identity, becoming, purpose, values, plan, plan_status, approved_tiers, requested_tier').eq('id', client.id).single(),
      supabase.from('days').select('date, data').eq('user_id', client.id).gte('date', since).order('date', { ascending: false }),
      supabase.from('weekly_reviews').select('week_start, data').eq('user_id', client.id).order('week_start', { ascending: false }).limit(6),
      supabase.from('worksheets').select('worksheet_id, data, shared_at').eq('user_id', client.id).not('shared_at', 'is', null),
    ]).then(([p, d, w, s]) => {
      setProfile(p.data);
      setDays((d.data ?? []).map((r) => ({ ...emptyDay(r.date), ...(r.data as DayEntry), date: r.date })));
      setWeeks((w.data ?? []).map((r) => ({ ...(r.data as WeekReview), weekStart: r.week_start })));
      setSheets(s.data ?? []);
    });
    supabase.rpc('coach_client_email', { client: client.id }).then(({ data }) => setEmail((data as string) ?? ''));
    supabase.from('challenge_intake').select('sleep, body, mind, courage, goal, why, blockers, future_self, word').eq('user_id', client.id).maybeSingle()
      .then(({ data }) => setIntake((data as Intake) ?? null));
  }, [client.id]);

  const setPlan = async (plan: Tier, status: string) => {
    const { error } = await supabase.rpc('coach_set_plan', { client: client.id, new_plan: plan, new_status: status });
    if (error) return alert(error.message);
    setProfile((p) => (p ? { ...p, plan, plan_status: status } : p));
  };

  const toggleApproval = async (tier: Tier) => {
    if (!profile) return;
    const approved = profile.approved_tiers.includes(tier);
    const next = approved ? profile.approved_tiers.filter((t) => t !== tier) : [...profile.approved_tiers, tier];
    const { error } = await supabase.rpc('coach_set_approval', { client: client.id, tiers: next });
    if (error) return alert(error.message);
    setProfile({ ...profile, approved_tiers: next });
    if (!approved) {
      await supabase.from('messages').insert({
        client_id: client.id,
        sender_id: userId,
        body: t('✅ Great talking to you! You’re approved for {plan}. Open Me → Membership in the app to get started.', { plan: planById(tier).name }),
      });
    }
  };

  const last14 = Array.from({ length: 14 }, (_, i) => addDays(todayKey(), -i));
  const byDate = Object.fromEntries(days.map((d) => [d.date, d]));

  return (
    <div className="stack">
      <header className="page-head">
        <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t("‹ All clients")}</button>
        <h1>{client.name || t('Unnamed client')}</h1>
        <p className="muted">
          {planById(profile?.plan ?? client.plan).name} · {t(profile?.plan_status ?? client.plan_status)} · {t('client since')} {client.created_at.slice(0, 10)}
        </p>
        {email && <p><a href={`mailto:${email}`}>{email}</a></p>}
        {client.confirmed === false && email && <ResendConfirmation email={email} />}
      </header>

      <Card title={t('Personal video message')}>
        <SendGreeting clientId={client.id} name={client.name} />
      </Card>

      <CoachHabits clientId={client.id} />

      {client.challenge_start && <CoachPersonal clientId={client.id} start={client.challenge_start} />}

      {intake && (
        <Card title={t('Unbreakable 30 · Day 0')}>
          {intake.word && <p><strong>{t('Word for 2027:')}</strong> {intake.word}</p>}
          <p><strong>{t('Sleep')} / {t('Body')} / {t('Mind')} / {t('Courage')}:</strong> {intake.sleep ?? '–'} / {intake.body ?? '–'} / {intake.mind ?? '–'} / {intake.courage ?? '–'}</p>
          <p><strong>{t('Goal:')}</strong> {intake.goal || '—'}</p>
          <p><strong>{t('Why:')}</strong> {intake.why || '—'}</p>
          <p><strong>{t('What has stopped them:')}</strong> {intake.blockers || '—'}</p>
          <p><strong>{t('On day 30:')}</strong> {intake.future_self || '—'}</p>
        </Card>
      )}

      <Card title={t("Identity")}>
        {profile ? (
          <>
            <p><strong>{t('I am:')}</strong> {profile.identity || '—'}</p>
            <p><strong>{t('Becoming:')}</strong> {profile.becoming || '—'}</p>
            <p><strong>{t('Purpose:')}</strong> {profile.purpose || '—'}</p>
            <div className="chips">{profile.values.map((v) => <span key={v} className="chip is-on">{t(v)}</span>)}</div>
          </>
        ) : (
          <div className="spinner" />
        )}
      </Card>

      <Card title={t("Last 14 days")} hint={t("Tap a day to see the full check-in.")}>
        <div className="daygrid">
          {last14.map((date) => {
            const d = byDate[date];
            const cls = d?.morningDoneAt ? (d.eveningDoneAt ? 'full' : 'half') : 'none';
            return (
              <button key={date} className={`daygrid__cell is-${cls}${openDay === date ? ' is-open' : ''}`} onClick={() => setOpenDay(openDay === date ? null : date)} title={date}>
                <small>{Number(date.slice(-2))}</small>
                <span>{d?.mood ? ['😞', '😕', '😐', '🙂', '😄'][d.mood - 1] : '·'}</span>
              </button>
            );
          })}
        </div>
        <p className="muted small">{t("● planned + reviewed · ◐ planned only · ○ nothing")}</p>
        {openDay && (
          <div className="day-detail">
            <h2>{prettyDate(openDay)}</h2>
            {byDate[openDay] ? <pre>{daySummary(client.name, byDate[openDay])}</pre> : <p className="muted">{t("No check-in this day.")}</p>}
            {byDate[openDay]?.wins && <p><strong>{t('Wins:')}</strong> {byDate[openDay].wins}</p>}
            {byDate[openDay]?.lesson && <p><strong>{t('Lesson:')}</strong> {byDate[openDay].lesson}</p>}
          </div>
        )}
      </Card>

      {weeks.length > 0 && (
        <Card title={t("Weekly reviews")}>
          {weeks.map((w) => (
            <div key={w.weekStart} className="review">
              <strong>Week of {w.weekStart} · {w.score ?? '–'}/10</strong>
              {w.biggestWin && <p>🏆 {w.biggestWin}</p>}
              {w.fellShort && <p>⚠️ {w.fellShort}</p>}
              {w.nextFocus && <p>🎯 {w.nextFocus}</p>}
            </div>
          ))}
        </Card>
      )}

      {sheets.length > 0 && (
        <Card title={t("Shared worksheets")}>
          {sheets.map((s) => {
            const def = getWorksheets().find((w) => w.id === s.worksheet_id);
            return (
              <details key={s.worksheet_id} className="review">
                <summary><strong>{def?.title ?? s.worksheet_id}</strong> <small className="muted">· {s.shared_at.slice(0, 10)}</small></summary>
                {def?.fields
                  .filter((f) => f.type !== 'heading' && s.data[f.key] !== undefined && String(s.data[f.key]).trim())
                  .map((f) => (
                    <p key={f.key}><strong>{f.label}</strong><br />{String(s.data[f.key])}</p>
                  ))}
              </details>
            );
          })}
        </Card>
      )}

      <Thread clientId={client.id} coachId={userId} name={client.name} />

      <ClientSessions clientId={client.id} />

      <Card title={t("Approve Athlete / Personal / Private")} hint={t("After the call, approve the plan(s) this client may join. They get a message and can then pay in the app.")}>
        {profile?.requested_tier && !profile.approved_tiers.includes(profile.requested_tier) && (
          <p className="call-note">{t('📞 Requested a call for {plan}.', { plan: planById(profile.requested_tier).name })}</p>
        )}
        <div className="chips">
          {(['perform', 'elite', 'private'] as Tier[]).map((tier) => (
            <button key={tier} className={`chip${profile?.approved_tiers.includes(tier) ? ' is-on' : ''}`} onClick={() => toggleApproval(tier)}>
              {profile?.approved_tiers.includes(tier) ? '✓ ' : ''}{planById(tier).name}
            </button>
          ))}
        </div>
      </Card>

      <Card title={t("Plan")} hint={t("Changed automatically by Stripe payments. Use this to give a plan for free (e.g. Private Advisory clients).")}>
        <div className="chips">
          {PLANS.map((p) => (
            <button key={p.id} className={`chip${profile?.plan === p.id && profile.plan_status === 'active' ? ' is-on' : ''}`} onClick={() => confirm(t('Give {name} {plan} without payment?', { name: client.name || t('this client'), plan: p.name })) && setPlan(p.id, 'active')}>
              {p.name}
            </button>
          ))}
          <button className="chip" onClick={() => confirm(t('Remove access?')) && setPlan(profile?.plan ?? 'accountable', 'canceled')}>{t("No access")}</button>
        </div>
      </Card>
    </div>
  );
}

type Msg = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null };

function Thread({ clientId, coachId, name }: { clientId: string; coachId: string; name: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from('messages')
      .select('id, sender_id, body, created_at, read_at')
      .eq('client_id', clientId)
      .order('created_at')
      .limit(300)
      .then(({ data }) => setMsgs(data ?? []));
    // mark the client's messages as read
    supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('client_id', clientId).eq('sender_id', clientId).is('read_at', null).then(() => {});
    const ch = supabase
      .channel(`coach-thread-${clientId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `client_id=eq.${clientId}` }, (p) => {
        const m = p.new as Msg;
        setMsgs((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
        if (m.sender_id === clientId) supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('id', m.id).then(() => {});
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [clientId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [msgs.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    const { data, error } = await supabase.from('messages').insert({ client_id: clientId, sender_id: coachId, body }).select('id, sender_id, body, created_at, read_at').single();
    if (error) {
      setText(body);
      return alert(t('Not sent:') + ' ' + error.message);
    }
    setMsgs((list) => (list.some((x) => x.id === data.id) ? list : [...list, data]));
  };

  return (
    <Card title={t('Chat with {name}', { name: name || t('client') })}>
      {msgs.length === 0 && <p className="empty">{t("No messages yet.")}</p>}
      <div className="thread">
        {msgs.map((m) => (
          <div key={m.id} className={`bubble bubble--${m.sender_id === coachId ? 'me' : 'partner'}`}>
            <pre>{m.body}</pre>
            <time>
              {new Date(m.created_at).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
              {m.sender_id === coachId && m.read_at ? ` · ${t('seen')}` : ''}
            </time>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="chips chips--small">
        {['Proud of you 💪', 'Where is today’s check-in?', 'What got in the way?', 'Let’s talk — book a call'].map((q) => t(q)).map((n) => (
          <button key={n} className="chip" onClick={() => setText(n)}>{n}</button>
        ))}
      </div>
      <div className="composer">
        <TextField value={text} onChange={setText} placeholder={t("Reply…")} />
        <button className="btn" disabled={!text.trim()} onClick={send}>{t("Send")}</button>
      </div>
    </Card>
  );
}

type EventRow = { id: string; title: string; starts_on: string; start_time: string | null; location: string; description: string; signup_url: string | null };

function EventsManager() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [rsvps, setRsvps] = useState<Record<string, number>>({});
  const blank = { title: '', starts_on: '', start_time: '', location: '', description: '', signup_url: '' };
  const [draft, setDraft] = useState(blank);

  const load = useCallback(async () => {
    const [e, r] = await Promise.all([supabase.from('events').select('*').order('starts_on'), supabase.from('event_rsvps').select('event_id')]);
    setEvents(e.data ?? []);
    const counts: Record<string, number> = {};
    for (const x of r.data ?? []) counts[x.event_id] = (counts[x.event_id] ?? 0) + 1;
    setRsvps(counts);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    const { error } = await supabase.from('events').insert({ ...draft, start_time: draft.start_time || null, signup_url: draft.signup_url || null });
    if (error) return alert(error.message);
    setDraft(blank);
    load();
  };

  return (
    <>
      <Card title={t("New event")} hint={t("Visible to all members in their Mind tab — included for Private, buy-in for the other plans.")}>
        <TextField label={t("Title")} value={draft.title} onChange={(title) => setDraft({ ...draft, title })} placeholder={t("Training camp")} />
        <div className="row">
          <label className="field" style={{ flex: 1 }}>
            <span className="field__label">{t("Date")}</span>
            <input className="input" type="date" value={draft.starts_on} onChange={(e) => setDraft({ ...draft, starts_on: e.target.value })} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span className="field__label">{t("Time")}</span>
            <input className="input" type="time" value={draft.start_time} onChange={(e) => setDraft({ ...draft, start_time: e.target.value })} />
          </label>
        </div>
        <TextField label={t("Location")} value={draft.location} onChange={(location) => setDraft({ ...draft, location })} placeholder={t("Copenhagen")} />
        <TextField multiline label={t("Description")} value={draft.description} onChange={(description) => setDraft({ ...draft, description })} />
        <TextField label={t("Sign-up / info link (optional)")} value={draft.signup_url} onChange={(signup_url) => setDraft({ ...draft, signup_url })} placeholder="https://…" />
        <button className="btn" disabled={!draft.title || !draft.starts_on} onClick={save}>{t("Publish event")}</button>
      </Card>
      <Card title={t("Events")}>
        {events.length === 0 && <p className="empty">{t("No events yet.")}</p>}
        {events.map((e) => (
          <div key={e.id} className="event">
            <div className="event__date">
              <strong>{Number(e.starts_on.slice(-2))}</strong>
              <small>{new Date(e.starts_on).toLocaleDateString(locale(), { month: 'short' })}</small>
            </div>
            <div className="event__body">
              <strong>{e.title}</strong>
              <small className="muted">{[e.start_time, e.location].filter(Boolean).join(' · ')} · {t('{n} going', { n: rsvps[e.id] ?? 0 })}</small>
              <button className="btn btn--link danger" style={{ alignSelf: 'flex-start' }} onClick={async () => { if (confirm(t('Delete “{title}”?', { title: e.title }))) { await supabase.from('events').delete().eq('id', e.id); load(); } }}>
                {t("Delete")}
              </button>
            </div>
          </div>
        ))}
      </Card>
    </>
  );
}

type SessionPurchase = { id: string; coach: string; sessions: number; sessions_used: number; amount_dkk: number; created_at: string };
const EXPERT_NAME: Record<string, string> = { patrick: 'Patrick', umahro: 'Umahro', line: 'Line' };

/** 1:1 sessions the client has paid for; tick one off when it has been held. */
function ClientSessions({ clientId }: { clientId: string }) {
  const [rows, setRows] = useState<SessionPurchase[]>([]);
  useEffect(() => {
    supabase.from('session_purchases').select('id, coach, sessions, sessions_used, amount_dkk, created_at').eq('user_id', clientId).order('created_at', { ascending: false })
      .then(({ data }) => setRows((data as SessionPurchase[]) ?? []));
  }, [clientId]);
  if (!rows.length) return null;
  const use = async (r: SessionPurchase, n: number) => {
    const { error } = await supabase.from('session_purchases').update({ sessions_used: n }).eq('id', r.id);
    if (error) return alert(error.message);
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, sessions_used: n } : x)));
  };
  return (
    <Card title={t('1:1 sessions')} hint={t('Paid sessions. Tick one off when it has been held.')}>
      {rows.map((r) => (
        <div key={r.id} className="session-row">
          <span>
            <strong>{EXPERT_NAME[r.coach] ?? r.coach}</strong> · {t('{used} of {n} held', { used: r.sessions_used, n: r.sessions })}
            <small className="muted"> · {r.amount_dkk.toLocaleString('da-DK')} kr. · {r.created_at.slice(0, 10)}</small>
          </span>
          <span className="session-row__btns">
            {r.sessions_used > 0 && <button className="btn btn--link" onClick={() => use(r, r.sessions_used - 1)}>{t('Undo')}</button>}
            {r.sessions_used < r.sessions && <button className="btn btn--ghost" onClick={() => use(r, r.sessions_used + 1)}>{t('Mark held')}</button>}
          </span>
        </div>
      ))}
    </Card>
  );
}

/** Unbreakable 30 funnel: signed up → started → past week 1 → 21+ days → paying. */
function ChallengeStats({ rows, isMember }: { rows: ClientRow[]; isMember: (c: ClientRow) => boolean }) {
  const all = rows.filter((c) => c.challenge_start);
  if (!all.length) return null;
  const pct = (n: number) => `${Math.round((n / all.length) * 100)} %`;
  const steps = [
    { label: t('Signed up'), n: all.length },
    { label: t('Started (1+ day)'), n: all.filter((c) => c.challenge_done >= 1).length },
    { label: t('7+ days done'), n: all.filter((c) => c.challenge_done >= 7).length },
    { label: t('21+ days done'), n: all.filter((c) => c.challenge_done >= 21).length },
    { label: t('Paying'), n: all.filter(isMember).length },
  ];
  return (
    <section className="card">
      <header className="card__head"><h2>Unbreakable 30</h2><p className="card__hint">{t('Email opt-in: {n}', { n: all.filter((c) => c.marketing_consent_at).length })}</p></header>
      <div className="challenge-stats">
        {steps.map((s) => (
          <div key={s.label}><strong>{s.n}</strong><span>{s.label}</span><small>{pct(s.n)}</small></div>
        ))}
      </div>
    </section>
  );
}
