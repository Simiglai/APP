-- 1:1 sessions (90 min) with Patrick, Umahro or Line, bought on top of a plan (one-off Stripe payments).
-- Rows are written by the stripe-webhook function only; the client sees their own, the coach sees all
-- and ticks off sessions as they are held.
create table public.session_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  addon text not null,
  coach text not null check (coach in ('patrick', 'umahro', 'line')),
  sessions int not null check (sessions > 0),
  sessions_used int not null default 0,
  amount_dkk int not null default 0,
  stripe_session_id text not null unique,
  created_at timestamptz not null default now(),
  check (sessions_used between 0 and sessions)
);
alter table public.session_purchases enable row level security;
create policy "own session purchases" on public.session_purchases for select using (user_id = auth.uid() or public.is_coach());
create policy "coach ticks off sessions" on public.session_purchases for update using (public.is_coach()) with check (public.is_coach());
revoke insert, delete on public.session_purchases from anon, authenticated;
revoke update on public.session_purchases from anon, authenticated;
grant update (sessions_used) on public.session_purchases to authenticated;
create index session_purchases_user on public.session_purchases (user_id, created_at desc);
