// Creates a Stripe Checkout session for a plan, or for 1:1 sessions bought on top.
// POST { tier, currency, returnUrl } or { addon, returnUrl } → { url }
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function stripe(path: string, params?: Record<string, string>, method = params ? 'POST' : 'GET') {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('Payments are not configured yet (STRIPE_SECRET_KEY missing).');
  const url = new URL(`https://api.stripe.com/v1/${path}`);
  const init: RequestInit = { method, headers: { Authorization: `Bearer ${key}` } };
  if (params && method === 'POST') {
    init.body = new URLSearchParams(params);
    (init.headers as Record<string, string>)['Content-Type'] = 'application/x-www-form-urlencoded';
  } else if (params) for (const [k, v] of Object.entries(params)) url.searchParams.append(k, v);
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? `Stripe error ${res.status}`);
  return data;
}

const TIERS = ['accountable', 'perform', 'elite', 'private'];
/**
 * Current monthly prices (whole kroner / dollars). The lookup key carries the price, so a new price
 * becomes a new Stripe price: people who joined earlier keep the price they signed up at.
 * Basis is at its opening price (350 → later 400).
 */
const MONTHLY: Record<string, { name: string; dkk: number; usd: number }> = {
  accountable: { name: 'Basis', dkk: 350, usd: 50 },
  perform: { name: 'Atlet', dkk: 1950, usd: 280 },
  elite: { name: 'Personlig', dkk: 3500, usd: 500 },
};
const lookupKey = (tier: string) => (tier === 'private' ? 'ps_private_12m' : `ps_${tier}_m${MONTHLY[tier].dkk}`);

/** 1:1 sessions of 90 minutes, paid once (DKK). Must match EXPERTS in src/lib/plans.ts. */
const ADDONS: Record<string, { coach: string; sessions: number; dkk: number; name: string }> = {
  patrick_1: { coach: 'patrick', sessions: 1, dkk: 1900, name: '1:1 med Patrick Simiglai (90 min)' },
  patrick_2: { coach: 'patrick', sessions: 2, dkk: 3000, name: '2 × 1:1 med Patrick Simiglai (90 min)' },
  umahro_1: { coach: 'umahro', sessions: 1, dkk: 2900, name: '1:1 med Umahro (90 min)' },
  umahro_3: { coach: 'umahro', sessions: 3, dkk: 6900, name: '3 × 1:1 med Umahro (90 min)' },
  line_1: { coach: 'line', sessions: 1, dkk: 1000, name: '1:1 med Line' },
};

/** The price for a lookup key; created on first use (a product + a DKK price with a USD option). */
async function monthlyPrice(tier: string) {
  const key = lookupKey(tier);
  const found = (await stripe('prices', { 'lookup_keys[]': key, active: 'true' }, 'GET')).data?.[0];
  if (found || tier === 'private') return found;
  const m = MONTHLY[tier];
  const product = await stripe('products', { name: `Patrick Simiglai · ${m.name}`, 'metadata[tier]': tier });
  return await stripe('prices', {
    product: product.id,
    currency: 'dkk',
    unit_amount: String(m.dkk * 100),
    'recurring[interval]': 'month',
    'currency_options[usd][unit_amount]': String(m.usd * 100),
    lookup_key: key,
    tax_behavior: 'inclusive',
    'metadata[tier]': tier,
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'Please log in again.' }, 401);

    const { tier, addon, currency, returnUrl, locale, waiver } = await req.json();
    if (!addon && !TIERS.includes(tier)) return json({ error: 'Unknown plan.' }, 400);
    const cur = currency === 'usd' && tier !== 'private' ? 'usd' : 'dkk';
    const back = typeof returnUrl === 'string' && /^https?:\/\//.test(returnUrl) ? returnUrl : Deno.env.get('SITE_URL') ?? 'http://localhost:5173';

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: profile } = await admin
      .from('profiles')
      .select('name, plan, plan_status, stripe_customer_id, stripe_subscription_id, approved_tiers')
      .eq('id', user.id)
      .single();

    // 1:1 sessions: a one-off payment on top of an active plan.
    if (addon) {
      const a = ADDONS[addon];
      if (!a) return json({ error: 'Unknown session.' }, 400);
      if (!['active', 'trialing', 'past_due'].includes(profile?.plan_status ?? '')) return json({ error: 'Choose a plan first. Then you can add sessions.' }, 403);
      let cust = profile?.stripe_customer_id as string | null;
      if (!cust) {
        const c = await stripe('customers', { email: user.email ?? '', name: profile?.name ?? '', 'metadata[user_id]': user.id });
        cust = c.id as string;
        await admin.from('profiles').update({ stripe_customer_id: cust }).eq('id', user.id);
      }
      const session = await stripe('checkout/sessions', {
        mode: 'payment',
        customer: cust,
        client_reference_id: user.id,
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': 'dkk',
        'line_items[0][price_data][unit_amount]': String(a.dkk * 100),
        'line_items[0][price_data][tax_behavior]': 'inclusive',
        'line_items[0][price_data][product_data][name]': a.name,
        'metadata[kind]': 'session',
        'metadata[addon]': addon,
        'metadata[user_id]': user.id,
        'payment_intent_data[metadata][addon]': addon,
        locale: locale === 'da' ? 'da' : 'auto',
        success_url: `${back}?checkout=session`,
        cancel_url: `${back}?checkout=cancel`,
      });
      return json({ url: session.url });
    }

    // Perform and Elite are by application: only after a call and the coach's approval.
    if (tier !== 'accountable' && !(profile?.approved_tiers ?? []).includes(tier)) {
      return json({ error: 'Book a call first — you can join this plan once your coach has approved you.' }, 403);
    }

    const price = await monthlyPrice(tier);
    if (!price) return json({ error: 'This plan is not available right now.' }, 500);

    // Already subscribed → switch the existing subscription (prorated) instead of starting a second one.
    if (profile?.plan_status === 'active' || profile?.plan_status === 'trialing') {
      if (profile.plan === tier) return json({ error: 'You are already on this plan.' }, 409);
      if (!profile.stripe_subscription_id) return json({ error: 'Your plan is managed by your coach — send them a message to change it.' }, 409);
      const sub = await stripe(`subscriptions/${profile.stripe_subscription_id}`, undefined, 'GET');
      await stripe(`subscriptions/${sub.id}`, {
        'items[0][id]': sub.items.data[0].id,
        'items[0][price]': price.id,
        proration_behavior: 'create_prorations',
        'metadata[tier]': tier,
      });
      return json({ url: `${back}?checkout=changed` }); // the webhook updates the plan
    }

    // New subscriptions: the client must accept the terms incl. immediate start (withdrawal right lapses).
    if (waiver !== true) return json({ error: 'Please accept the terms of sale first.' }, 400);

    // one Stripe customer per user
    let customer = profile?.stripe_customer_id as string | null;
    if (!customer) {
      const c = await stripe('customers', { email: user.email ?? '', name: profile?.name ?? '', 'metadata[user_id]': user.id });
      customer = c.id as string;
      await admin.from('profiles').update({ stripe_customer_id: customer }).eq('id', user.id);
    }

    // Launch offer: people who joined the waitlist get 7 days free on their first subscription.
    const { data: onList } = await admin.rpc('on_waitlist', { addr: user.email ?? '' });
    const trial = onList === true && !profile?.stripe_subscription_id && tier !== 'private'; // free week is for the monthly plans

    const session = await stripe('checkout/sessions', {
      mode: 'subscription',
      customer,
      client_reference_id: user.id,
      'line_items[0][price]': price.id,
      'line_items[0][quantity]': '1',
      currency: cur,
      allow_promotion_codes: 'true',
      locale: locale === 'da' ? 'da' : 'auto',
      'subscription_data[metadata][user_id]': user.id,
      'subscription_data[metadata][tier]': tier,
      ...(trial ? { 'subscription_data[trial_period_days]': '7', 'subscription_data[metadata][offer]': 'waitlist-7-days-free' } : {}),
      'subscription_data[metadata][terms_accepted_at]': new Date().toISOString(),
      'subscription_data[metadata][withdrawal_waiver]': 'access starts immediately; 14-day withdrawal right lapses (FAL §18 stk. 2 nr. 13)',
      'custom_text[submit][message]':
        locale === 'da'
          ? 'Adgangen starter med det samme. Du har accepteret, at fortrydelsesretten dermed bortfalder. Opsig når som helst i appen.'
          : 'Access starts immediately. You have agreed that the right of withdrawal therefore lapses. Cancel any time in the app.',
      success_url: `${back}?checkout=success`,
      cancel_url: `${back}?checkout=cancel`,
    });
    return json({ url: session.url });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, 500);
  }
});
