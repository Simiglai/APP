import { t as tr } from './i18n';
import { Suspense, lazy, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { StoreProvider, useStore } from './lib/store';
import { OPENED_INVITE, supabase } from './lib/supabase';
import { CAN_BUY, IS_NATIVE, useBackButton } from './lib/native';
import NoMembership from './screens/NoMembership';
import { CUSTOMER_PATH, isExistingCustomer, rememberExistingCustomer } from './lib/existingCustomer';
import Auth, { NewPassword } from './screens/Auth';
import { PRIVACY_PATH, TERMS_PATH } from './lib/paths';
import Today from './screens/Today';
import Challenge from './screens/Challenge';
import { ErrorBoundary } from './ui';
import { CHALLENGE_PATH, cameForChallenge, rememberChallenge } from './lib/challenge';
import { IconHealth, IconMe, IconPartner, IconTeam, IconToday, IconTrain } from './icons';

// The first screen ships with the app; the rest is fetched when the phone is idle, so the app opens fast and tabs still switch at once.
const LATER = {
  train: () => import('./screens/Train'),
  team: () => import('./screens/Team'),
  me: () => import('./screens/Me'),
  universe: () => import('./screens/Universe'),
  health: () => import('./screens/Health'),
  partner: () => import('./screens/Partner'),
  membership: () => import('./screens/Membership'),
  mind: () => import('./screens/Mind'),
  future: () => import('./screens/Future'),
  goals: () => import('./screens/Goals'),
  week: () => import('./screens/WeeklyReview'),
};
const Train = lazy(LATER.train), Team = lazy(LATER.team), Me = lazy(LATER.me), Universe = lazy(LATER.universe), Health = lazy(LATER.health), Partner = lazy(LATER.partner);
const Membership = lazy(LATER.membership), Mind = lazy(LATER.mind), Future = lazy(LATER.future), Goals = lazy(LATER.goals), WeeklyReview = lazy(LATER.week);
const Legal = lazy(() => import('./screens/Legal')), Coach = lazy(() => import('./screens/Coach')), Onboarding = lazy(() => import('./screens/Onboarding'));
const Loading = () => <div className="splash"><div className="spinner" aria-label={tr('Loading')} /></div>;

/** Challenge participants: Unbreakable in place of Health (the AI part is what they buy). The chat with the coach is open. */
const TRIAL_TABS = [
  { id: 'today', label: 'Today', Icon: IconToday },
  { id: 'challenge', label: 'Unbreakable', Icon: IconHealth },
  { id: 'train', label: 'Train', Icon: IconTrain },
  { id: 'team', label: 'Team', Icon: IconTeam },
  { id: 'partner', label: 'Coach', Icon: IconPartner },
  { id: 'me', label: 'Me', Icon: IconMe },
] as const;
const TABS = [
  { id: 'today', label: 'Today', Icon: IconToday },
  { id: 'train', label: 'Train', Icon: IconTrain },
  { id: 'health', label: 'Health', Icon: IconHealth },
  { id: 'team', label: 'Team', Icon: IconTeam },
  { id: 'partner', label: 'Coach', Icon: IconPartner },
  { id: 'me', label: 'Me', Icon: IconMe },
] as const;
/** Sub-screens reachable from tabs but not shown in the tab bar. */
type Screen = (typeof TABS)[number]['id'] | (typeof TRIAL_TABS)[number]['id'] | 'week' | 'goals' | 'membership' | 'mind' | 'future' | 'challenge' | 'universe';
const PARENT: Partial<Record<Screen, Screen>> = { week: 'me', goals: 'me', membership: 'me', mind: 'me', future: 'me', challenge: 'today', universe: 'train' };

function Shell() {
  const { state, activeTier, trial, userId, coachView, setCoachView, syncStatus } = useStore();
  const [screen, setScreen] = useState<Screen>(() => {
    const q = new URLSearchParams(location.search);
    // in the challenge the day's task is what people came for
    return q.has('checkout') ? 'membership' : q.has('strava') ? 'health' : trial ? 'challenge' : 'today';
  });
  const [back, setBack] = useState<Screen>('me');
  // the phone's back gesture goes to the previous screen instead of leaving the app
  useEffect(() => {
    if (IS_NATIVE) return;
    const first = { screen, back };
    history.replaceState(first, '');
    const onPop = (e: PopStateEvent) => {
      const to = (e.state?.screen ? e.state : first) as typeof first;
      setScreen(to.screen);
      setBack(to.back);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    const warm = window.setTimeout(() => Object.values(LATER).forEach((load) => load().catch(() => undefined)), 2500);
    return () => { window.removeEventListener('popstate', onPop); window.clearTimeout(warm); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [plans, setPlans] = useState(false);
  // Android back button: sub-screen → its tab, other tabs → Today, Today → leave the app
  useBackButton(() => {
    if (PARENT[screen]) return setScreen(back), true;
    if (screen !== 'today') return setScreen('today'), true;
    return false;
  });

  const isCoach = state.profile.role === 'coach';
  if (isCoach && !coachView) return <Coach />;
  // free Unbreakable 30 participants: the challenge, the Team feed and "What happens if…". The rest is what they buy.
  if (!activeTier && (state.profile.challengeStart || cameForChallenge()) && !isExistingCustomer()) {
    if (plans) return <main className="app"><Membership gate onBack={() => setPlans(false)} /></main>;
    const tab = screen === 'team' || screen === 'future' ? screen : 'challenge';
    const goFree = (s: Screen) => { setScreen(s); window.scrollTo({ top: 0 }); };
    return (
      <>
        <main className="app">
          {tab === 'challenge' && (
            <>
              <Challenge member={false} onContinue={CAN_BUY ? () => setPlans(true) : undefined} />
              <div className="stack center" style={{ marginTop: 16 }}>
                {CAN_BUY && <button className="btn btn--link" onClick={() => setPlans(true)}>{tr('See the plans')}</button>}
                <button className="btn btn--link" onClick={() => supabase.auth.signOut()}>{tr('Log out')}</button>
              </div>
            </>
          )}
          {tab === 'team' && <Team />}
          {tab === 'future' && <Future />}
        </main>
        <nav className="tabbar">
          {([['challenge', 'Unbreakable', IconToday], ['team', 'Team', IconTeam], ['future', 'What happens if…', IconHealth]] as const).map(([id, label, Icon]) => (
            <button key={id} className={tab === id ? 'is-on' : ''} onClick={() => goFree(id as Screen)}>
              <Icon />
              {id === 'challenge' ? label : tr(label)}
            </button>
          ))}
        </nav>
      </>
    );
  }
  if (!state.profile.onboarded && !isCoach) return <main className="app"><Onboarding /></main>;
  if (!activeTier) {
    const existing = isExistingCustomer() || !!state.profile.accessRequestedAt;
    return <main className="app">{IS_NATIVE || existing ? <NoMembership existing={existing} /> : <Membership gate />}</main>;
  }

  if (trial && screen === 'health') setScreen('today');
  const unread = state.messages.filter((m) => m.from === 'partner' && !m.readAt).length;
  const go = (s: Screen) => {
    const from = PARENT[s] && !(trial && s === 'challenge') ? ((trial ? TRIAL_TABS : TABS).some((t) => t.id === screen) ? screen : 'me') : back;
    setBack(from);
    if (!IS_NATIVE && s !== screen) history.pushState({ screen: s, back: from }, '');
    setScreen(s);
    window.scrollTo({ top: 0 });
  };
  const activeTab = trial && screen === 'challenge' ? 'challenge' : PARENT[screen] ? back : screen;
  // the store apps don't sell memberships, so they have no way to the plans page
  const upgrade = CAN_BUY ? () => go('membership') : undefined;

  return (
    <>
      {isCoach && (
        <div className="coachview">
          <button onClick={() => setCoachView(null)}>{tr('‹ Dashboard')}</button>
          <button className={coachView === 'private' ? 'is-on' : ''} onClick={() => setCoachView('private')}>{tr('My app')}</button>
          <button className={coachView === 'accountable' ? 'is-on' : ''} onClick={() => setCoachView('accountable')}>{tr('See as Basic')}</button>
        </div>
      )}
      {syncStatus === 'offline' && <p className="offline" role="status">{tr('No connection. What you write is kept on your phone and sent when you are back online.')}</p>}
      <main className="app">
       {unread > 0 && (screen === 'today' || screen === 'challenge') && (
         <button className="card future-teaser message-notice" onClick={() => go('partner')}>
           <span aria-hidden>💬</span>
           <span><strong>{tr('New message from {coach}', { coach: state.profile.partnerName })}</strong><small>{tr('Tap to read and reply.')}</small></span>
           <span aria-hidden>›</span>
         </button>
       )}
       <ErrorBoundary key={screen}><Suspense fallback={<Loading />}>
        {screen === 'today' && <Today onShare={() => go('partner')} onWeekly={() => go('week')} onUniverse={() => go('universe')} onChallenge={() => go('challenge')} />}
        {screen === 'train' && <Train onUpgrade={upgrade} onUniverse={() => go('universe')} />}
        {screen === 'universe' && <Universe onBack={() => go(back)} onUpgrade={upgrade} onGo={go} />}
        {screen === 'team' && <Team />}
        {screen === 'health' && (
          <div className="stack">
            <header className="page-head">
              <h1>{tr('Health')}</h1>
              <p className="muted">{tr('Food, body and recovery: what you measure, you can improve.')}</p>
            </header>
            <button className="card future-teaser" onClick={() => go('future')}>
              <span aria-hidden>⏳</span>
              <span><strong>{tr('What happens if…')}</strong><small>{tr('See what sleep, food, exercise and stress do to you over a week, a month, a year.')}</small></span>
              <span aria-hidden>›</span>
            </button>
            <Health userId={userId} tier={coachView === 'private' ? null : activeTier} onUpgrade={upgrade} />
          </div>
        )}
        {screen === 'mind' && <Mind onUpgrade={upgrade} onBack={() => go(back)} />}
        {screen === 'future' && <Future onBack={() => go(back)} />}
        {screen === 'challenge' && <Challenge member={!trial} onBack={trial ? undefined : () => go(back)} onContinue={trial && CAN_BUY ? () => go('membership') : undefined} />}
        {screen === 'partner' && <Partner />}
        {screen === 'me' && <Me onWeekly={() => go('week')} onGoals={() => go('goals')} onMind={() => go('mind')} onFuture={() => go('future')} onMembership={upgrade} />}
        {screen === 'goals' && <Goals onBack={() => go(back)} />}
        {screen === 'week' && <WeeklyReview onBack={() => go(back)} />}
        {screen === 'membership' && <Membership onBack={() => go(back)} />}
       </Suspense></ErrorBoundary>
      </main>
      <nav className="tabbar">
        {(trial ? TRIAL_TABS : TABS).map((t) => (
          <button key={t.id} className={activeTab === t.id ? 'is-on' : ''} aria-current={activeTab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
            <t.Icon />
            {tr(t.label)}
            {t.id === 'partner' && unread > 0 && <span className="badge tabbar__badge" aria-label={tr('{n} unread messages', { n: unread })}>{unread}</span>}
          </button>
        ))}
      </nav>
    </>
  );
}

export default function App() {
  return <ErrorBoundary><Suspense fallback={<Loading />}><Root /></Suspense></ErrorBoundary>;
}

function Root() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovering, setRecovering] = useState(false);
  // opened an invitation from the coach: choose a password and accept the terms first
  const [inviting, setInviting] = useState(OPENED_INVITE);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true); // opened the reset link from the email
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // public pages (no login needed)
  if (location.pathname === PRIVACY_PATH) return <Legal page="privacy" />;
  if (location.pathname === TERMS_PATH) return <Legal page="terms" />;
  // The waitlist is closed: old /venteliste links go straight to sign-up.
  if (location.pathname === '/venteliste') history.replaceState(null, '', '/');
  if (location.pathname === CHALLENGE_PATH) {
    // public challenge link: sign-up shows the free Unbreakable 30 version
    rememberChallenge();
    history.replaceState(null, '', '/');
  }
  if (location.pathname === CUSTOMER_PATH) {
    // invite link for existing customers: remember it, then continue as the normal app (sign up → wait for activation)
    rememberExistingCustomer();
    history.replaceState(null, '', '/');
  }
  if (session === undefined) return <Loading />;
  if (!session) return <main className="app"><Auth /></main>;
  if (inviting) return <main className="app"><NewPassword invite onDone={() => setInviting(false)} /></main>;
  if (recovering) return <main className="app"><NewPassword onDone={() => setRecovering(false)} /></main>;
  return (
    // key: a different account gets a fresh store
    <StoreProvider key={session.user.id} userId={session.user.id} email={session.user.email ?? ''}>
      <Shell />
    </StoreProvider>
  );
}
