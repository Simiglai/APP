import { t } from '../i18n';

const VALUE_OPTIONS = ['Discipline', 'Health', 'Family', 'Growth', 'Courage', 'Integrity', 'Freedom', 'Faith', 'Service', 'Excellence', 'Joy', 'Wealth', 'Love', 'Adventure'];

/** Pick up to 3 core values. */
export default function ValuePicker({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="chips">
      {VALUE_OPTIONS.map((v) => {
        const on = values.includes(v);
        return (
          <button key={v} type="button" aria-pressed={on} disabled={!on && values.length >= 3} className={`chip${on ? ' is-on' : ''}`} onClick={() => onChange(on ? values.filter((x) => x !== v) : [...values, v])}>
            {t(v)}
          </button>
        );
      })}
    </div>
  );
}
