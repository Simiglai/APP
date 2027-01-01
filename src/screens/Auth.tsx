import { PHOTOS } from '../content/photos';
import { getLang, t, useLang } from '../i18n';
import { isExistingCustomer } from '../lib/existingCustomer';
import { cameForChallenge, joinsCohort } from '../lib/challenge';
import { IS_NATIVE, WEB_URL } from '../lib/native';
import { useState, type FormEvent } from 'react';
import { LINK_FAILED, supabase } from '../lib/supabase';
import { COACH_NAME, LEGAL_VERSION, defaultCurrency } from '../config';
import { PRIVACY_PATH, TERMS_PATH } from '../lib/paths';
import { BrandLogo, LegalLinks } from '../ui';

export default function Auth() {
  // the store apps are for existing members: they open on log in, without sign-up
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(IS_NATIVE || LINK_FAILED ? 'signin' : 'signup');
  const [sent, setSent] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const challenge = cameForChallenge() && !isExistingCustomer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(LINK_FAILED);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: location.origin,
          data: { name: name.trim(), language: getLang(), currency: defaultCurrency(), consent_version: LEGAL_VERSION, ...(challenge ? { challenge: 'unbreakable30', marketing: marketing ? 'true' : 'false' } : {}) },
        },
      });
      setBusy(false);
      if (error) return setError(friendly(error.message));
      if (!data.session) setConfirm(true); // email confirmation required: no session until the link is clicked
      return;
    }
    const { error } =
      mode === 'reset'
        ? await supabase.auth.resetPasswordForEmail(email, { redirectTo: WEB_URL })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setError(friendly(error.message)); setUnconfirmed(/not confirmed/i.test(error.message)); }
    else if (mode === 'reset') setSent(true);
  };

  if (confirm) {
    return (
      <div className="onboard auth">
        <BrandLogo variant="logo" className="onboard__logo" />
        <h1>{t('Check your email 📬')}</h1>
        <p className="muted">{t('We sent a confirmation link to {email}. Tap it to activate your account — then you’re in.', { email })}</p>
        <p className="muted small">{t('Can’t find it? Check your spam folder. Already have an account? Then no email is sent: just log in.')}</p>
        <button className="btn btn--big" onClick={() => { setConfirm(false); setMode('signin'); }}>{t('I’ve confirmed — log in')}</button>
        <Resend email={email} />
        <button className="btn btn--link" onClick={() => setConfirm(false)}>{t('Wrong email? Correct it')}</button>
      </div>
    );
  }

  return (
    <div className="onboard auth">
      <LangToggle />
      <div className="auth__photo" style={{ backgroundImage: `url(${(challenge ? PHOTOS.river : PHOTOS.mountain).src})` }}>
        <img src="/brand/logo-white.png" alt={COACH_NAME} />
      </div>
      {challenge && mode === 'signup' && <span className="tag tag--challenge" style={{ alignSelf: 'flex-start' }}>{t('Free · no card needed')}</span>}
      <h1>{mode === 'signup' && challenge ? t('Start Unbreakable 30') : mode === 'signup' ? t('Create your account') : mode === 'reset' ? t('Reset your password') : t('Welcome back')}</h1>
      <p className="muted">
        {mode === 'signup'
          ? challenge
            ? joinsCohort()
              ? t('30 days. No excuses. One task a day with {coach}: body, mind and courage. Everyone starts together on 1 January.', { coach: COACH_NAME })
              : t('30 days. No excuses. One task a day with {coach}: body, mind and courage. You start today.', { coach: COACH_NAME })
            : isExistingCustomer()
            ? t('Welcome! As an existing customer you just create your account here, with no payment. {coach} then activates your access.', { coach: COACH_NAME })
            : t('Personal coaching with {coach}. Have {coach} in your pocket: flexible and easy.', { coach: COACH_NAME })
          : mode === 'reset'
            ? t('Enter your email and we’ll send you a link to choose a new password.')
            : t('Log in to continue your streak.')}
      </p>
      <form className="stack" onSubmit={submit}>
        {mode === 'signup' && (
          <label className="field">
            <span className="field__label">{t("First name")}</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required />
          </label>
        )}
        <label className="field">
          <span className="field__label">{t("Email")}</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        {mode !== 'reset' && (
        <label className="field">
          <span className="field__label">{t("Password")}</span>
          <input
            className="input"
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            minLength={8}
            required
          />
          <button type="button" className="auth__show" onClick={() => setShow(!show)}>{show ? t('Hide password') : t('Show password')}</button>
          {mode === 'signup' && <span className="muted small">{t("At least 8 characters.")}</span>}
        </label>
        )}
        {mode === 'signup' && (
          <label className="consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              {t('I accept the')} <a href={TERMS_PATH} target="_blank" rel="noopener">{t('terms of sale')}</a> {t('and the')}{' '}
              <a href={PRIVACY_PATH} target="_blank" rel="noopener">{t('privacy policy')}</a>
              {t(', and I consent to my check-in data (e.g. mood, sleep and training) being processed so my coach can follow me.')}
            </span>
          </label>
        )}
        {mode === 'signup' && challenge && (
          <label className="consent">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            <span>{t('Yes please: send me tips and offers from {coach} by email. You can unsubscribe at any time.', { coach: COACH_NAME })}</span>
          </label>
        )}
        {sent && <p className="done-banner">{t("✓ Check your email for the reset link.")}</p>}
        {LINK_FAILED && !error && mode === 'signin' && <p className="error">{t('That link has expired or was already used. Try to log in. If it doesn’t work, get a new link below.')}</p>}
        {error && <p className="error">{error}</p>}
        {unconfirmed && mode === 'signin' && <Resend email={email} />}
        <button className="btn btn--big" disabled={busy || (mode === 'signup' && !consent)}>
          {busy ? '…' : mode === 'signup' && challenge ? t('Start for free') : mode === 'signup' ? t('Create account') : mode === 'reset' ? t('Send reset link') : t('Log in')}
        </button>
      </form>
      {IS_NATIVE ? (
        mode === 'reset' && <button className="btn btn--link" onClick={() => { setMode('signin'); setError(''); setSent(false); }}>{t('Back to log in')}</button>
      ) : (
        <button className="btn btn--link" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); setSent(false); }}>
          {mode === 'signup' ? t('Already have an account? Log in') : t('New here? Create an account')}
        </button>
      )}
      {mode === 'signin' && (
        <button className="btn btn--link" onClick={() => { setMode('reset'); setError(''); }}>{t("Forgot your password?")}</button>
      )}
      <LegalLinks />
    </div>
  );
}

/** Sends the confirmation link again. 60 seconds between two emails (the mail server refuses faster). */
function Resend({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  const send = async () => {
    setState('busy'); setError('');
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: WEB_URL } });
    if (error) { setState('idle'); return setError(/seconds|rate/i.test(error.message) ? t('Wait a minute before you ask for another email.') : error.message); }
    setState('sent');
    window.setTimeout(() => setState('idle'), 60_000);
  };
  return (
    <>
      <button type="button" className="btn btn--ghost" disabled={state !== 'idle' || !email.includes('@')} onClick={send}>
        {state === 'sent' ? t('✓ Sent. Check your inbox and spam.') : !email.includes('@') ? t('Write your email to get a new link') : t('Send the confirmation email again')}
      </button>
      {error && <p className="error">{error}</p>}
    </>
  );
}

const friendly = (msg: string) => {
  if (/invalid login/i.test(msg)) return t("Wrong email or password.");
  if (/not confirmed/i.test(msg)) return t('Please confirm your email first — check your inbox.');
  if (/already registered/i.test(msg)) return t("That email already has an account — log in instead.");
  if (/password/i.test(msg) && /characters/i.test(msg)) return t("Password must be at least 8 characters.");
  return msg;
};

/** Shown after opening the reset link from the email. */
export function NewPassword({ onDone, invite = false }: { onDone: () => void; invite?: boolean }) {
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (!error && invite) {
      const { error: e2 } = await supabase.rpc('record_consent', { version: LEGAL_VERSION });
      if (e2) { setBusy(false); return setError(e2.message); }
    }
    setBusy(false);
    if (error) setError(friendly(error.message));
    else {
      if (invite) history.replaceState(null, '', location.pathname);
      onDone();
    }
  };
  return (
    <div className="onboard auth">
      <BrandLogo variant="logo" className="onboard__logo" />
      <h1>{invite ? t('Welcome to Team Simiglai') : t('Choose a new password')}</h1>
      {invite && <p className="muted">{t('Choose a password, so you can log in again later.')}</p>}
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span className="field__label">{t("New password")}</span>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
          <span className="muted small">{t("At least 8 characters.")}</span>
        </label>
        {invite && (
          <label className="consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              {t('I accept the')} <a href={TERMS_PATH} target="_blank" rel="noopener">{t('terms of sale')}</a> {t('and the')}{' '}
              <a href={PRIVACY_PATH} target="_blank" rel="noopener">{t('privacy policy')}</a>
              {t(', and I consent to my check-in data (e.g. mood, sleep and training) being processed so my coach can follow me.')}
            </span>
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn btn--big" disabled={busy || (invite && !consent)}>{busy ? '…' : invite ? t('Get started') : t('Save new password')}</button>
      </form>
    </div>
  );
}

/** Dansk / English switch on the login screen (the app also follows the phone's language, and Me → Language). */
function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <button type="button" className="auth__lang" onClick={() => setLang(lang === 'da' ? 'en' : 'da')} aria-label={lang === 'da' ? 'Switch to English' : 'Skift til dansk'}>
      {lang === 'da' ? 'English' : 'Dansk'}
    </button>
  );
}
