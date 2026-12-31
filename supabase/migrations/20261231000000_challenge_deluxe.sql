-- Unbreakable 30, the full version: Day 0 (where you start), seat number on the team,
-- and the Basis library for participants while the challenge runs.

-- Day 0: how you see yourself at the start (and later at the finish, for the before/after on day 30)
create table if not exists public.challenge_intake (
  user_id uuid primary key references auth.users on delete cascade,
  sleep int check (sleep between 1 and 10),
  body int check (body between 1 and 10),
  mind int check (mind between 1 and 10),
  courage int check (courage between 1 and 10),
  goal text not null default '' check (length(goal) <= 1000),
  why text not null default '' check (length(why) <= 1000),
  blockers text not null default '' check (length(blockers) <= 1000),
  future_self text not null default '' check (length(future_self) <= 1000),
  word text not null default '' check (length(word) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.challenge_intake enable row level security;
create policy "read own or coach" on public.challenge_intake for select using (user_id = auth.uid() or public.is_coach());
create policy "insert own" on public.challenge_intake for insert with check (user_id = auth.uid());
create policy "update own" on public.challenge_intake for update using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.challenge_intake to authenticated;

-- your number on the team: the order people joined the same round
create or replace function public.challenge_seat() returns table (seat int, total int)
language sql stable security definer set search_path = public as $$
  with me as (select challenge_start, created_at from public.profiles where id = auth.uid() and challenge_start is not null),
  team as (select p.id, p.created_at from public.profiles p, me where p.challenge_start = me.challenge_start)
  select (select count(*)::int from team, me where team.created_at <= me.created_at),
         (select count(*)::int from team)
  from me
$$;
grant execute on function public.challenge_seat() to authenticated;

-- participants get the Basis training library while the challenge runs (same window as the Team feed)
create or replace function public.has_feature(feature text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (
        p.role = 'coach'
        or (p.plan_status in ('active', 'trialing') and case feature
              when 'training'   then p.plan in ('perform', 'elite', 'private')
              when 'worksheets' then p.plan in ('elite', 'private')
              else true
            end)
        or (feature = 'library' and p.challenge_start is not null
            and (now() at time zone 'Europe/Copenhagen')::date between p.challenge_start - 14 and p.challenge_start + 32)
      )
  );
$$;
