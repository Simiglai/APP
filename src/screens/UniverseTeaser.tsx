import { t } from '../i18n';
import { hasFeature } from '../lib/plans';
import { useStore } from '../lib/store';

/** Card that opens the universe, used on Today and Training. */
export function UniverseTeaser({ onOpen }: { onOpen: () => void }) {
  const { activeTier, trial } = useStore();
  const allowed = !trial && hasFeature(activeTier, 'universe');
  return (
    <button className="card future-teaser" onClick={onOpen}>
      <span aria-hidden>🌍</span>
      <span><strong>{t('Patrick’s universe')}</strong><small>{t('Training, recovery, recipes and recommendations')}</small></span>
      <span aria-hidden>{allowed ? '›' : '🔒'}</span>
    </button>
  );
}
