import { useState } from 'react';
import { t, useLang } from '../i18n';
import { PhotoHead } from '../ui';
import { PHOTOS } from '../content/photos';
import { FUTURE, METERS, METER_LABEL, STOPS, STOP_LABEL, type Area, type Path, type Stop } from '../content/future';

/** "What happens if…": sleep, food, exercise and mind over 1 week → 5 years, with and without the habit. */
export default function Future({ onBack }: { onBack?: () => void }) {
  const { lang } = useLang();
  const content = FUTURE[lang];
  const [area, setArea] = useState<Area>('sleep');
  const [path, setPath] = useState<Path>('skip');
  const [stop, setStop] = useState<Stop>('month');
  const a = content[area];
  const text = a.stops[stop][path];
  const idx = STOPS.indexOf(stop);

  return (
    <div className="stack future">
      {onBack && <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t('‹ Back')}</button>}
      <PhotoHead photo={PHOTOS.trail} title={t('What happens if…')} sub={t('Small choices every day become big differences over time. See what your habits do to you.')} line={false} />

      <div className="future__areas" role="tablist">
        {(Object.keys(content) as Area[]).map((k) => (
          <button key={k} role="tab" aria-selected={area === k} className={`future__area${area === k ? ' is-on' : ''}`} onClick={() => setArea(k)}>
            <span aria-hidden>{content[k].icon}</span>
            {content[k].label}
          </button>
        ))}
      </div>

      <div className="future__paths">
        {(['skip', 'do'] as Path[]).map((p) => (
          <button key={p} className={`future__path future__path--${p}${path === p ? ' is-on' : ''}`} onClick={() => setPath(p)} aria-pressed={path === p}>
            <small>{p === 'skip' ? t('If you don’t') : t('If you do')}</small>
            <span>{p === 'skip' ? a.skip : a.do}</span>
          </button>
        ))}
      </div>

      <section className="card future__time">
        <div className="future__stops">
          {STOPS.map((s, i) => (
            <button key={s} className={`future__stop${i <= idx ? ' is-past' : ''}${s === stop ? ' is-on' : ''}`} onClick={() => setStop(s)}>
              <span className="future__dot" />
              {STOP_LABEL[lang][s]}
            </button>
          ))}
        </div>
        <input
          type="range" min={0} max={STOPS.length - 1} step={1} value={idx}
          onChange={(e) => setStop(STOPS[Number(e.target.value)])}
          aria-label={t('Time')} className="future__range"
        />
      </section>

      <section className={`card future__story future__story--${path}`}>
        <p className="future__when">{t('After {time}', { time: STOP_LABEL[lang][stop] })}</p>
        <h2>{text.title}</h2>
        <ul>
          {text.points.map((p) => <li key={p}>{p}</li>)}
        </ul>
        {text.fact && (
          <div className="future__fact">
            <strong>{text.fact.big}</strong>
            <span>{text.fact.text}</span>
          </div>
        )}
      </section>

      <section className="card">
        <header className="card__head">
          <h2>{t('You in {time}', { time: STOP_LABEL[lang][stop] })}</h2>
          <p className="card__hint">{t('With and without the habit. An illustration of the direction, not a measurement.')}</p>
        </header>
        <div className="future__meters">
          {METER_LABEL[lang].map((label, i) => (
            <div key={label} className="future__meter">
              <span className="future__mlabel">{label}</span>
              <div className="future__bars">
                <div className="future__bar future__bar--skip" style={{ width: `${METERS.skip[stop][i]}%` }} />
                <div className="future__bar future__bar--do" style={{ width: `${METERS.do[stop][i]}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="future__legend">
          <span><i className="future__key future__key--skip" /> {t('Without')}</span>
          <span><i className="future__key future__key--do" /> {t('With')}</span>
        </div>
      </section>

      <details className="card future__sources">
        <summary>{t('Sources')}</summary>
        <ul>{a.sources.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="muted small">{t('Based on research about groups of people: tendencies and risks, not a promise for any one person and not medical advice. Talk to your doctor about your own health.')}</p>
      </details>
    </div>
  );
}
