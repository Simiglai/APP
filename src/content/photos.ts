/** Patrick's own photos from races and life (public/photos). Only photos where Patrick is alone or others are unrecognisable. */
import type { Lang } from '../i18n';

export type Photo = { src: string; pos?: string; line: Record<Lang, string> };

const p = (name: string, da: string, en: string, pos?: string): Photo => ({ src: `/photos/${name}.webp`, pos, line: { da, en } });

export const PHOTOS = {
  mountain: p('mountain', 'Store mål starter med ét skridt.', 'Big goals start with one step.', '50% 30%'),
  river: p('river', 'Det bliver vådt, koldt og hårdt. Gå alligevel.', 'It gets wet, cold and hard. Go anyway.', '50% 45%'),
  canyon: p('canyon', 'Hold det, du lover dig selv.', 'Keep the promises you make to yourself.', '60% 40%'),
  forest: p('forest', 'Ét skridt ad gangen. Hver dag.', 'One step at a time. Every day.', '50% 40%'),
  trail: p('trail', 'Vejen er lang. Det er derfor, den er værd at gå.', 'The road is long. That’s why it’s worth it.', '50% 55%'),
  climb: p('climb', 'Op ad bakke er der, hvor du bliver stærk.', 'Uphill is where you get strong.', '45% 35%'),
  rope: p('rope', 'Hold fast. Træk dig selv op.', 'Hold on. Pull yourself up.', '55% 40%'),
  nightRiver: p('night-river', 'Når det er mørkt, går du alligevel.', 'When it’s dark, you go anyway.', '50% 55%'),
  finish: p('finish', 'Målstregen er ikke målet. Personen du bliver, er.', 'The finish line isn’t the goal. Who you become is.', '55% 30%'),
  portrait: p('portrait', 'Jeg har været der. Jeg går med dig.', 'I’ve been there. I’ll walk with you.', '50% 25%'),
} as const;

/** One photo per day for Today, so the app feels alive. */
const DAILY: Photo[] = [PHOTOS.mountain, PHOTOS.river, PHOTOS.canyon, PHOTOS.forest, PHOTOS.trail, PHOTOS.climb, PHOTOS.rope, PHOTOS.nightRiver, PHOTOS.finish];
export function photoOfDay(date: string): Photo {
  const n = Math.floor(Date.parse(date) / 86400000);
  return DAILY[((n % DAILY.length) + DAILY.length) % DAILY.length];
}
