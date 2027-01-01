import { getLang, t } from './i18n';
import type { Photo } from './content/photos';
import { Component, useState, type ReactNode } from 'react';
import { formatPrice } from './config';
import { useStore } from './lib/store';
import { CAN_BUY } from './lib/native';
import { COMPARISON, PLANS, planCurrency, planFor, priceLabel, type Feature, type Plan } from './lib/plans';
import type { Currency } from './config';

// `icon` is accepted for readability at call sites but not rendered — the brand look is clean typography.
export function Card({ title, hint, children, accent }: { title?: string; icon?: string; hint?: string; children: ReactNode; accent?: boolean }) {
  return (
    <section className={`card${accent ? ' card--accent' : ''}`}>
      {title && (
        <header className="card__head">
          <h2>{title}</h2>
          {hint && <p className="card__hint">{hint}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function TextField({ value, onChange, placeholder, multiline, label }: { value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; label?: string }) {
  const input = multiline ? (
    <textarea className="input" rows={2} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  );
  if (!label) return input;
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {input}
    </label>
  );
}

export function Scale({ value, onChange, max = 5, labels }: { value: number | null; onChange: (v: number) => void; max?: number; labels?: string[] }) {
  return (
    <div className="scale" role="radiogroup">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          className={`scale__btn${value === n ? ' is-on' : ''}`}
          onClick={() => onChange(n)}
        >
          {labels?.[n - 1] ?? n}
        </button>
      ))}
    </div>
  );
}

export function CheckRow({ done, text, onToggle, onText, placeholder }: { done: boolean; text: string; onToggle: () => void; onText: (v: string) => void; placeholder?: string }) {
  return (
    <div className={`checkrow${done ? ' is-done' : ''}`}>
      <button type="button" className="checkbox" aria-pressed={done} aria-label={done ? t('Mark not done') : t('Mark done')} onClick={onToggle}>
        {done ? '✓' : ''}
      </button>
      <input className="input input--bare" value={text} placeholder={placeholder} onChange={(e) => onText(e.target.value)} />
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress" aria-valuenow={Math.round(value * 100)} role="progressbar">
      <div className="progress__bar" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

/** Official Patrick Simiglai logo (from the design manual) — navy on light, white on dark. Never redrawn. */
export function BrandLogo({ variant = 'mark', className }: { variant?: 'mark' | 'logo'; className?: string }) {
  return (
    <picture>
      <source srcSet={`/brand/${variant}-white.png`} media="(prefers-color-scheme: dark)" />
      <img className={className} src={`/brand/${variant}-navy.png`} alt="Patrick Simiglai" />
    </picture>
  );
}

/** Shown in place of a feature the client's plan does not include. */
export function Locked({ feature, title, children, onUpgrade }: { feature: Feature; title: string; children?: ReactNode; onUpgrade?: () => void }) {
  const plan = planFor(feature);
  const { state } = useStore();
  return (
    <section className="card card--accent locked">
      <span className="tag tag--plan">{CAN_BUY ? `${plan.name} · ${priceLabel(plan, state.profile.currency)}` : plan.name}</span>
      <h2 className="locked__title">{title}</h2>
      {children && <div className="locked__body">{children}</div>}
      {CAN_BUY && onUpgrade ? (
        <button className="btn btn--invert" onClick={onUpgrade}>{t('Unlock with {plan}', { plan: plan.name })}</button>
      ) : (
        <p className="small">{t('Included in {plan}.', { plan: plan.name })}</p>
      )}
    </section>
  );
}

/** Links to the privacy policy and terms of sale. */
export function LegalLinks() {
  return (
    <p className="muted small center legal-links">
      <a href="/privatliv">{t('Privacy policy')}</a> · <a href="/handelsbetingelser">{t('Terms of sale')}</a>
    </p>
  );
}

/** Big plan price: "349 kr./md." or "50.000 kr. / 12 måneder" with "≈ 4.200 kr./md.". */
export function PlanPrice({ plan, currency }: { plan: Plan; currency: Currency }) {
  const cur = planCurrency(plan, currency);
  return (
    <>
      <p className="plan__price">
        {formatPrice(plan.price[cur] as number, cur)}
        <span>/{plan.billing === '12months' ? t('12 months') : t('month')}</span>
      </p>
      {plan.launch && (
        <p className="small plan__launch">🎉 {t('Opening price. Later {price}/month: join now and keep yours.', { price: formatPrice(plan.launch[cur], cur) })}</p>
      )}
      {plan.addOn && (
        <p className="muted small">{t('Basic + {price}/month', { price: formatPrice(plan.addOn[cur], cur) })}</p>
      )}
      {plan.monthlyEquivalent && (
        <p className="muted small plan__equiv">
          {t('≈ {price}/month · paid upfront, no automatic renewal', { price: formatPrice(plan.monthlyEquivalent, 'DKK') })}
        </p>
      )}
    </>
  );
}

/** Side-by-side comparison of all plans. */
export function ComparisonTable({ currency }: { currency: Currency }) {
  return (
    <div className="compare card">
      <table>
        <thead>
          <tr>
            <th />
            {PLANS.map((p) => (
              <th key={p.id} scope="col">
                <span className="compare__name">{p.name}</span>
                <span className="compare__price">{priceLabel(p, currency)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARISON.map((row) => (
            <tr key={row.label}>
              <th scope="row">{t(row.label)}</th>
              {PLANS.map((p) => {
                const c = row.cells[p.id];
                return (
                  <td key={p.id} aria-label={c === true ? t('Included') : c === false ? t('Not included') : t(c)}>
                    {c === true ? <span className="compare__yes">✓</span> : c === false ? <span className="compare__no">—</span> : <span className="compare__txt">{t(c)}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Full-width photo of Patrick with a dark fade and white text on top. */
export function PhotoHead({ photo, title, sub, line = true, tall, children }: { photo: Photo; title?: ReactNode; sub?: ReactNode; line?: boolean; tall?: boolean; children?: ReactNode }) {
  return (
    <header className={`photohead${tall ? ' photohead--tall' : ''}`} style={{ backgroundImage: `url(${photo.src})`, backgroundPosition: photo.pos ?? 'center' }}>
      {children}
      <div className="photohead__text">
        {title && <h1>{title}</h1>}
        {sub && <p>{sub}</p>}
        {line && <p className="photohead__line">“{photo.line[getLang()]}”</p>}
      </div>
    </header>
  );
}

/** A card that folds. Remembers what this person keeps open; `filled` shows a tick, so a closed card still tells its state. */
export function Fold({ id, title, hint, filled, startOpen = false, children }: { id: string; title: string; hint?: string; filled?: boolean; startOpen?: boolean; children: ReactNode }) {
  const key = `ps-fold:${id}`;
  const [open, setOpen] = useState(() => {
    try { const v = localStorage.getItem(key); return v ? v === '1' : startOpen; } catch { return startOpen; }
  });
  const toggle = () => {
    setOpen(!open);
    try { localStorage.setItem(key, open ? '0' : '1'); } catch { /* private mode */ }
  };
  return (
    <section className={`card fold${open ? ' is-open' : ''}`}>
      <button type="button" className="fold__head" aria-expanded={open} onClick={toggle}>
        <span className="card__head"><h2>{title}</h2>{hint && <p className="card__hint">{hint}</p>}</span>
        {filled && <span className="fold__done" aria-label={t('Filled in')}>✓</span>}
        <span className="fold__arrow" aria-hidden>›</span>
      </button>
      {open && children}
    </section>
  );
}

/** Catches a crash in one screen, so the person gets a way back instead of a white page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('screen crashed', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="stack center" style={{ paddingTop: '20vh' }}>
        <h1>{t('Something went wrong')}</h1>
        <p className="muted">{t('What you have written is saved. Load the app again to continue.')}</p>
        <button className="btn btn--big" onClick={() => location.replace('/')}>{t('Load again')}</button>
      </div>
    );
  }
}
