-- Team feed moderation (App Store guideline 1.2, Google Play UGC policy):
-- members can report a post or comment (it lands in the coach chat) and block a member (their posts and comments disappear for them).

create table public.team_blocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id),
  check (user_id <> blocked_id)
);
alter table public.team_blocks enable row level security;
create policy "own blocks" on public.team_blocks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  activity_id uuid references public.activities (id) on delete set null,
  comment_id uuid references public.activity_comments (id) on delete set null,
  reported_user uuid references public.profiles (id) on delete set null,
  excerpt text not null default '',
  created_at timestamptz not null default now()
);
alter table public.content_reports enable row level security;
create policy "coach reads reports" on public.content_reports for select using (public.is_coach());

-- Report a post (activity) or a comment. Stores the report and tells the coach in the reporter's chat.
create or replace function public.report_content(activity uuid default null, comment uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare who uuid; what text; author text;
begin
  if auth.uid() is null or not public.is_member() then raise exception 'not allowed'; end if;
  if comment is not null then
    select c.user_id, c.text into who, what from public.activity_comments c where c.id = comment;
  elsif activity is not null then
    select a.user_id, trim(a.title || ' ' || a.note) into who, what from public.activities a where a.id = activity and (a.shared or a.user_id = auth.uid());
  end if;
  if who is null then raise exception 'not found'; end if;
  select split_part(p.name, ' ', 1) into author from public.profiles p where p.id = who;
  insert into public.content_reports (reporter_id, activity_id, comment_id, reported_user, excerpt)
  values (auth.uid(), activity, comment, who, left(coalesce(what, ''), 300));
  insert into public.messages (client_id, sender_id, body)
  values (auth.uid(), auth.uid(), left(format('🚩 Report from the Team feed (%s by %s): "%s"', case when comment is null then 'post' else 'comment' end, coalesce(nullif(author, ''), '?'), coalesce(what, '')), 8000));
end; $$;
revoke all on function public.report_content(uuid, uuid) from public, anon;
grant execute on function public.report_content(uuid, uuid) to authenticated;

-- Feed and threads skip members you blocked.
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
         (select count(*)::int from public.activity_comments c where c.activity_id = a.id
            and not exists (select 1 from public.team_blocks b where b.user_id = auth.uid() and b.blocked_id = c.user_id)),
         a.user_id = auth.uid()
  from public.activities a join public.profiles p on p.id = a.user_id
  where public.is_member()
    and (a.shared or a.user_id = auth.uid())
    and not exists (select 1 from public.team_blocks b where b.user_id = auth.uid() and b.blocked_id = a.user_id)
    and (before is null or a.created_at < before)
  order by a.created_at desc
  limit least(greatest(max_rows, 1), 100);
$$;

create or replace function public.activity_thread(activity uuid)
returns table (id uuid, user_id uuid, name text, text text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.user_id, split_part(p.name, ' ', 1), c.text, c.created_at, c.user_id = auth.uid()
  from public.activity_comments c join public.profiles p on p.id = c.user_id
  where c.activity_id = activity
    and not exists (select 1 from public.team_blocks b where b.user_id = auth.uid() and b.blocked_id = c.user_id)
    and exists (select 1 from public.activities a where a.id = activity
                and (a.user_id = auth.uid() or public.is_coach() or (a.shared and public.is_member())))
  order by c.created_at;
$$;
