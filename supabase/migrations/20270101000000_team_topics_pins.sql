-- Team, a "forum light": topics on posts, pinned posts from the coach, and a daily Unbreakable thread.
alter table public.activities add column if not exists topic text
  check (topic in ('unbreakable', 'training', 'food', 'mindset', 'askpatrick'));
alter table public.activities add column if not exists pinned boolean not null default false;
grant update (topic) on public.activities to authenticated;

-- one automatic daily thread per day (created by the daily job as the coach)
create unique index if not exists activities_one_daily_thread on public.activities (day) where auto and kind = 'post' and topic = 'unbreakable';

-- the coach's posts are always visible to the team; members' posts follow their sharing setting
create or replace function public.activities_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.kind = 'post' then
    new.shared = coalesce((select share_activity or role = 'coach' from public.profiles where id = new.user_id), false);
  end if;
  return new;
end;
$$;

create or replace function public.coach_pin(activity uuid, on_top boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_coach() then raise exception 'not allowed'; end if;
  update public.activities set pinned = on_top where id = activity;
end; $$;
revoke all on function public.coach_pin(uuid, boolean) from public, anon;
grant execute on function public.coach_pin(uuid, boolean) to authenticated;

drop function if exists public.team_feed(timestamptz, int);
create function public.team_feed(before timestamptz default null, max_rows int default 30, topic_filter text default null, pinned_only boolean default false)
returns table (
  id uuid, user_id uuid, name text, kind text, sport text, title text, note text, minutes int, distance_km numeric,
  day date, created_at timestamptz, kudos int, kudoed boolean, comments int, mine boolean,
  topic text, pinned boolean, from_coach boolean
)
language sql stable security definer set search_path = public as $$
  select a.id, a.user_id, split_part(p.name, ' ', 1), a.kind, a.sport, a.title, a.note, a.minutes, a.distance_km,
         a.day, a.created_at,
         (select count(*)::int from public.kudos k where k.activity_id = a.id),
         exists (select 1 from public.kudos k where k.activity_id = a.id and k.user_id = auth.uid()),
         (select count(*)::int from public.activity_comments c where c.activity_id = a.id
            and not exists (select 1 from public.team_blocks b where b.user_id = auth.uid() and b.blocked_id = c.user_id)),
         a.user_id = auth.uid(),
         a.topic, a.pinned, p.role = 'coach'
  from public.activities a join public.profiles p on p.id = a.user_id
  where public.is_member()
    and (a.shared or a.user_id = auth.uid())
    and not exists (select 1 from public.team_blocks b where b.user_id = auth.uid() and b.blocked_id = a.user_id)
    and (before is null or a.created_at < before)
    and (topic_filter is null or a.topic = topic_filter)
    and (not pinned_only or a.pinned)
  order by a.created_at desc
  limit least(greatest(max_rows, 1), 100);
$$;
grant execute on function public.team_feed(timestamptz, int, text, boolean) to authenticated;
