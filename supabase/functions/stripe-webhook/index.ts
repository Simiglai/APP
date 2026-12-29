// Stripe → Supabase: keeps profiles.plan / plan_status in sync with the client's subscription.
// Deployed without JWT verification (Stripe calls it). Authenticity: we never trust the request body —
// we re-fetch the event and the subscription from Stripe with our secret key, so forged calls do nothing.
import { createClient } from 'npm:@supabase/supabase-js@2';

const STATUS: Record<string, string> = {
  active: 'active',
  trialing: 'trialing',
  past_due: 'past_due',
  unpaid: 'canceled',
  canceled: 'canceled',
  incomplete_expired: 'canceled',
  incomplete: 'none',
  paused: 'canceled',
};
const TIERS = ['accountable', 'perform', 'elite', 'private'];
/** ps_accountable_monthly (first prices), ps_accountable_m350 (price in the key), ps_private_12m. */
const tierFromLookup = (key: string) => (key === 'ps_private_12m' ? 'private' : /^ps_(accountable|perform|elite)_(monthly|m\d+)$/.exec(key)?.[1]);
const SESSION_ADDONS: Record<string, { coach: string; sessions: number; label: string }> = {
  patrick_1: { coach: 'patrick', sessions: 1, label: '1 session med Patrick (90 min)' },
  patrick_2: { coach: 'patrick', sessions: 2, label: '2 sessioner med Patrick (90 min)' },
  umahro_1: { coach: 'umahro', sessions: 1, label: '1 session med Umahro (90 min)' },
  umahro_3: { coach: 'umahro', sessions: 3, label: '3 sessioner med Umahro (90 min)' },
  line_1: { coach: 'line', sessions: 1, label: '1 session med Line' },
};

async function stripeGet(path: string) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${Deno.env.get('STRIPE_SECRET_KEY')}` } });
  if (!res.ok) return null;
  return await res.json();
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const body = await req.json().catch(() => null);
  const eventId = body?.id;
  if (typeof eventId !== 'string' || !eventId.startsWith('evt_')) return new Response('bad request', { status: 400 });

  const event = await stripeGet(`events/${eventId}`);
  if (!event) return new Response('unknown event', { status: 400 });

  const obj = event.data?.object ?? {};

  // 1:1 sessions: a paid one-off checkout. Recorded once; the client's chat tells the coach to book a time.
  if (obj.object === 'checkout.session' && obj.mode === 'payment') {
    const addon = SESSION_ADDONS[obj.metadata?.addon ?? ''];
    const userId = obj.metadata?.user_id ?? obj.client_reference_id;
    if (!addon || !userId || obj.payment_status !== 'paid') return new Response('ignored');
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: inserted, error } = await admin.from('session_purchases').upsert({
      user_id: userId, addon: obj.metadata.addon, coach: addon.coach, sessions: addon.sessions,
      amount_dkk: Math.round((obj.amount_total ?? 0) / 100), stripe_session_id: obj.id,
    }, { onConflict: 'stripe_session_id', ignoreDuplicates: true }).select('id');
    if (error) return new Response(error.message, { status: 500 });
    if (inserted?.length) {
      await admin.from('messages').insert({ client_id: userId, sender_id: userId, body: `🗓️ Jeg har købt ${addon.label}. Hvornår passer det?` });
    }
    return new Response('ok');
  }
  const subscriptionId: string | undefined =
    obj.object === 'subscription' ? obj.id : obj.object === 'checkout.session' ? obj.subscription : obj.object === 'invoice' ? obj.subscription : undefined;
  if (!subscriptionId) return new Response('ignored');

  // Always use the subscription's current state — robust against out-of-order or repeated events.
  const sub = await stripeGet(`subscriptions/${subscriptionId}?expand[]=items.data.price`);
  if (!sub) return new Response('unknown subscription', { status: 400 });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let userId: string | undefined = sub.metadata?.user_id;
  if (!userId) {
    const { data } = await admin.from('profiles').select('id').eq('stripe_customer_id', sub.customer).maybeSingle();
    userId = data?.id;
  }
  if (!userId) {
    // bought via a payment link: match the Stripe customer's email to an app account
    const customer = await stripeGet(`customers/${sub.customer}`);
    if (customer?.email) {
      const { data } = await admin.rpc('user_id_by_email', { addr: customer.email });
      userId = (data as string | null) ?? undefined;
    }
  }
  if (!userId) return new Response('no matching user');

  const lookup: string = sub.items?.data?.[0]?.price?.lookup_key ?? '';
  const tier = tierFromLookup(lookup) ?? sub.metadata?.tier;

  // Private is a 12-month programme: it must not renew automatically.
  if (tier === 'private' && ['active', 'trialing'].includes(sub.status) && !sub.cancel_at_period_end) {
    await fetch(`https://api.stripe.com/v1/subscriptions/${sub.id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ cancel_at_period_end: 'true' }),
    });
  }
  const update: Record<string, string> = {
    plan_status: STATUS[sub.status] ?? 'none',
    stripe_customer_id: sub.customer,
    stripe_subscription_id: sub.id,
  };
  if (tier && TIERS.includes(tier)) update.plan = tier;

  // Only the newest subscription controls access: ignore events for an older, replaced subscription.
  const { data: current } = await admin.from('profiles').select('stripe_subscription_id, plan_status').eq('id', userId).single();
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== sub.id && ['active', 'trialing'].includes(current.plan_status) && update.plan_status !== 'active') {
    return new Response('older subscription ignored');
  }

  const { error } = await admin.from('profiles').update(update).eq('id', userId);
  if (error) return new Response(error.message, { status: 500 });
  return new Response('ok');
});
