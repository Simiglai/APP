export type Tier = 'accountable' | 'perform' | 'elite' | 'private';

export type Feature =
  | 'checkin' | 'coach' | 'weekly' | 'goals' | 'library' | 'universe' | 'events' | 'training' | 'trainingpeaks' | 'worksheets'
  | 'health' | 'healthpro' | 'healthelite'
  | 'eventsincluded' | 'samedaycall' | 'race' | 'privatedays' | 'unlimited' | 'network' | 'innercircle' | 'usrace';

import { formatPrice, type Currency } from '../config';
import { byLang, t } from '../i18n';

export type Plan = {
  id: Tier;
  name: string;
  /** Price per billing period. USD null = only sold in DKK. */
  price: { DKK: number; USD: number | null };
  /** 'month' = monthly subscription; '12months' = paid upfront for 12 months, no automatic renewal. */
  billing: 'month' | '12months';
  /** For 12-month plans: what it works out to per month (shown as ≈). */
  monthlyEquivalent?: number;
  /** Opening price: the regular price that applies later (people who join now keep theirs). */
  launch?: { DKK: number; USD: number };
  /** What the plan adds on top of Basic, per month. */
  addOn?: { DKK: number; USD: number };
  tagline: string;
  features: Feature[];
  bullets: string[];
};

export const PLANS: Plan[] = [
  {
    id: 'accountable',
    get name() { return byLang({ en: 'Basic', da: 'Basis' }); },
    price: { USD: 50, DKK: 350 },
    billing: 'month',
    launch: { DKK: 400, USD: 60 },
    tagline: 'Have Patrick in your pocket: your daily structure, flexible and easy.',
    features: ['checkin', 'coach', 'weekly', 'goals', 'events', 'health'],
    bullets: [
      'Daily check-in & planner',
      'Challenging questions every day',
      'Action plan for your personal goal',
      'Q&A chat with Patrick',
      'Food & body: snap a meal, AI estimates the macros',
      'Team Simiglai community',
    ],
  },
  {
    id: 'perform',
    get name() { return byLang({ en: 'Athlete', da: 'Atlet' }); },
    price: { USD: 280, DKK: 1950 },
    billing: 'month',
    addOn: { DKK: 1600, USD: 230 },
    tagline: 'Basic + your personal running and training program.',
    features: ['checkin', 'coach', 'weekly', 'goals', 'library', 'universe', 'events', 'training', 'trainingpeaks', 'health', 'healthpro'],
    bullets: [
      'Everything in Basic',
      'Patrick’s universe: training, recovery, recipes and recommendations',
      'Personal running & training program, programmed for you in TrainingPeaks',
      'Built for athletes: adjusted as you progress',
      'Health agent + Strava: macro targets that follow your training',
    ],
  },
  {
    id: 'elite',
    get name() { return byLang({ en: 'Personal', da: 'Personlig' }); },
    price: { USD: 500, DKK: 3500 },
    billing: 'month',
    tagline: 'Athlete + a personal plan for your goal and direct access to Patrick.',
    features: ['checkin', 'coach', 'weekly', 'goals', 'library', 'universe', 'events', 'training', 'trainingpeaks', 'worksheets', 'health', 'healthpro', 'healthelite'],
    bullets: [
      'Everything in Athlete',
      'Personal program and plan for your goal: professional, personal or sport',
      'Direct access to Patrick on WhatsApp for sparring',
      'Mental exercises & mindset work',
      'Lab results & supplement plan',
    ],
  },
  {
    id: 'private',
    name: 'Private',
    price: { USD: null, DKK: 50000 },
    billing: '12months',
    monthlyEquivalent: 4200,
    tagline: '12 months one-to-one with Patrick. Everything included.',
    features: ['checkin', 'coach', 'weekly', 'goals', 'library', 'universe', 'events', 'training', 'trainingpeaks', 'worksheets', 'eventsincluded', 'samedaycall', 'race', 'health', 'healthpro', 'healthelite', 'privatedays', 'unlimited', 'network', 'innercircle', 'usrace'],
    bullets: [
      'Everything in Basic, Athlete and Personal',
      'Personal training program in TrainingPeaks',
      'Personal plan for your goals in work, life and sport',
      'Call Patrick whenever you need: unlimited access, also on WhatsApp',
      '1:1 sessions with Patrick when you need them',
      'Private days in Patrick’s gym and home',
      'Events included',
      'Invites to charity dinners and networks',
      'Patrick’s private inner circle group',
      'Join Patrick on a race in the US + training camp',
    ],
  },
];

/** 1:1 sessions (90 min) bought on top of a plan. One-off payments, DKK. Server prices live in create-checkout. */
export type AddonId = 'patrick_1' | 'patrick_2' | 'umahro_1' | 'umahro_3' | 'line_1';
export type Expert = { id: 'patrick' | 'umahro' | 'line'; name: string; role: string; offers: { id: AddonId; sessions: number; DKK: number }[] };
export const EXPERTS: Expert[] = [
  { id: 'patrick', name: 'Patrick Simiglai', role: 'Team Simiglai · mindset, goals, endurance', offers: [{ id: 'patrick_1', sessions: 1, DKK: 1900 }, { id: 'patrick_2', sessions: 2, DKK: 3000 }] },
  { id: 'umahro', name: 'Umahro', role: 'Team Simiglai', offers: [{ id: 'umahro_1', sessions: 1, DKK: 2900 }, { id: 'umahro_3', sessions: 3, DKK: 6900 }] },
  { id: 'line', name: 'Line', role: 'Team Simiglai', offers: [{ id: 'line_1', sessions: 1, DKK: 1000 }] },
];

/** Stripe price lookup key for a plan (same in test and live mode). */
export const stripeLookupKey = (id: Tier) => (id === 'private' ? 'ps_private_12m' : `ps_${id}_monthly`);

/** The currency a plan is actually sold in for a client who prefers `currency`. */
export const planCurrency = (p: Plan, currency: Currency): Currency => (currency === 'USD' && p.price.USD !== null ? 'USD' : 'DKK');

/** e.g. "349 kr./md." or "50.000 kr. / 12 mdr." */
export const priceLabel = (p: Plan, currency: Currency) => {
  const cur = planCurrency(p, currency);
  return `${formatPrice(p.price[cur] as number, cur)}/${p.billing === '12months' ? t('12 months') : t('mo')}`;
};

export const planById = (id: Tier) => PLANS.find((p) => p.id === id) ?? PLANS[0];
export const hasFeature = (tier: Tier | null, f: Feature) => (tier ? planById(tier).features.includes(f) : false);
/** Cheapest plan that unlocks a feature. */
export const planFor = (f: Feature) => PLANS.find((p) => p.features.includes(f)) ?? PLANS[PLANS.length - 1];

/** Rows of the side-by-side plan comparison. A value is ✓ (true), — (false) or a short text. */
export type Cell = boolean | string;
export const COMPARISON: { label: string; cells: Record<Tier, Cell> }[] = [
  { label: 'Daily check-in & planner', cells: { accountable: true, perform: true, elite: true, private: true } },
  { label: 'Challenging questions', cells: { accountable: true, perform: true, elite: true, private: true } },
  { label: 'Action plan for your goal', cells: { accountable: true, perform: true, elite: 'Personal', private: 'Personal' } },
  { label: 'Patrick’s universe', cells: { accountable: false, perform: true, elite: true, private: true } },
  { label: 'Q&A chat with Patrick', cells: { accountable: true, perform: true, elite: true, private: true } },
  { label: 'Food & body (meal photo → macros)', cells: { accountable: true, perform: true, elite: true, private: true } },
  { label: 'Team Simiglai community', cells: { accountable: true, perform: true, elite: true, private: true } },
  { label: 'Running & training program in TrainingPeaks', cells: { accountable: false, perform: true, elite: true, private: true } },
  { label: 'Health agent (AI questions)', cells: { accountable: false, perform: '3 /day', elite: '10 /day', private: '20 /day' } },
  { label: 'Strava + macros per training day', cells: { accountable: false, perform: true, elite: true, private: true } },
  { label: 'Personal program for your goal', cells: { accountable: false, perform: false, elite: true, private: true } },
  { label: 'Direct access to Patrick on WhatsApp', cells: { accountable: false, perform: false, elite: true, private: 'Always' } },
  { label: 'Mental exercises', cells: { accountable: false, perform: false, elite: true, private: true } },
  { label: 'Lab results & supplements', cells: { accountable: false, perform: false, elite: true, private: true } },
  { label: '1:1 sessions', cells: { accountable: 'Add-on', perform: 'Add-on', elite: 'Add-on', private: 'Incl.' } },
  { label: 'Events', cells: { accountable: 'Buy-in', perform: 'Buy-in', elite: 'Buy-in', private: 'Incl.' } },
  { label: 'Private days in gym & home', cells: { accountable: false, perform: false, elite: false, private: true } },
  { label: 'Charity dinners & network', cells: { accountable: false, perform: false, elite: false, private: true } },
  { label: 'Private inner circle group', cells: { accountable: false, perform: false, elite: false, private: true } },
  { label: 'Race in the US + training camp', cells: { accountable: false, perform: false, elite: false, private: true } },
  { label: 'Starts with a free call', cells: { accountable: false, perform: true, elite: true, private: true } },
];
