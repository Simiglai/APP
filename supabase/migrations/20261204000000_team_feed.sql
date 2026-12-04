-- Team feed (Strava style): members share workouts and milestones and cheer each other on.
-- Privacy: sharing is opt-in (profiles.share_activity). Only what the member chooses to share is visible to
-- other members: never mood, sleep, ratings, food or reflections. Activities created while sharing was
-- off stay private, also if sharing is turned on later.

alter table public.profiles add column share_activity boolean not null default false;
alter table public.profiles add column share_consented_at timestamptz;
grant update (share_activity) on public.profiles to authenticated;

create or replace function public.share_touch() returns trigger language plpgsql as $$
begin
  if new.share_activity and not coalesce(old.share_activity, false) then new.share_consented_at = now(); end if;
  return new;
end;
$$;
create trigger profiles_share_touch before update of share_activity on public.profiles
  for each row execute function public.share_touch();

-- Is the signed-in user a paying member (or the coach)? Only they can see the team feed.
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and (role = 'coach' or plan_status in ('active', 'trialing')));
$$;

-- ───────────────────────────── activities ─────────────────────────────
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('workout', 'streak', 'post')),
  sport text check (sport in ('run', 'bike', 'swim', 'strength', 'mobility', 'walk', 'other')),
  title text not null default '' check (length(title) <= 120),
  note text not null default '' check (length(note) <= 1000),
  minutes int check (minutes between 1 and 1440),
  distance_km numeric(6, 2) check (distance_km > 0 and distance_km < 10000),
  day date not null default current_date,
  auto boolean not null default false, -- created from the daily check-in (training ticked off)
  shared boolean not null default false, -- visible to the team
  created_at timestamptz not null default now()
);
create index activities_feed on public.activities (created_at desc) where shared;
create unique index activities_one_auto_workout on public.activities (user_id, day) where auto and kind = 'workout';
alter table public.activities enable row level security;
create policy "read own, shared (members) or coach" on public.activities for select
  using (user_id = auth.uid() or public.is_coach() or (shared and public.is_member()));
create policy "insert own" on public.activities for insert
  with check (user_id = auth.uid() and kind = 'post' and not auto);
create policy "update own" on public.activities for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own or coach" on public.activities for delete using (user_id = auth.uid() or public.is_coach());
revoke update on public.activities from authenticated;
grant update (title, note, minutes, distance_km, sport, shared) on public.activities to authenticated;

-- New posts follow the member's sharing setting.
create or replace function public.activities_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.kind = 'post' then
    new.shared = coalesce((select share_activity from public.profiles where id = new.user_id), false);
  end if;
  return new;
end;
$$;
create trigger activities_defaults before insert on public.activities for each row execute function public.activities_defaults();

-- ───────────────────────────── kudos & comments ─────────────────────────────
create table public.kudos (
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
alter table public.kudos enable row level security;
create policy "members read kudos" on public.kudos for select
  using (exists (select 1 from public.activities a where a.id = activity_id));
create policy "members give kudos" on public.kudos for insert
  with check (user_id = auth.uid() and public.is_member() and exists (select 1 from public.activities a where a.id = activity_id));
create policy "take back own kudos" on public.kudos for delete using (user_id = auth.uid());

create table public.activity_comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (length(text) between 1 and 500),
  created_at timestamptz not null default now()
);
create index activity_comments_by_activity on public.activity_comments (activity_id, created_at);
alter table public.activity_comments enable row level security;
create policy "members read comments" on public.activity_comments for select
  using (exists (select 1 from public.activities a where a.id = activity_id));
create policy "members comment" on public.activity_comments for insert
  with check (user_id = auth.uid() and public.is_member() and exists (select 1 from public.activities a where a.id = activity_id));
create policy "delete own comment, own activity's comments or coach" on public.activity_comments for delete
  using (user_id = auth.uid() or public.is_coach()
         or exists (select 1 from public.activities a where a.id = activity_id and a.user_id = auth.uid()));

-- ───────────────────────────── automatic activities from the check-in ─────────────────────────────
-- Ticking off training in the daily check-in creates (or removes) that day's workout activity,
-- and a run of morning check-ins creates a streak milestone (7, 14, 30, 50, 100, 200, 365 days).
create or replace function public.days_activities() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  was_done boolean := coalesce((case when tg_op = 'UPDATE' then old.data -> 'training' ->> 'done' end)::boolean, false);
  is_done boolean := coalesce((new.data -> 'training' ->> 'done')::boolean, false);
  sharing boolean := coalesce((select share_activity from public.profiles where id = new.user_id), false);
  wid text := new.data -> 'training' ->> 'workoutId';
  wtitle text;
  streak int;
begin
  if is_done and not was_done then
    if wid ~ '^[0-9a-f-]{36}$' then select title into wtitle from public.workouts where id = wid::uuid; end if;
    insert into public.activities (user_id, kind, sport, title, day, auto, shared)
    values (new.user_id, 'workout', case when wtitle is not null then 'strength' end, coalesce(wtitle, ''), new.date, true, sharing)
    on conflict do nothing;
  elsif was_done and not is_done then
    delete from public.activities where user_id = new.user_id and day = new.date and auto and kind = 'workout';
  end if;

  if new.morning_done_at is not null and (tg_op = 'INSERT' or old.morning_done_at is null) then
    -- consecutive days with a morning check-in, ending today (descending rows match date + rn = today until the first gap)
    select count(*) into streak from (
      select date, (row_number() over (order by date desc))::int - 1 as rn
      from public.days where user_id = new.user_id and morning_done_at is not null and date <= new.date
    ) d where d.date + d.rn = new.date;
    if streak in (7, 14, 30, 50, 100, 200, 365)
       and not exists (select 1 from public.activities where user_id = new.user_id and kind = 'streak' and day = new.date) then
      insert into public.activities (user_id, kind, title, minutes, day, auto, shared)
      values (new.user_id, 'streak', streak::text, null, new.date, true, sharing);
    end if;
  end if;
  return new;
end;
$$;
create trigger days_activities after insert or update on public.days for each row execute function public.days_activities();

-- ───────────────────────────── feed (with names) ─────────────────────────────
-- Members can't read each other's profiles, so the feed is served by this function: first name only.
create or replace function public.team_feed(before timestamptz default null, max_rows int default 30)
returns table (
  id uuid, user_id uuid, name text, kind text, sport text, title text, note text, minutes int, distance_km numeric,
  day date, created_at timestamptz, kudos int, kudoed boolean, comments int, mine boolean
)
language sql stable security definer set search_path = public as $$
  select a.id, a.user_id, split_part(p.name, ' ', 1), a.kind, a.sport, a.title, a.note, a.minutes, a.distance_km,
         a.day, a.created_at,
         (select count(*)::int from public.kudos k where k.activity_id = a.id),
         exists (select 1 from public.kudos k where k.activity_id = a.id and k.user_id = auth.uid()),
         (select count(*)::int from public.activity_comments c where c.activity_id = a.id),
         a.user_id = auth.uid()
  from public.activities a join public.profiles p on p.id = a.user_id
  where public.is_member()
    and (a.shared or a.user_id = auth.uid())
    and (before is null or a.created_at < before)
  order by a.created_at desc
  limit least(greatest(max_rows, 1), 100);
$$;
revoke all on function public.team_feed(timestamptz, int) from public, anon;
grant execute on function public.team_feed(timestamptz, int) to authenticated;

create or replace function public.activity_thread(activity uuid)
returns table (id uuid, user_id uuid, name text, text text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.user_id, split_part(p.name, ' ', 1), c.text, c.created_at, c.user_id = auth.uid()
  from public.activity_comments c join public.profiles p on p.id = c.user_id
  where c.activity_id = activity
    and exists (select 1 from public.activities a where a.id = activity
                and (a.user_id = auth.uid() or public.is_coach() or (a.shared and public.is_member())))
  order by c.created_at;
$$;
revoke all on function public.activity_thread(uuid) from public, anon;
grant execute on function public.activity_thread(uuid) to authenticated;

create or replace function public.activity_kudos(activity uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(split_part(p.name, ' ', 1) order by k.created_at), '{}')
  from public.kudos k join public.profiles p on p.id = k.user_id
  where k.activity_id = activity
    and exists (select 1 from public.activities a where a.id = activity
                and (a.user_id = auth.uid() or public.is_coach() or (a.shared and public.is_member())));
$$;
revoke all on function public.activity_kudos(uuid) from public, anon;
grant execute on function public.activity_kudos(uuid) to authenticated;
