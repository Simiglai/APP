import { t } from '../i18n';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { deleteAccount } from '../lib/account';
import { COACH_NAME } from '../config';

/**
 * Store apps only: shown to a signed-in account without an active membership.
 * App Store and Google Play rules: no prices, no buy buttons, no links to buy elsewhere.
 */
export default function NoMembership() {
  const { state, refresh, userId } = useStore();
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('Welcome')}{state.profile.name ? `, ${state.profile.name}` : ''}</h1>
        <p className="muted">{t('Your account doesn’t have an active membership yet.')}</p>
      </header>
      <section className="card">
        <p>{t('As soon as {coach} has activated your membership, everything opens here automatically.', { coach: COACH_NAME })}</p>
        <button className="btn" onClick={refresh}>{t('Check again')}</button>
      </section>
      <button className="btn btn--link" onClick={() => supabase.auth.signOut()}>{t('Log out')}</button>
      <button className="btn btn--link muted small" onClick={() => deleteAccount(userId)}>{t('Delete my account')}</button>
    </div>
  );
}
