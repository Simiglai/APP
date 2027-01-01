# Patrick Simiglai — coaching app

A daily planner + accountability app for Patrick Simiglai's coaching clients — check in every morning, answer challenge questions, plan training, food and socials, act like the person they're becoming, and report to their coach.

## Features

| Tab | What it does |
|---|---|
| **Today** | Daily motivation quote + identity reminder + reflection prompt · mood / energy / sleep check-in · **2 daily challenge questions** (Mirror + Challenge) · **Be the person who inspires you** (what would my future self do today + 3 identity actions) · **purpose for the day** · **top 3 goals** · **5 things that make me happy** · **1 discipline challenge** (with suggestions) · **fuel plan** (breakfast, lunch, dinner, snacks + water) · today's **training** session · **socials** (who I'll connect with, social media limit + rule) · "Lock in my day" · evening review (wins, lesson, actual social media time vs limit, 1–10 rating) · Sunday weekly-review prompt · browse previous days |
| **Goals** (under Me) | Long-term goals by life area (Health, Career, Relationships, Mind, Finance, Purpose) with a *why*, target date and milestone progress |
| **Mind** | Mental worksheets (shareable with the coach) and events — Elite |
| **Train** | 7-day overview; Patrick’s universe (training and recovery videos, recipes, recommendations) and workout of the day for Athlete, Personal and Private, who also get their personal program in TrainingPeaks, with a 7-day completion overview |
| **Coach** | Accountability with the coach: today's status, post your check-in, quick nudges, share via WhatsApp/iMessage (Web Share / clipboard) |
| **Weekly review** | Week stats + score, biggest win, where I fell short, when I acted like who I'm becoming, what I'll do differently, next week's focus — sent to the coach |
| **Me** | **Who am I?** (identity) · **What can I become?** · purpose · core values · streak, check-ins, discipline wins, avg rating, 14-day mood/energy chart |

Onboarding walks a new client through name → identity → who they are becoming + purpose → core values → partner.

## Membership tiers

Defined in `src/lib/plans.ts` (prices/features) — each higher tier includes everything below it.

| Plan | Price | Unlocks |
|---|---|---|
| **Accountable** | $50 / 349 kr. per month | Daily check-in & planner, challenge questions, identity work, coach chat, weekly review, goals |
| **Perform** | $300 / 1.999 kr. per month | + personal training programs, TrainingPeaks connection |
| **Elite** | $500 / 3.499 kr. per month | + mental worksheets, events |
| **Private Personal Advisory** | Free 30-min call | Opens the Calendly link in `BOOKING_URL` (`src/config.ts`) |

**Perform and Elite start with a call**: the client taps “Book a call to apply” (opens Calendly prefilled with their name + email, and tells the coach in chat); the coach approves the plan in the client's page of the dashboard; only then can the client pay. Enforced in the database (`approved_tiers`, `coach_set_approval`) and in `create-checkout`. Clients already subscribed switch plans in the app (prorated); the Stripe portal only handles card, receipts and cancelling.

Locked features show an upgrade card. Plan switching is instant in preview mode until Stripe payments are connected.

- Mental worksheets: `src/content/worksheets.ts` (fear setting, limiting beliefs, future-self letter, wheel of life, pressure plan, values & non-negotiables) — add new ones there.
- Events: `src/content/events.ts`.
- TrainingPeaks: the API requires an approved partner application (api.trainingpeaks.com/request-access). Until approved, the Train tab links to TrainingPeaks and clients tick sessions off in the app.

Prices exist in USD and DKK; Danish-language phones default to DKK and clients can switch on the membership page.

## Database (Supabase)

`supabase/migrations/` holds the schema: profiles (role, plan, billing), daily check-ins, goals, weekly reviews, training programs, worksheets, coach chat, events + RSVPs and a `coach_client_overview` view for the coach dashboard. Row-level security: clients only see their own data, the coach sees everyone, clients can't change their own plan/role, and Perform/Elite features are enforced in the database.

Test locally on plain Postgres:

```bash
cd supabase/tests
psql -d <empty db> -v ON_ERROR_STOP=1 -f local_stub.sql -f ../migrations/20261116000000_init.sql -f rls_test.sql
```

## Accounts, coach & payments

- **Login**: email + password (Supabase Auth). Each user's data is cached on the device and synced to Supabase (`src/lib/store.tsx`, `src/lib/sync.ts`); unsent changes survive restarts and are retried.
- **Coach**: an account with `role = 'coach'` gets the coach dashboard instead of the client app — clients with attention flags (no check-in for 2+ days, low mood/energy, failed payment, unread messages), 14-day check-in grid, weekly reviews, shared worksheets, live chat, plan override and an events manager. Make an account coach in the Supabase SQL editor:
  `update profiles set role = 'coach' where id = (select id from auth.users where email = 'you@example.com');`
- **Payments** (Supabase Edge Functions in `supabase/functions/`):
  - `create-checkout` — Stripe Checkout for the chosen plan in DKK or USD
  - `customer-portal` — switch plan, update card, cancel, receipts
  - `stripe-webhook` — keeps `profiles.plan` / `plan_status` in sync; events are verified by re-fetching them from Stripe
  - Needs the Supabase secret `STRIPE_SECRET_KEY`. Clients without an active plan see the plan picker.

## Hosting

Live at **https://app.patricksimiglai.com** (also https://ps-daily.netlify.app; Netlify site `ps-daily`, free plan; the "Powered by Netlify" badge is turned off because it covered the tab bar). Publish a new version with `scripts/deploy.sh`. `public/_headers` and `public/_redirects` configure caching, security headers and the manifest type. Supabase Auth site URL and the `SITE_URL` function secret point at app.patricksimiglai.com (DNS: CNAME `app` → `ps-daily.netlify.app` at Simply; HTTPS certificate by Netlify).

### Before launch
1. ✓ Stripe is LIVE: `STRIPE_SECRET_KEY` in Supabase is the live key; live plans, webhook and billing portal created on 2026-11-19 (see `scripts/stripe_live_setup_function.ts`). The customer portal uses the configuration tagged `metadata.app = ps-daily`.
2. Do one real purchase with your own card, then refund it in the Stripe dashboard.
   ✓ **LIVE on Simiglai LLC's US Stripe account** (2026-11-22): 4 plans, webhook and portal verified; a live checkout session and the portal open. `STRIPE_SECRET_KEY` in Supabase is a restricted live key — replace it with a fresh one (it was shared in chat). EU VAT via non-Union OSS; GDPR art. 27 EU representative.
3. ✓ Emails: Resend domain verified; Supabase sends branded DA/EN emails from noreply@patricksimiglai.com; email confirmation is ON (sign-up shows “check your email”).
4. ✓ Custom domain app.patricksimiglai.com live with HTTPS.
5. Create Patrick's own account and set `role = 'coach'`.

## Sign-up

- The waitlist is closed: `/venteliste` goes straight to sign-up, and nobody can be added to the `waitlist` table any more.
- Share images: `marketing/instagram-post.png` (1080×1080), `marketing/instagram-story.png` (1080×1920), link preview `public/og.jpg` (1200×630); re-render with `node marketing/render.cjs <out-dir>`.

## How the app loads

- Today and Unbreakable ship with the app; every other screen is fetched when the phone is idle (`LATER` in `src/App.tsx`). Libraries are in their own files, so an update only re-downloads our own code.
- Photos and brand files are cached for 30 days and videos for 1 day (`public/_headers`): **give a changed photo or video a new file name.**
- Text being written (day 0, evening answer) is kept on the phone until it is saved (`src/lib/draft.ts`).

## Health & nutrition agent

Coach dashboard → **My health** (Patrick's own account for now). Code: `src/screens/Health.tsx`, `src/lib/appleHealth.ts`, `supabase/functions/health-agent/`, migration `20261124000000_health_agent.sql`.

- **Log**: meals by photo or description. Claude estimates kcal / protein / carbs / fat / fiber, and you check the numbers before saving. Body metrics per day (weight, waist, body fat, sleep, resting HR, HRV, steps, active kcal, energy, notes). Today's totals are shown against your targets.
- **Supplements** (Tilskud): the daily plan grouped by time slot (morning with fat, pre-run, lunch, iron alone, evening), with timing rules, a tick-off checklist per day and a 7-day overview. Edit list: add, rename, move, pause or remove. Tables `health_supplements` and `health_supplement_log`; the agent reads them with `get_supplements`.
- **Training plan & phases**: one row per day in `health_training_plan` (day type rest / easy / hard / hardplus / long + sessions) and nutrition phases in `health_phases` (build / cut / maintain, date range, intended weekly weight change, kcal + macro targets per day type). The Log tab shows the day's session and that day's targets. Setup lists the next 3 weeks, and you can change a day's type there. The agent reads it with `get_training_plan`.
- **Tests** (Prøver): lab results with reference ranges and personal targets (`health_labs`), markers outside target highlighted, and retest reminders (`health_reminders`). The agent reads them with `get_labs`.
- **Saved meals**: "Save as favourite" on a meal you have entered, then one tap logs it again (`health_saved_meals`).
- **Trends**: 30/90-day charts for weight, calories, protein, sleep, resting HR, HRV, steps and waist.
- **Ask the agent**: questions in plain language, plus a **Weekly analysis**. The agent (Claude Opus 5.5 via the Anthropic API, tool use) reads your metrics, meals, daily check-ins, goals, targets and computed trends, then answers with your own numbers. Answers are saved in `health_reports` and the last 4 are used as memory.
- **Setup**: nutrition targets, goal weight, "about you" context, and **Apple Health import** (export.xml, last 12 months: steps, active energy, sleep, resting HR, HRV, weight, body fat). The file is parsed in the browser and merged by `health_import()`, so manual values are never wiped.
- **Privacy**: every `health_*` table and the private `meal-photos` bucket can only be read by its owner. The coach can't see clients' health data. The function reads data with the caller's own session, so RLS applies to the agent too.
- **Setup steps**: apply the migration, deploy the `health-agent` function, and set the Supabase secret `ANTHROPIC_API_KEY`.
- **Opening it to clients later (Perform/Elite/Private)**: set the secret `HEALTH_AGENT_FOR_CLIENTS=true`, add a client tab that renders `<Health userId=… />`, and add Anthropic as a sub-processor in the privacy policy (bump `LEGAL_VERSION`). Also delete a client's meal photos when their account is deleted.
- Tests: `supabase/tests/health_test.sql` (run after the migrations, like `rls_test.sql`).
- Next: Garmin / Oura / Whoop sync. Until then their apps can write into Apple Health.

### Strava

Setup → **Strava** connects the account (OAuth). Activities sync on open (every 20 min at most) and with **Sync now**.
Synced activities set each day's **actual day type** (`src/lib/activities.ts`, mirrored in the health agent), so the macro
targets follow the training actually done; before anything is synced, the plan sets the day type. The agent reads them
with `get_activities`. Garmin reaches the app through Strava (Garmin Connect → Connected apps → Strava).

Code: `supabase/functions/strava/` (deploy with `verify_jwt = false`: Strava's OAuth redirect carries no JWT; the POST actions check it),
migration `20261208010000_strava.sql` (`health_activities`; `strava_connections` holds tokens and has no RLS policies, so only the function can read it).

One-time setup:
1. strava.com/settings/api → create an app. **Authorization Callback Domain**: `olpjikegieacdcqzenvn.supabase.co`.
2. Supabase → Edge Functions → Secrets: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` (optional `APP_URL`, default `https://app.patricksimiglai.com`).
3. Strava's API terms require the "Connect with Strava" button and "Powered by Strava" attribution before opening this to clients, and limit new apps to one athlete until Strava reviews them.

## Workout library

Coach dashboard → **Workouts**: add workouts (title, category strength/mobility/recovery, minutes, level, description, video link from YouTube — upload as *Unlisted* — Vimeo or an MP4 URL), hide/publish, and pick the workout of the day for the next 7 days. Days without a pick rotate through the library (Mon strength, Tue mobility, Wed strength, Thu recovery, Fri strength, Sat mobility, Sun recovery). Clients see it in the daily check-in and in the Train tab; “Done ✓” logs it as the day's training. Tables `workouts` and `workout_schedule` (RLS: any active plan can watch published workouts; only the coach edits). Test: `scripts/library_test.cjs`.

## Languages

Danish and English. Danish phones get Danish automatically; clients can switch under **Me → Language**. All UI text goes through `t()` (`src/i18n.tsx`) with the Danish dictionary in `src/i18n.da.ts` (keys are the English texts; missing keys fall back to English). Content has Danish versions too: quotes, daily questions, discipline ideas, social rules (`src/lib/motivation.ts`), worksheets (`src/content/worksheets.ts`), training templates and the default week. Language and currency (DKK for Danish) are stored on the profile at sign-up; Stripe Checkout and the billing portal open in Danish for Danish clients.

## Legal & privacy

- **Privacy policy** at `/privatliv` and **terms of sale** at `/handelsbetingelser` (Danish/English, `src/screens/Legal.tsx`) — DRAFTS for Patrick to review. Seller and data controller: **Simiglai LLC** (Wyoming, Filing ID 2026-002005371) — `COMPANY` in `src/config.ts`. Payments must go to Simiglai LLC's US Stripe account.; bump `LEGAL_VERSION` on material changes.
- Sign-up requires accepting terms + privacy and explicit consent to health data (GDPR art. 9); stored as `profiles.consent_version` / `consented_at`.
- New subscriptions require accepting that access starts immediately so the 14-day withdrawal right lapses; recorded in the Stripe subscription metadata.
- **Delete my account** (Me): `delete-account` function cancels the Stripe subscription and deletes the user and all their data (invoices stay in Stripe for bookkeeping). Test: `scripts/delete_account_test.py`.

## Brand

Follows the Patrick Simiglai design manual (2022): Montserrat (bold headings, light body, medium UI), navy `#12264a`, dark grey `#313132`, light grey `#ececec`, black and white. The logo files in `public/brand/` are extracted directly from the manual — never redraw them. Light mode = navy on light grey; dark mode = white on navy.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build in dist/
```

Mobile-first and installable as a PWA ("Add to Home Screen").

## Architecture

- Vite + React 19 + TypeScript, no UI framework.
- `src/lib/store.tsx` — single local-first store persisted to `localStorage`. Its shape (`profile`, `days`, `goals`, `training`, `messages`) maps 1:1 to backend tables, so adding a synced backend is contained to this file.
- `src/screens/*` — one file per tab.

## Roadmap

1. **Accounts + sync** (e.g. Supabase: auth, Postgres, realtime) — real two-way partner chat, data on every device.
2. **Coach dashboard** — see all clients' check-ins, streaks and red flags (missed 2 days, low mood) at a glance; send group motivation.
3. **Coach-editable content** — Patrick writes/schedules the challenge questions, quotes and training plans per client or group.
4. **Reminders** — push notifications for morning check-in, evening review and partner nudges.
5. **AI coach** — personalised daily motivation from the client's identity and goals; meal-plan and workout suggestions.
6. **Habit tracker** — custom daily habits (meditation, reading, steps) with streaks.
7. **Meal photo log + macros**, wearable / Apple Health sync for sleep & steps.
8. **Challenges & community** — 30/75-day challenges, leaderboards, partner matching.
9. **Payments** — subscriptions for clients (Stripe).
