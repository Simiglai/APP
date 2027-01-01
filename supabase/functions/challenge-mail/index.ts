// Unbreakable 30: every morning, email each participant the day's task (DA/EN).
// Called daily by pg_cron. Safe to call any number of times: it only sends the mails that are due, and
// challenge_mail_log keeps one mail per person per day, so a stray call sends nothing extra.
// GET ?u=<user id>&s=<signature> unsubscribes (the link at the bottom of every mail).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { CHALLENGE, CHALLENGE_LENGTH, DAILY_THREE } from '../../../src/content/challenge.ts';

const APP = 'https://app.patricksimiglai.com';
const FROM = 'Patrick Simiglai <noreply@patricksimiglai.com>';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const FN = `${Deno.env.get('SUPABASE_URL')}/functions/v1/challenge-mail`;

async function sign(id: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! + ':unsub'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(id));
  return Array.from(new Uint8Array(sig).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const page = (msg: string) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font-family:system-ui;padding:40px;text-align:center"><p>${msg}</p><p><a href="${APP}">Patrick Simiglai</a></p>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

type Habit = { text: string; done: boolean };
/** Their own three habits and whether they kept them yesterday. */
function habitBlock(lang: 'da' | 'en', habits: Habit[], ask: boolean) {
  const da = lang === 'da';
  if (!habits.length) return ask ? `<div style="border:2px solid #e0b252;border-radius:12px;padding:12px 14px;margin-top:14px;line-height:1.5"><b>${da ? 'Hvilke 3 vaner vil du holdes ansvarlig for?' : 'Which 3 habits do you want to be held accountable for?'}</b><br><a href="${APP}" style="color:#13264a;font-weight:700">${da ? 'Skriv dem i appen →' : 'Write them in the app →'}</a></div>` : '';
  return `<div style="border:2px solid #13264a;border-radius:12px;padding:12px 14px;margin-top:14px;line-height:1.6"><b>${da ? 'Dine vaner: det lovede du dig selv' : 'Your habits: what you promised yourself'}</b><br>${habits.map((h) => `• ${esc(h.text)}${h.done ? ` <span style="color:#1f8a4c;font-weight:700">${da ? '✓ klaret i går' : '✓ done yesterday'}</span>` : ''}`).join('<br>')}<br><span style="color:#4b5563;font-size:14px">${da ? 'Sæt flueben i appen i aften. Jeg følger med.' : 'Tick them off in the app tonight. I’m following along.'}</span></div>`;
}
const habitText = (lang: 'da' | 'en', habits: Habit[]) => habits.length ? `\n\n${lang === 'da' ? 'Dine vaner' : 'Your habits'}:\n${habits.map((h) => `• ${h.text}`).join('\n')}` : '';

async function habitsOf(ids: string[]) {
  const out = new Map<string, Habit[]>();
  if (!ids.length) return out;
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Copenhagen' });
  const [{ data: rows, error }, { data: ticks }] = await Promise.all([
    admin.from('habits').select('id, user_id, text').in('user_id', ids).is('archived_at', null).order('slot'),
    admin.from('habit_checks').select('habit_id').in('user_id', ids).eq('day', yesterday),
  ]);
  if (error) console.error('habits', error.message);
  const done = new Set((ticks ?? []).map((x) => x.habit_id));
  for (const r of rows ?? []) out.set(r.user_id, [...(out.get(r.user_id) ?? []), { text: r.text, done: done.has(r.id) }]);
  return out;
}

function habitMail(lang: 'da' | 'en', name: string, habits: Habit[], unsub: string) {
  const da = lang === 'da';
  const hi = `${da ? 'Godmorgen' : 'Good morning'}${name ? ` ${esc(name)}` : ''}`;
  const subject = da ? 'Dine vaner i dag' : 'Your habits today';
  const stop = da ? 'Stop påmindelserne om dine vaner' : 'Stop the habit reminders';
  const html = `<!doctype html><html><body style="margin:0;background:#f1f1f1;font-family:Helvetica,Arial,sans-serif;color:#1c2333"><div style="max-width:520px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:18px;padding:24px">
  <p style="margin:0">${hi},</p>${habitBlock(lang, habits, false)}
  <p style="text-align:center;margin:22px 0 4px"><a href="${APP}" style="background:#13264a;color:#fff;text-decoration:none;font-weight:700;letter-spacing:.08em;padding:14px 26px;border-radius:12px;display:inline-block">${da ? 'ÅBN APPEN' : 'OPEN THE APP'}</a></p>
  <p style="color:#4b5563;margin:16px 0 0">/Patrick</p></div>
  <p style="font-size:12px;text-align:center"><a href="${unsub}" style="color:#6b7280">${stop}</a></p></div></body></html>`;
  return { subject, html, text: `${hi},${habitText(lang, habits)}\n\n${APP}\n\n${stop}: ${unsub}` };
}

const OFFER_DAYS = [21, 25, 28, 30];

function mail(lang: 'da' | 'en', name: string, n: number, unsub: string, member = false, done = 0, habits: Habit[] = []) {
  const day = CHALLENGE[lang][n - 1];
  const da = lang === 'da';
  const left = CHALLENGE_LENGTH - n;
  const hi = name ? (da ? `Godmorgen ${esc(name)}` : `Good morning ${esc(name)}`) : (da ? 'Godmorgen' : 'Good morning');
  const subject = da ? `Dag ${n} af 30: ${day.title}` : `Day ${n} of 30: ${day.title}`;
  const countdown = left === 0 ? (da ? 'Finalen er i dag 🏁' : 'The finale is today 🏁') : da ? `${left} dage til finalen` : `${left} days to the finale`;
  const html = `<!doctype html><html><body style="margin:0;background:#f1f1f1;font-family:Helvetica,Arial,sans-serif;color:#1c2333">
<div style="max-width:520px;margin:0 auto;padding:24px 16px">
 <div style="background:#13264a;color:#fff;border-radius:18px;padding:24px;text-align:center">
  <div style="letter-spacing:.2em;font-size:12px;font-weight:700;opacity:.8">UNBREAKABLE 30</div>
  <div style="font-size:56px;font-weight:700;line-height:1.1;margin-top:8px">${n}</div>
  <div style="opacity:.8">${da ? 'af 30' : 'of 30'} · ${countdown}</div>
 </div>
 <div style="background:#fff;border-radius:18px;padding:24px;margin-top:14px">
  <p style="margin:0 0 12px">${hi},</p>
  <div style="background:#fff6e0;color:#6b4b00;border-radius:12px;padding:12px 14px;font-weight:600;line-height:1.4;margin-bottom:16px">☀️ ${da ? 'Dagens spørgsmål' : 'Today’s question'}: ${esc(day.morning)}</div>
  <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7280">${esc(day.week)}</div>
  <h1 style="margin:4px 0 10px;font-size:24px;color:#13264a">${esc(day.title)}</h1>
  <p style="font-size:17px;font-weight:600;line-height:1.4;margin:0 0 10px">${esc(day.task)}</p>
  <p style="color:#4b5563;line-height:1.5;margin:0 0 16px">${esc(day.why)}</p>
  <div style="background:#f3f4f6;border-radius:12px;padding:12px 14px;font-size:14px"><b>${da ? 'Og som hver dag:' : 'And as every day:'}</b><br>${DAILY_THREE[lang].map((x) => `• ${esc(x)}`).join('<br>')}</div>
  ${habitBlock(lang, habits, true)}
  <p style="text-align:center;margin:22px 0 4px"><a href="${APP}" style="background:#13264a;color:#fff;text-decoration:none;font-weight:700;letter-spacing:.08em;padding:14px 26px;border-radius:12px;display:inline-block">${da ? 'MARKÉR DAGEN SOM KLARET' : 'TICK OFF THE DAY'}</a></p>
  ${!member && OFFER_DAYS.includes(n) ? offer(lang, n, done) : ''}
 </div>
 <p style="font-size:12px;color:#6b7280;text-align:center;line-height:1.5">${da ? 'Du får denne mail, fordi du er med i Unbreakable 30.' : 'You get this email because you joined Unbreakable 30.'}<br><a href="${unsub}" style="color:#6b7280">${da ? 'Stop de daglige mails' : 'Stop the daily emails'}</a></p>
</div></body></html>`;
  const text = `${hi},\n\n☀️ ${day.morning}\n\n${subject}\n\n${day.task}\n\n${day.why}${habitText(lang, habits)}\n\n${APP}\n\n${da ? 'Stop de daglige mails' : 'Stop the daily emails'}: ${unsub}`;
  return { subject, html, text };
}

function offer(lang: 'da' | 'en', n: number, done: number) {
  const da = lang === 'da';
  const head = n === 30 ? (da ? 'Det her er ikke slutningen' : 'This is not the end')
    : da ? `${done} dage klaret. Stop ikke på dag 30.` : `${done} days done. Don’t stop on day 30.`;
  const body = da
    ? 'Fortsæt i Basis: din daglige check-in, de daglige spørgsmål, dine mål og Team Simiglai, med mig i lommen. Deltagere i januar-holdet får åbningsprisen på 350 kr./md., og du kan stoppe, når du vil.'
    : 'Continue in Basic: your daily check-in, the daily questions, your goals and Team Simiglai, with me in your pocket. The January team gets the opening price of 350 kr./month, and you can stop any time.';
  return `<div style="border:2px solid #1f8a4c;border-radius:14px;padding:16px;margin-top:20px">
   <b style="color:#13264a;font-size:17px">${head}</b>
   <p style="margin:8px 0 12px;line-height:1.5">${body}</p>
   <a href="${APP}" style="color:#1f8a4c;font-weight:700">${da ? 'Fortsæt i Basis →' : 'Continue in Basic →'}</a></div>`;
}

/** The January team's daily thread in Team, posted as the coach and pinned (yesterday's is unpinned). Once per day. */
async function dailyThread() {
  const { data: cohort } = await admin.rpc('challenge_cohort_start');
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Copenhagen' });
  const n = Math.round((Date.parse(today) - Date.parse(String(cohort))) / 86_400_000) + 1;
  if (!(n >= 1 && n <= CHALLENGE_LENGTH)) return;
  const { data: coach } = await admin.from('profiles').select('id').eq('role', 'coach').order('created_at').limit(1).single();
  if (!coach) return;
  const day = CHALLENGE.da[n - 1];
  const { data: made, error } = await admin.from('activities').insert({
    user_id: coach.id, kind: 'post', auto: true, topic: 'unbreakable', sport: 'other', day: today, shared: true, pinned: true,
    title: `Dag ${n} · ${day.title}`.slice(0, 120),
    note: `${day.task}\n\n💬 ${day.question}\n\nDel det, du har lyst til, og hep på de andre 👇 Dit svar på aftenens spørgsmål skriver du under Unbreakable. Det ser holdet ikke.`.slice(0, 1000),
  }).select('id').single();
  if (error || !made) return; // already made today
  await admin.from('activities').update({ pinned: false }).eq('auto', true).eq('topic', 'unbreakable').neq('id', made.id);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } });
  if (req.method === 'GET') {
    const u = url.searchParams.get('u') ?? '', s = url.searchParams.get('s') ?? '';
    if (!/^[0-9a-f-]{36}$/.test(u) || s !== (await sign(u))) return page('Link not valid.');
    if (url.searchParams.get('k') === 'habits') {
      await admin.from('profiles').update({ habit_mails: false }).eq('id', u);
      return page('Du får ikke flere påmindelser om dine vaner. De ligger stadig i appen.<br><br>You won’t get more habit reminders. Your habits are still in the app.');
    }
    await admin.from('profiles').update({ challenge_mails: false }).eq('id', u);
    return page('Du får ikke flere daglige mails fra Unbreakable 30. Du kan stadig klare dagene i appen.<br><br>You won’t get more daily Unbreakable 30 emails. You can still tick off the days in the app.');
  }
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return new Response(JSON.stringify({ error: 'RESEND_API_KEY missing' }), { status: 500 });

  // ?greetings: tell clients they have a new personal video from the coach (once per greeting, so anyone may call it)
  if (url.searchParams.has('greetings')) {
    const { data: rows } = await admin.from('coach_greetings').select('id, client_id').is('mailed_at', null).gt('created_at', new Date(Date.now() - 86_400_000).toISOString());
    let sent = 0;
    for (const g of rows ?? []) {
      const { data: claimed } = await admin.from('coach_greetings').update({ mailed_at: new Date().toISOString() }).eq('id', g.id).is('mailed_at', null).select('id');
      if (!claimed?.length) continue;
      const [{ data: prof }, { data: u }] = await Promise.all([
        admin.from('profiles').select('name, language').eq('id', g.client_id).single(),
        admin.auth.admin.getUserById(g.client_id),
      ]);
      const email = u?.user?.email;
      if (!email) continue;
      const da = prof?.language !== 'en';
      const first = esc((prof?.name ?? '').split(' ')[0]);
      const subject = da ? '🎥 En personlig hilsen fra Patrick' : '🎥 A personal message from Patrick';
      const html = `<!doctype html><html><body style="margin:0;background:#f1f1f1;font-family:Helvetica,Arial,sans-serif;color:#1c2333"><div style="max-width:520px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:18px;padding:28px;text-align:center">
        <div style="font-size:44px">🎥</div>
        <h1 style="margin:8px 0;color:#13264a;font-size:22px">${da ? `Hej ${first}, jeg har optaget en video til dig` : `Hi ${first}, I recorded a video for you`}</h1>
        <p style="color:#4b5563;line-height:1.5">${da ? 'Den er kun til dig. Du finder den øverst i appen.' : 'It is just for you. You will find it at the top of the app.'}</p>
        <p style="margin:22px 0 4px"><a href="${APP}" style="background:#13264a;color:#fff;text-decoration:none;font-weight:700;letter-spacing:.08em;padding:14px 26px;border-radius:12px;display:inline-block">${da ? 'SE VIDEOEN' : 'WATCH THE VIDEO'}</a></p>
        <p style="color:#4b5563">/Patrick</p></div></div></body></html>`;
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: FROM, to: email, subject, html, text: `${subject}\n\n${APP}` }),
      });
      if (r.ok) sent++; else { console.error('resend', r.status, await r.text()); await admin.from('coach_greetings').update({ mailed_at: null }).eq('id', g.id); }
    }
    return new Response(JSON.stringify({ sent }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
  }
  // ?test=<email>&day=<n>: preview one day's mail to one address. Only with the service role key, never from the public.
  const secretKeys = (() => { try { return Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')) as string[]; } catch { return []; } })();
  const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const isAdmin = !!bearer && [Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), ...secretKeys].includes(bearer);
  const only = isAdmin ? url.searchParams.get('test') : null;

  if (!only) await dailyThread();

  const { data: due, error } = only ? { data: [{ id: '00000000-0000-0000-0000-000000000000', name: 'Patrick', language: 'da', day: Number(url.searchParams.get('day') ?? 1), email: only }], error: null }
    : await admin.rpc('challenge_mail_due');
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

  const habits = only ? new Map([['00000000-0000-0000-0000-000000000000', [{ text: '30 minutters bevægelse', done: true }, { text: 'I seng kl. 22', done: false }]]]) : await habitsOf((due ?? []).map((p: { id: string }) => p.id));

  let sent = 0, failed = 0;
  for (const p of due as { id: string; name: string; language: string; day: number; email: string; member?: boolean; days_done?: number }[]) {
    if (!only) {
      // claim first, so two runs can never send the same mail twice
      const { error: dup } = await admin.from('challenge_mail_log').insert({ user_id: p.id, day: p.day });
      if (dup) continue;
    }
    const lang = p.language === 'da' ? 'da' : 'en';
    const m = mail(lang, (p.name ?? '').split(' ')[0], p.day, `${FN}?u=${p.id}&s=${await sign(p.id)}`, p.member ?? false, p.days_done ?? p.day, habits.get(p.id) ?? []);
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: p.email, subject: m.subject, html: m.html, text: m.text, headers: { 'List-Unsubscribe': `<${FN}?u=${p.id}&s=${await sign(p.id)}>` } }),
    });
    if (r.ok) sent++;
    else { failed++; console.error('resend', r.status, await r.text()); if (!only) await admin.from('challenge_mail_log').delete().eq('user_id', p.id).eq('day', p.day); }
  }
  // members outside the challenge: a short reminder of their own habits
  if (!only) {
    const { data: remind, error: e2 } = await admin.rpc('habit_mail_due');
    if (e2) console.error('habit_mail_due', e2.message);
    const list = (remind ?? []) as { id: string; name: string; language: string; email: string; day: string }[];
    const own = await habitsOf(list.map((p) => p.id));
    for (const p of list) {
      if (!own.get(p.id)?.length) continue;
      const { error: dup } = await admin.from('habit_mail_log').insert({ user_id: p.id, day: p.day });
      if (dup) continue;
      const unsub = `${FN}?u=${p.id}&s=${await sign(p.id)}&k=habits`;
      const m = habitMail(p.language === 'da' ? 'da' : 'en', (p.name ?? '').split(' ')[0], own.get(p.id)!, unsub);
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: FROM, to: p.email, subject: m.subject, html: m.html, text: m.text, headers: { 'List-Unsubscribe': `<${unsub}>` } }),
      });
      if (r.ok) sent++;
      else { failed++; console.error('resend', r.status, await r.text()); await admin.from('habit_mail_log').delete().eq('user_id', p.id).eq('day', p.day); }
    }
  }
  return new Response(JSON.stringify({ due: due!.length, sent, failed }), { headers: { 'Content-Type': 'application/json' } });
});
