/** Personal video greetings from the coach to one client. Private bucket "greetings", files under "<client id>/…". */
import { useEffect, useState, type ChangeEvent } from 'react';
import { t } from '../i18n';
import { supabase } from '../lib/supabase';
import { COACH_NAME } from '../config';

type Greeting = { id: string; path: string; created_at: string; seen_at: string | null };
const MAX_MB = 50;

async function signed(path: string) {
  const { data } = await supabase.storage.from('greetings').createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

/** Client side: the newest greetings, at the top of the challenge and Today. */
export function MyGreetings({ userId }: { userId: string }) {
  const [items, setItems] = useState<(Greeting & { url: string | null })[]>([]);
  useEffect(() => {
    supabase.from('coach_greetings').select('id, path, created_at, seen_at').eq('client_id', userId).order('created_at', { ascending: false }).limit(3)
      .then(async ({ data }) => setItems(await Promise.all(((data as Greeting[]) ?? []).map(async (g) => ({ ...g, url: await signed(g.path) })))));
  }, [userId]);
  const seen = (g: Greeting) => {
    if (g.seen_at) return;
    supabase.from('coach_greetings').update({ seen_at: new Date().toISOString() }).eq('id', g.id).then(() => {});
    setItems((xs) => xs.map((x) => (x.id === g.id ? { ...x, seen_at: new Date().toISOString() } : x)));
  };
  if (!items.length) return null;
  return (
    <>
      {items.map((g) => g.url && (
        <section key={g.id} className={`card greeting${g.seen_at ? '' : ' is-new'}`}>
          <p className="greeting__title">🎥 {t('A personal message from {coach}', { coach: COACH_NAME })}{!g.seen_at && <span className="tag">{t('New')}</span>}</p>
          <video className="challenge__clip" src={g.url} controls playsInline preload="metadata" onPlay={() => seen(g)} />
        </section>
      ))}
    </>
  );
}

/** Coach side: record or pick a video and send it to this client. */
export function SendGreeting({ clientId, name }: { clientId: string; name: string }) {
  const [items, setItems] = useState<Greeting[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => supabase.from('coach_greetings').select('id, path, created_at, seen_at').eq('client_id', clientId).order('created_at', { ascending: false })
    .then(({ data }) => setItems((data as Greeting[]) ?? []));
  useEffect(() => { load(); }, [clientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setMsg(t('The video is too big ({mb} MB). Max {max} MB: record a bit shorter, or in 1080p instead of 4K.', { mb: Math.round(file.size / 1048576), max: MAX_MB }));
    setBusy(true); setMsg(t('Uploading… keep the app open.'));
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
    const path = `${clientId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('greetings').upload(path, file, { contentType: file.type || 'video/mp4' });
    if (up.error) { setBusy(false); return setMsg(up.error.message); }
    const ins = await supabase.from('coach_greetings').insert({ client_id: clientId, path });
    if (ins.error) { setBusy(false); return setMsg(ins.error.message); }
    // email the client that there is a video waiting (best effort)
    await supabase.functions.invoke('challenge-mail?greetings=1', { body: {} }).catch(() => {});
    setBusy(false);
    setMsg(t('✓ Sent. {name} gets an email and sees the video at the top of the app.', { name: name || t('The client') }));
    load();
  };

  const remove = async (g: Greeting) => {
    if (!confirm(t('Delete this video?'))) return;
    await supabase.storage.from('greetings').remove([g.path]);
    await supabase.from('coach_greetings').delete().eq('id', g.id);
    load();
  };

  return (
    <div className="stack">
      <p className="muted small">{t('Record 20 seconds with their name, or pick a video. Only they can see it.')}</p>
      <label className={`btn btn--big${busy ? ' is-busy' : ''}`} style={{ textAlign: 'center' }}>
        {busy ? '…' : `🎥 ${t('Send a video message')}`}
        <input type="file" accept="video/*" capture="user" hidden disabled={busy} onChange={pick} />
      </label>
      {msg && <p className={msg.startsWith('✓') ? 'done-banner' : 'muted small'}>{msg}</p>}
      {items.map((g) => (
        <div key={g.id} className="session-row">
          <span>{new Date(g.created_at).toLocaleString()} · {g.seen_at ? t('✓ seen') : t('not seen yet')}</span>
          <button className="btn btn--link" onClick={() => remove(g)}>{t('Delete')}</button>
        </div>
      ))}
    </div>
  );
}
