import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { t } from '../i18n';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { hasFeature, type Feature } from '../lib/plans';
import { videoSource } from '../lib/library';
import { PHOTOS } from '../content/photos';
import { Card, Locked, PhotoHead, TextField } from '../ui';
import Library, { VideoPlayer, WorkoutDetail } from './Library';

/**
 * Patrick's universe (Athlete and up): train and recover with Patrick, his recipes and food, and what he recommends.
 * Training and recovery come from the workout library; food and recommendations are universe_items.
 */
type Section = 'train' | 'recovery' | 'food' | 'recommends';
type Stored = 'food' | 'recommends';
type Item = { id: string; section: Stored; title: string; body: string; url: string | null; image_path: string | null; is_ad: boolean; published: boolean; image?: string };

const SECTIONS: { id: Section; icon: string; title: string; sub: string }[] = [
  { id: 'train', icon: '🏋️', title: 'Train with Patrick', sub: 'Strength and mobility on video' },
  { id: 'recovery', icon: '🌿', title: 'Recovery with Patrick', sub: 'Recover, sleep and find calm' },
  { id: 'food', icon: '🥗', title: 'Patrick’s recipes and food', sub: 'What I eat, and how I make it' },
  { id: 'recommends', icon: '⭐', title: 'Patrick recommends', sub: 'Gear, books and things I use myself' },
];

async function loadItems(section: Stored): Promise<Item[]> {
  const { data } = await supabase.from('universe_items').select('id, section, title, body, url, image_path, is_ad, published').eq('section', section).order('created_at', { ascending: false });
  const rows = (data as Item[]) ?? [];
  const paths = rows.flatMap((r) => (r.image_path ? [r.image_path] : []));
  if (!paths.length) return rows;
  const { data: urls } = await supabase.storage.from('universe').createSignedUrls(paths, 3600);
  const byPath = new Map((urls ?? []).map((u) => [u.path, u.signedUrl]));
  return rows.map((r) => ({ ...r, image: (r.image_path && byPath.get(r.image_path)) || undefined }));
}

function ItemCard({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const video = videoSource(item.url);
  return (
    <article className="card universe__item">
      {item.image && <img src={item.image} alt="" loading="lazy" />}
      {item.is_ad && <span className="tag tag--mirror">{t('Advertisement')}</span>}
      <h2>{item.title}</h2>
      {video && <VideoPlayer url={item.url} title={item.title} />}
      {item.body && (item.body.length > 220 && !open
        ? <><p className="prewrap">{item.body.slice(0, 200).trimEnd()}…</p><button className="btn btn--link" onClick={() => setOpen(true)}>{t('Read all')}</button></>
        : <p className="prewrap">{item.body}</p>)}
      {item.url && !video && <a className="btn btn--ghost" href={item.url} target="_blank" rel={item.is_ad ? 'noopener sponsored' : 'noopener'}>{t('See it here ↗')}</a>}
    </article>
  );
}

function Items({ section }: { section: Stored }) {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => { loadItems(section).then(setItems); }, [section]);
  if (!items) return <div className="spinner" />;
  if (!items.length) return <p className="empty">{t('The first ones are on their way. Check back soon.')}</p>;
  return <>{items.map((i) => <ItemCard key={i.id} item={i} />)}</>;
}

/** Everything else in the app, so people can see what each plan opens. `screen` = where it lives for those who have it. */
type Place = 'health' | 'partner' | 'train' | 'mind';
const MORE: { feature: Feature; icon: string; title: string; text: string; screen?: Place }[] = [
  { feature: 'coach', icon: '💬', title: 'Chat with Patrick', text: 'Write to me when you need sparring or a push.', screen: 'partner' },
  { feature: 'health', icon: '🍽️', title: 'Food and body', text: 'Take a photo of your meal and get an estimate of calories and protein.', screen: 'health' },
  { feature: 'training', icon: '🏃', title: 'Your own training program', text: 'Running and strength, planned for you in TrainingPeaks.', screen: 'train' },
  { feature: 'healthpro', icon: '❤️', title: 'Health agent and Strava', text: 'Ask about your numbers, and get food targets that follow your training.', screen: 'health' },
  { feature: 'worksheets', icon: '🧠', title: 'Mental exercises', text: 'Fear setting, limiting beliefs, a letter from your future self and more.', screen: 'mind' },
  { feature: 'healthelite', icon: '🧪', title: 'Lab results and supplements', text: 'Keep track of your blood tests and your supplement plan.', screen: 'health' },
  { feature: 'privatedays', icon: '🏔️', title: 'Private days with Patrick', text: 'Days in my gym and home, events and a race in the US.' },
];

type Preview = { id: string; section: Section; title: string; minutes: number | null; image_path: string | null; image?: string };

/** What a locked area holds: titles and photos, never the content. */
function LockedList({ section }: { section: Section }) {
  const [rows, setRows] = useState<Preview[] | null>(null);
  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc('universe_preview');
      const list = ((data as Preview[]) ?? []).filter((r) => r.section === section);
      const paths = list.flatMap((r) => (r.image_path ? [r.image_path] : []));
      const urls = paths.length ? (await supabase.storage.from('universe').createSignedUrls(paths, 3600)).data ?? [] : [];
      setRows(list.map((r) => ({ ...r, image: urls.find((u) => u.path === r.image_path)?.signedUrl ?? undefined })));
    })();
  }, [section]);
  if (!rows) return <div className="spinner" />;
  if (!rows.length) return <p className="empty">{t('The first ones are on their way. Check back soon.')}</p>;
  return (
    <div className="universe__grid">
      {rows.map((r) => (
        <div key={r.id} className="card universe__tile is-locked">
          {r.image ? <img src={r.image} alt="" loading="lazy" /> : <span aria-hidden>{SECTIONS.find((x) => x.id === section)!.icon}</span>}
          <strong>{r.title}</strong>
          {r.minutes && <small>{r.minutes} min</small>}
          <span className="universe__lock" aria-hidden>🔒</span>
        </div>
      ))}
    </div>
  );
}

export default function Universe({ onBack, onUpgrade, onGo }: { onBack: () => void; onUpgrade?: () => void; onGo: (s: Place) => void }) {
  const { state, activeTier, trial } = useStore();
  const allowed = !trial && hasFeature(activeTier, 'universe');
  const [section, setSection] = useState<Section | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState<Feature | null>(null);
  // challenge participants see what the plans open, so nothing here is unlocked for them
  const has = (f: Feature) => !trial && hasFeature(activeTier, f);
  const workout = state.library.find((w) => w.id === open);
  const s = SECTIONS.find((x) => x.id === section);
  const go = (x: Section | null) => { setSection(x); window.scrollTo({ top: 0 }); };

  if (allowed && workout) return <WorkoutDetail workout={workout} onBack={() => setOpen(null)} />;
  if (s) {
    return (
      <div className="stack">
        <header className="page-head">
          <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={() => go(null)}>{t('‹ Back')}</button>
          <h1>{s.icon} {t(s.title)}</h1>
          <p className="muted">{t(s.sub)}</p>
        </header>
        {!allowed ? (
          <>
            <LockedList key={s.id} section={s.id} />
            <Locked feature="universe" title={t(s.title)} onUpgrade={onUpgrade}>
              <p>{t('Training, recovery, recipes and recommendations from Patrick are part of Athlete, Personal and Private.')}</p>
            </Locked>
          </>
        ) : s.id === 'train' || s.id === 'recovery'
          ? <Library key={s.id} categories={s.id === 'train' ? ['strength', 'mobility'] : ['recovery']} onOpen={setOpen} />
          : <Items section={s.id} />}
      </div>
    );
  }
  return (
    <div className="stack">
      <button className="btn btn--link" style={{ alignSelf: 'flex-start' }} onClick={onBack}>{t('‹ Back')}</button>
      <PhotoHead photo={PHOTOS.portrait} title={t('Patrick’s universe')} sub={t('Train, recover, eat and live with Patrick.')} />
      <div className="universe__grid">
        {SECTIONS.map((x) => (
          <button key={x.id} className={`card universe__tile`} onClick={() => go(x.id)}>
            <span aria-hidden>{x.icon}</span>
            <strong>{t(x.title)}</strong>
            <small>{t(x.sub)}</small>
            {!allowed && <span className="universe__lock" aria-hidden>🔒</span>}
          </button>
        ))}
      </div>
      <h2 className="universe__more">{t('More in the universe')}</h2>
      {MORE.map((m) => {
        const mine = has(m.feature);
        return (
          <div key={m.feature} className="stack">
            <button className="card future-teaser" disabled={mine && !m.screen} aria-expanded={mine ? undefined : more === m.feature} onClick={() => (mine ? m.screen && onGo(m.screen) : setMore(more === m.feature ? null : m.feature))}>
              <span aria-hidden>{m.icon}</span>
              <span><strong>{t(m.title)}</strong><small>{t(m.text)}</small></span>
              <span aria-hidden>{!mine ? '🔒' : m.screen ? '›' : '✓'}</span>
            </button>
            {more === m.feature && !mine && <Locked feature={m.feature} title={t(m.title)} onUpgrade={onUpgrade}><p>{t(m.text)}</p></Locked>}
          </div>
        );
      })}
    </div>
  );
}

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

/** Scale a phone photo down to max 1600 px JPEG before upload. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

type Draft = { id?: string; title: string; body: string; url: string; is_ad: boolean; image_path: string | null; file: File | null };
const blank: Draft = { title: '', body: '', url: '', is_ad: false, image_path: null, file: null };

/** Coach: recipes and recommendations. */
export function CoachUniverse() {
  const [section, setSection] = useState<Stored>('food');
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => loadItems(section).then(setItems), [section]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!draft) return;
    const url = draft.url.trim();
    if (url && !/^https:\/\//.test(url)) return setError(t('The link must start with https://'));
    setBusy(true); setError('');
    try {
      let image_path = draft.image_path;
      if (draft.file) {
        image_path = `${section}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from('universe').upload(image_path, await shrink(draft.file), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
      }
      const row = { section, title: draft.title.trim(), body: draft.body.trim(), url: url || null, is_ad: draft.is_ad, image_path };
      const res = draft.id ? await supabase.from('universe_items').update(row).eq('id', draft.id) : await supabase.from('universe_items').insert(row);
      if (res.error) throw res.error;
      if (draft.file && draft.image_path) await supabase.storage.from('universe').remove([draft.image_path]);
      setDraft(null);
      load();
    } catch (e) {
      setError(e instanceof Error && e.message !== 'image' ? e.message : t('The photo could not be read. Try a JPG or PNG.'));
    }
    setBusy(false);
  };
  const toggle = async (i: Item) => { await supabase.from('universe_items').update({ published: !i.published }).eq('id', i.id); load(); };
  const remove = async (i: Item) => {
    if (!confirm(t('Delete “{title}”?', { title: i.title }))) return;
    if (i.image_path) await supabase.storage.from('universe').remove([i.image_path]);
    await supabase.from('universe_items').delete().eq('id', i.id);
    load();
  };
  const food = section === 'food';

  return (
    <>
      <p className="muted small">{t('Only Athlete, Personal and Private see this. Training and recovery videos are added under Workouts.')}</p>
      <div className="chips">
        {(['food', 'recommends'] as const).map((x) => <button key={x} className={`chip${section === x ? ' is-on' : ''}`} onClick={() => { setSection(x); setDraft(null); }}>{x === 'food' ? `🥗 ${t('Recipes and food')}` : `⭐ ${t('Recommendations')}`}</button>)}
      </div>
      {draft ? (
        <Card title={food ? t('Recipe or food tip') : t('Recommendation')}>
          <TextField label={t('Title')} value={draft.title} onChange={(title) => setDraft({ ...draft, title })} />
          <label className="field">
            <span className="field__label">{t('Photo (optional)')}</span>
            <input className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, file: e.target.files?.[0] ?? null })} />
          </label>
          <TextField multiline label={food ? t('Ingredients and method') : t('Why do you recommend it?')} value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
          <TextField label={t('Link to video or product (optional)')} value={draft.url} onChange={(url) => setDraft({ ...draft, url })} placeholder="https://" />
          <label className="check universe__ad">
            <input type="checkbox" checked={draft.is_ad} onChange={(e) => setDraft({ ...draft, is_ad: e.target.checked })} />
            <span>{t('Mark as advertisement: I get paid, a commission or free products, or it is my own product')}</span>
          </label>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button className="btn btn--ghost" onClick={() => setDraft(null)}>{t('Cancel')}</button>
            <button className="btn" disabled={busy || !draft.title.trim()} onClick={save}>{busy ? '…' : t('Save')}</button>
          </div>
        </Card>
      ) : <button className="btn" onClick={() => { setError(''); setDraft({ ...blank }); }}>＋ {food ? t('New recipe') : t('New recommendation')}</button>}
      {items.length === 0 && <p className="empty">{t('Nothing here yet.')}</p>}
      {items.map((i) => (
        <div key={i.id} className="stack">
          <ItemCard item={i} />
          <div className="row">
            <button className="btn btn--link" onClick={() => { setError(''); setDraft({ id: i.id, title: i.title, body: i.body, url: i.url ?? '', is_ad: i.is_ad, image_path: i.image_path, file: null }); window.scrollTo({ top: 0 }); }}>{t('Edit')}</button>
            <button className="btn btn--link" onClick={() => toggle(i)}>{i.published ? t('Hide') : t('Publish')}</button>
            <button className="btn btn--link danger" onClick={() => remove(i)}>{t('Delete')}</button>
          </div>
        </div>
      ))}
    </>
  );
}
