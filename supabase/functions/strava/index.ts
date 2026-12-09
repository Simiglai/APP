// Strava connection for the health agent.
//   POST {action:'status'|'connect'|'sync'|'disconnect'} with the user's JWT.
//   GET  ?code=…&state=… is Strava's OAuth redirect (no JWT — the one-time state identifies the user).
// Tokens live in strava_connections, which only this function (service role) can read.
// Deploy with verify_jwt = false (the OAuth redirect carries no JWT); POSTs check the JWT themselves.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CLIENT_ID = Deno.env.get('STRAVA_CLIENT_ID')?.trim();
const CLIENT_SECRET = Deno.env.get('STRAVA_CLIENT_SECRET')?.trim();
const APP_URL = (Deno.env.get('APP_URL') ?? 'https://app.patricksimiglai.com').replace(/\/$/, '');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const REDIRECT_URI = `${SUPABASE_URL}/functions/v1/strava`;
const API = 'https://www.strava.com/api/v3';
const FIRST_SYNC_DAYS = 90;
const MAX_DETAIL_CALLS = 40; // Strava allows 100 requests / 15 min; detail calls give the calories

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
/** Where Strava sends the user back to: the web app, or the native app via its URL scheme (state ends in ".app"). */
const APP_SCHEME = 'com.patricksimiglai.app';
const back = (result: string, native = false) =>
  Response.redirect(native ? `${APP_SCHEME}://strava?strava=${encodeURIComponent(result)}` : `${APP_URL}/?strava=${encodeURIComponent(result)}`, 302);
const admin = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

type Conn = { user_id: string; access_token: string | null; refresh_token: string | null; expires_at: string | null; last_sync_at: string | null; athlete_name: string };
type Summary = {
  id: number; name: string; sport_type: string; start_date_local: string; moving_time: number; elapsed_time: number;
  distance: number; total_elevation_gain: number; average_heartrate?: number; max_heartrate?: number; average_watts?: number;
  suffer_score?: number | null; workout_type?: number | null; kilojoules?: number; calories?: number; description?: string | null;
};

async function tokenRequest(params: Record<string, string>) {
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID!, client_secret: CLIENT_SECRET!, ...params }),
  });
  if (!res.ok) throw new Error(`Strava login failed (${res.status}).`);
  return await res.json() as { access_token: string; refresh_token: string; expires_at: number; athlete?: { id: number; firstname?: string; lastname?: string } };
}

async function accessToken(conn: Conn) {
  if (conn.access_token && conn.expires_at && Date.parse(conn.expires_at) > Date.now() + 120_000) return conn.access_token;
  if (!conn.refresh_token) throw new Error('Strava is not connected.');
  const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: conn.refresh_token });
  await admin.from('strava_connections').update({
    access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(t.expires_at * 1000).toISOString(),
  }).eq('user_id', conn.user_id);
  return t.access_token;
}

async function strava<T>(token: string, path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 429) throw new Error('Strava rate limit reached — try again in 15 minutes.');
  if (res.status === 401) throw new Error('Strava access was revoked — connect again.');
  if (!res.ok) throw new Error(`Strava error (${res.status}).`);
  return await res.json() as T;
}

const row = (uid: string, a: Summary, kcal: number | null) => ({
  id: a.id,
  user_id: uid,
  date: a.start_date_local.slice(0, 10),
  start_local: a.start_date_local.replace('Z', ''),
  sport_type: a.sport_type,
  name: a.name ?? '',
  description: (a.description ?? '').slice(0, 2000),
  moving_time_s: a.moving_time,
  elapsed_time_s: a.elapsed_time,
  distance_m: a.distance,
  elevation_m: a.total_elevation_gain,
  kcal,
  avg_hr: a.average_heartrate ?? null,
  max_hr: a.max_heartrate ?? null,
  avg_watts: a.average_watts ?? null,
  relative_effort: a.suffer_score == null ? null : Math.round(a.suffer_score),
  workout_type: a.workout_type ?? null,
  source: 'strava',
  synced_at: new Date().toISOString(),
});

async function sync(conn: Conn) {
  const token = await accessToken(conn);
  // re-read the last 3 days on every sync: activities get edited (names, descriptions) after upload
  const since = conn.last_sync_at ? Date.parse(conn.last_sync_at) - 3 * 86_400_000 : Date.now() - FIRST_SYNC_DAYS * 86_400_000;
  const list: Summary[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await strava<Summary[]>(token, `/athlete/activities?after=${Math.floor(since / 1000)}&per_page=100&page=${page}`);
    list.push(...batch);
    if (batch.length < 100) break;
  }
  if (!list.length) {
    await admin.from('strava_connections').update({ last_sync_at: new Date().toISOString() }).eq('user_id', conn.user_id);
    return { synced: 0 };
  }
  // calories are only on the detailed activity: fetch details for activities we have no calories for yet
  const { data: known } = await admin.from('health_activities').select('id, kcal').in('id', list.map((a) => a.id));
  const kcalById = new Map((known ?? []).map((k: { id: number; kcal: number | null }) => [Number(k.id), k.kcal]));
  let calls = 0;
  const rows = [];
  for (const a of list) {
    let kcal = kcalById.get(a.id) ?? null;
    let detail: Summary = a;
    if (kcal == null && calls < MAX_DETAIL_CALLS) {
      calls++;
      detail = await strava<Summary>(token, `/activities/${a.id}`).catch(() => a);
      kcal = detail.calories ? Math.round(detail.calories) : null;
    }
    if (kcal == null && a.kilojoules) kcal = Math.round(a.kilojoules); // cycling: ~1 kJ of work ≈ 1 kcal burned
    rows.push(row(conn.user_id, { ...a, description: detail.description ?? a.description }, kcal));
  }
  const { error } = await admin.from('health_activities').upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(error.message);
  // more detail calls needed than one sync allows: leave last_sync_at so the next sync picks them up
  const complete = calls < MAX_DETAIL_CALLS;
  if (complete) await admin.from('strava_connections').update({ last_sync_at: new Date().toISOString() }).eq('user_id', conn.user_id);
  return { synced: rows.length, more: !complete };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // ── OAuth redirect from Strava ──
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const state = url.searchParams.get('state');
      if (!state) return back('error');
      const native = state.endsWith('.app');
      const { data: conn } = await admin.from('strava_connections').select('user_id, state_expires_at').eq('state', state).maybeSingle();
      if (!conn || !conn.state_expires_at || Date.parse(conn.state_expires_at) < Date.now()) return back('expired', native);
      const code = url.searchParams.get('code');
      const scope = url.searchParams.get('scope') ?? '';
      if (url.searchParams.get('error') || !code) {
        await admin.from('strava_connections').update({ state: null, state_expires_at: null }).eq('user_id', conn.user_id);
        return back('denied', native);
      }
      if (!scope.includes('activity:read')) return back('scope', native);
      const t = await tokenRequest({ grant_type: 'authorization_code', code });
      await admin.from('strava_connections').update({
        athlete_id: t.athlete?.id ?? null,
        athlete_name: [t.athlete?.firstname, t.athlete?.lastname].filter(Boolean).join(' ').trim(),
        access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(t.expires_at * 1000).toISOString(),
        scope, state: null, state_expires_at: null,
      }).eq('user_id', conn.user_id);
      return back('connected', native);
    }

    // ── App calls ──
    const db = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await db.auth.getUser();
    if (!user) return json({ error: 'Please log in again.' }, 401);
    const { data: profile } = await admin.from('profiles').select('role, plan, plan_status').eq('id', user.id).single();
    const allowed = profile?.role === 'coach' ||
      (['active', 'trialing'].includes(profile?.plan_status) && ['perform', 'elite', 'private'].includes(profile?.plan));
    if (!allowed) return json({ error: 'Strava is part of Perform, Elite and Private.' }, 403);

    const body = await req.json().catch(() => ({}));
    const { data: conn } = await admin.from('strava_connections').select('*').eq('user_id', user.id).maybeSingle();
    const connected = !!conn?.refresh_token;

    if (body.action === 'status') {
      return json({ configured: !!(CLIENT_ID && CLIENT_SECRET), connected, athlete: conn?.athlete_name ?? '', last_sync_at: conn?.last_sync_at ?? null });
    }
    if (!CLIENT_ID || !CLIENT_SECRET) return json({ error: 'Strava is not set up yet (missing STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET).' }, 503);

    if (body.action === 'connect') {
      const state = crypto.randomUUID() + (body.native ? '.app' : '');
      await admin.from('strava_connections').upsert({ user_id: user.id, state, state_expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }, { onConflict: 'user_id' });
      const url = new URL('https://www.strava.com/oauth/mobile/authorize');
      url.search = new URLSearchParams({
        client_id: CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: 'code', approval_prompt: 'auto', scope: 'read,activity:read_all', state,
      }).toString();
      return json({ url: url.toString() });
    }
    if (body.action === 'sync') {
      if (!connected) return json({ error: 'Strava is not connected.' }, 400);
      return json(await sync(conn as Conn));
    }
    if (body.action === 'disconnect') {
      if (conn?.access_token) {
        await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { Authorization: `Bearer ${conn.access_token}` } }).catch(() => null);
      }
      await admin.from('strava_connections').delete().eq('user_id', user.id);
      return json({ ok: true });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    if (req.method === 'GET') return back('error');
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, 500);
  }
});
