-- Unbreakable 30, the personal track: each participant picks what they want to work on and gets one
-- challenge a week in that area. The coach can write a personal challenge that replaces the standard one.
create table if not exists public.challenge_focus (
  user_id uuid primary key references auth.users on delete cascade,
  focus text not null check (focus in ('voice', 'courage', 'calm', 'body', 'habits', 'relations')),
  updated_at timestamptz not null default now()
);
alter table public.challenge_focus enable row level security;
create policy "read own or coach" on public.challenge_focus for select using (user_id = auth.uid() or public.is_coach());
create policy "insert own" on public.challenge_focus for insert with check (user_id = auth.uid());
create policy "update own" on public.challenge_focus for update using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.challenge_focus to authenticated;

create table if not exists public.challenge_custom (
  user_id uuid not null references auth.users on delete cascade,
  week int not null check (week between 1 and 4),
  text text not null check (length(text) between 1 and 1000),
  created_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.challenge_custom enable row level security;
create policy "read own or coach" on public.challenge_custom for select using (user_id = auth.uid() or public.is_coach());
create policy "coach inserts" on public.challenge_custom for insert with check (public.is_coach());
create policy "coach updates" on public.challenge_custom for update using (public.is_coach()) with check (public.is_coach());
create policy "coach deletes" on public.challenge_custom for delete using (public.is_coach());
grant select, insert, update, delete on public.challenge_custom to authenticated;

create table if not exists public.challenge_weekly_done (
  user_id uuid not null references auth.users on delete cascade,
  week int not null check (week between 1 and 4),
  done_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.challenge_weekly_done enable row level security;
create policy "read own or coach" on public.challenge_weekly_done for select using (user_id = auth.uid() or public.is_coach());
create policy "insert own" on public.challenge_weekly_done for insert with check (user_id = auth.uid());
create policy "delete own" on public.challenge_weekly_done for delete using (user_id = auth.uid());
grant select, insert, delete on public.challenge_weekly_done to authenticated;
