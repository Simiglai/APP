import { t } from '../i18n';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { deleteAccount } from '../lib/account';
import { COACH_NAME } from '../config';
import { useEffect } from 'react';

/**
 * Shown to a signed-in account without an active membership when it can't buy here:
 * in the store apps (no prices or buy buttons allowed), and for existing customers who came via the /kunde link
 * (`existing`): the coach is told and activates their plan.
 */
export default function NoMembership({ existing = false }: { existing?: boolean }) {
  const { state, refresh, userId } = useStore();
  useEffect(() => {
    if (existing) supabase.rpc('request_existing_access').then(() => undefined); // once per account; tells the coach
  }, [existing]);
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('Welcome')}{state.profile.name ? `, ${state.profile.name}` : ''}</h1>
        <p className="muted">{existing ? t('Thanks! Your account is created.') : t('Your account doesn’t have an active membership yet.')}</p>
      </header>
      <section className="card">
        <p>
          {existing
            ? t('{coach} has been told that you are already a customer and will activate your access. You don’t need to pay anything here.', { coach: COACH_NAME })
            : t('As soon as {coach} has activated your membership, everything opens here automatically.', { coach: COACH_NAME })}
        </p>
        <button className="btn" onClick={refresh}>{t('Check again')}</button>
      </section>
      <button className="btn btn--link" onClick={() => supabase.auth.signOut()}>{t('Log out')}</button>
      <button className="btn btn--link muted small" onClick={() => deleteAccount(userId)}>{t('Delete my account')}</button>
    </div>
  );
}
