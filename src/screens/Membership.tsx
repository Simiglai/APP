import { getLang, t } from '../i18n';
import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../lib/store';
import { EXPERTS, PLANS, type AddonId, type Tier } from '../lib/plans';
import { formatPrice } from '../config';
import { BOOKING_URL, COACH_NAME, type Currency } from '../config';
import { callFunction, supabase } from '../lib/supabase';
import { ComparisonTable, LegalLinks, PlanPrice } from '../ui';
import { TERMS_PATH } from '../lib/paths';

/**
 * Plans + Stripe checkout. With `gate`, it is the first screen for clients without an active plan.
 */
export default function Membership({ onBack, gate }: { onBack?: () => void; gate?: boolean }) {
  const { state, updateProfile, activeTier: tierOrTrial, trial, refresh, sendMessage, email } = useStore();
  // challenge participants have Basis on trial: here they choose and pay like everyone else
  const activeTier = trial ? null : tierOrTrial;
  const { approvedTiers, requestedTier, name } = state.profile;
  const currency = state.profile.currency;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const returned = new URLSearchParams(location.search).get('checkout');

  useEffect(() => {
    // back from Stripe: fetch the new plan (the webhook may need a few seconds)
    if (returned === 'success' || returned === 'changed') {
      const timers = [1500, 4000, 8000].map((ms) => window.setTimeout(refresh, ms));
      return () => timers.forEach(window.clearTimeout);
    }
  }, [returned, refresh]);

  /** Calendly link prefilled with the client's name and email, so the coach knows who booked. */
  const bookingLink = `${BOOKING_URL}?${new URLSearchParams({ name, email })}`;
  const needsCall = (tier: Tier) => tier !== 'accountable' && !approvedTiers.includes(tier);
  const requestCall = (tier: Tier) => {
    updateProfile({ requestedTier: tier, requestedAt: new Date().toISOString() });
    if (requestedTier !== tier) sendMessage(t('📞 I’m booking a call to apply for {plan}.', { plan: PLANS.find((p) => p.id === tier)?.name ?? '' }));
  };

  const go = async (fn: 'create-checkout' | 'customer-portal', body: Record<string, unknown>, key: string) => {
    setBusy(key);
    setError('');
    try {
      const { url } = await callFunction<{ url: string }>(fn, { ...body, locale: getLang(), returnUrl: location.origin + location.pathname });
      location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? t(e.message) : t('Something went wrong — please try again.'));
      setBusy(null);
    }
  };

  const buy = (addon: AddonId) => go('create-checkout', { addon }, addon);

  // new subscription, or a switch of the existing one (handled by the same function)
  const [waiver, setWaiver] = useState(false);
  const choose = (tier: Tier) => {
    if (!activeTier && !waiver) return setError(t('Please tick the box above the plans first.'));
    go('create-checkout', { tier, currency: currency.toLowerCase(), waiver: activeTier ? undefined : true }, tier);
  };

  return (
    <div className="stack">
      <header className="page-head">
        {onBack && (
          <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t("‹ Back")}</button>
        )}
        <h1>{gate ? `${t('Welcome')}${state.profile.name ? `, ${state.profile.name}` : ''}` : t('Personal coaching')}</h1>
        <p className="muted">
          {gate ? t('Personal coaching with {coach}. Have {coach} in your pocket: flexible and easy.', { coach: COACH_NAME }) : t('Have {coach} in your pocket: flexible and easy.', { coach: COACH_NAME })} {t('Fit your plan to your needs: adjust it month by month.')}
        </p>
        <div className="segmented" role="radiogroup" aria-label="Currency">
          {(['DKK', 'USD'] as Currency[]).map((c) => (
            <button key={c} role="radio" aria-checked={currency === c} className={currency === c ? 'is-on' : ''} onClick={() => updateProfile({ currency: c })}>
              {c}
            </button>
          ))}
        </div>
      </header>

      {returned === 'session' && (
        <Card>
          <p>{t('Thank you! Your session is paid. Write in the chat when it suits you, and we’ll find a time.')}</p>
        </Card>
      )}
      {(returned === 'success' || returned === 'changed') && (
        <Card>
          <p>{returned === 'success' ? t('Payment received — your plan is being activated.') : t('Your plan is being changed.')}</p>
          <button className="btn btn--ghost" onClick={refresh}>{t("Refresh")}</button>
        </Card>
      )}
      {error && <p className="error">{error}</p>}

      {!activeTier && (
        <label className="consent card">
          <input type="checkbox" checked={waiver} onChange={(e) => { setWaiver(e.target.checked); setError(''); }} />
          <span>
            {t('I accept the')} <a href={TERMS_PATH} target="_blank" rel="noopener">{t('terms of sale')}</a>
            {t(' and that my access starts immediately, so the 14-day right of withdrawal lapses.')}
          </span>
        </label>
      )}

      <ComparisonTable currency={currency} />

      {PLANS.map((p) => {
        const on = p.id === activeTier;
        return (
          <section key={p.id} className={`card plan${on ? ' plan--current' : ''}`}>
            <div className="plan__head">
              <h2>{p.name}</h2>
              {on && <span className="tag tag--challenge">{t("Your plan")}</span>}
            </div>
            <PlanPrice plan={p} currency={currency} />
            <p className="muted">{t(p.tagline)}</p>
            <ul className="plan__list">
              {p.bullets.map((b) => (
                <li key={b}>{t(b)}</li>
              ))}
            </ul>
            {!on && needsCall(p.id) && (
              <>
                <p className="call-note">
                  {requestedTier === p.id
                    ? t('📞 Call requested. {coach} will unlock {plan} for you after your call.', { coach: COACH_NAME, plan: p.name })
                    : t('{plan} starts with a free 30-minute call with {coach}, to make sure it’s the right fit.', { coach: COACH_NAME, plan: p.name })}
                </p>
                <a className="btn" href={bookingLink} target="_blank" rel="noopener" onClick={() => requestCall(p.id)}>
                  {requestedTier === p.id ? t('Book another time') : t('Book a call to apply')}
                </a>
              </>
            )}
            {!on && !needsCall(p.id) && (
              <button className="btn" disabled={!!busy} onClick={() => choose(p.id)}>
                {busy === p.id ? (activeTier ? t('Switching…') : t('Opening secure checkout…')) : activeTier ? t('Switch to {plan}', { plan: p.name }) : t('Choose {plan}', { plan: p.name })}
                {p.id !== 'accountable' && !activeTier && ` ✓ ${t('approved')}`}
              </button>
            )}
          </section>
        );
      })}

      <section className="card sessions" id="sessions">
        <header className="card__head">
          <h2>{t('Add-on: 1:1 sessions')}</h2>
          <p className="card__hint">{t('90 minutes one-to-one with Team Simiglai. Pay once, then book a time together in the chat.')}</p>
        </header>
        {EXPERTS.map((x) => (
          <div key={x.id} className="expert">
            <div className="expert__who">
              <strong>{x.name}</strong>
              <small>{t(x.role)}</small>
            </div>
            <div className="expert__offers">
              {x.offers.map((o) => (
                <button key={o.id} className="btn btn--ghost expert__buy" disabled={!!busy || !activeTier} onClick={() => buy(o.id)}>
                  <span>{o.sessions === 1 ? t('1 session') : t('{n} sessions', { n: o.sessions })}</span>
                  <strong>{busy === o.id ? t('Opening…') : formatPrice(o.DKK, 'DKK')}</strong>
                  {o.sessions > 1 && <small>{t('{price} per session', { price: formatPrice(Math.round(o.DKK / o.sessions), 'DKK') })}</small>}
                </button>
              ))}
            </div>
          </div>
        ))}
        {!activeTier && <p className="muted small">{t('Choose a plan first. Then you can add sessions.')}</p>}
      </section>

      {activeTier && state.profile.role === 'client' && (
        <button className="btn btn--ghost" disabled={!!busy} onClick={() => go('customer-portal', {}, 'portal')}>
          {busy === 'portal' ? t('Opening…') : t('Card, receipts & cancel')}
        </button>
      )}


      <p className="muted small center">{t("Secure payments by Stripe. Monthly plans can be cancelled any time.")}</p>
      <LegalLinks />
      {gate && (
        <button className="btn btn--link" onClick={() => supabase.auth.signOut()}>{t("Log out")}</button>
      )}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <section className="card">{children}</section>;
}
