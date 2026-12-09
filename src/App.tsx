import { t as tr } from './i18n';
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { StoreProvider, useStore } from './lib/store';
import { OPENED_INVITE, supabase } from './lib/supabase';
import Auth, { NewPassword } from './screens/Auth';
import Legal, { PRIVACY_PATH, TERMS_PATH } from './screens/Legal';
import Waitlist, { WAITLIST_PATH } from './screens/Waitlist';
import Coach from './screens/Coach';
import Onboarding from './screens/Onboarding';
import Today from './screens/Today';
import Goals from './screens/Goals';
import Train from './screens/Train';
import Mind from './screens/Mind';
import Partner from './screens/Partner';
import Me from './screens/Me';
import WeeklyReview from './screens/WeeklyReview';
import Membership from './screens/Membership';
import { IconHealth, IconMe, IconPartner, IconTeam, IconToday, IconTrain } from './icons';
import Health from './screens/Health';
import Team from './screens/Team';

const TABS = [
  { id: 'today', label: 'Today', Icon: IconToday },
  { id: 'train', label: 'Train', Icon: IconTrain },
  { id: 'health', label: 'Health', Icon: IconHealth },
  { id: 'team', label: 'Team', Icon: IconTeam },
  { id: 'partner', label: 'Coach', Icon: IconPartner },
  { id: 'me', label: 'Me', Icon: IconMe },
] as const;
/** Sub-screens reachable from tabs but not shown in the tab bar. */
type Screen = (typeof TABS)[number]['id'] | 'week' | 'goals' | 'membership' | 'mind';
const PARENT: Partial<Record<Screen, Screen>> = { week: 'me', goals: 'me', membership: 'me', mind: 'me' };

function Shell() {
  const { state, activeTier, userId } = useStore();
  const [screen, setScreen] = useState<Screen>(() => (new URLSearchParams(location.search).has('checkout') ? 'membership' : 'today'));
  const [back, setBack] = useState<Screen>('me');

  if (state.profile.role === 'coach') return <Coach />;
  if (!state.profile.onboarded) return <main className="app"><Onboarding /></main>;
  if (!activeTier) return <main className="app"><Membership gate /></main>;

  const go = (s: Screen) => {
    if (PARENT[s]) setBack(TABS.some((t) => t.id === screen) ? screen : 'me');
    setScreen(s);
    window.scrollTo({ top: 0 });
  };
  const activeTab = PARENT[screen] ? back : screen;
  const upgrade = () => go('membership');

  return (
    <>
      <main className="app">
        {screen === 'today' && <Today onShare={() => go('partner')} onWeekly={() => go('week')} onTrain={() => go('train')} />}
        {screen === 'train' && <Train onUpgrade={upgrade} />}
        {screen === 'team' && <Team />}
        {screen === 'health' && (
          <div className="stack">
            <header className="page-head">
              <h1>{tr('Health')}</h1>
              <p className="muted">{tr('Food, body and recovery: what you measure, you can improve.')}</p>
            </header>
            <Health userId={userId} tier={activeTier} onUpgrade={upgrade} />
          </div>
        )}
        {screen === 'mind' && <Mind onUpgrade={upgrade} onBack={() => go(back)} />}
        {screen === 'partner' && <Partner />}
        {screen === 'me' && <Me onWeekly={() => go('week')} onGoals={() => go('goals')} onMind={() => go('mind')} onMembership={upgrade} />}
        {screen === 'goals' && <Goals onBack={() => go(back)} />}
        {screen === 'week' && <WeeklyReview onBack={() => go(back)} />}
        {screen === 'membership' && <Membership onBack={() => go(back)} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={activeTab === t.id ? 'is-on' : ''} onClick={() => go(t.id)}>
            <t.Icon />
            {tr(t.label)}
          </button>
        ))}
      </nav>
    </>
  );
}

export default function App() {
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
  if (location.pathname === WAITLIST_PATH) return <Waitlist />;
  if (session === undefined) return <div className="splash"><div className="spinner" aria-label="Loading" /></div>;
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
