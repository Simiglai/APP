-- Tighten what visitors may call, and make the access rules cheaper to check.

-- 1. Fixed search_path on the last functions without one.
alter function public.share_touch() set search_path = public;
alter function public.challenge_day_today(date) set search_path = public;
alter function public.challenge_cohort_start() set search_path = public;
alter function public.challenge_start_for_signup() set search_path = public;

-- 2. Trigger functions are run by the database, never called by anyone. Triggers do not need the caller's permission.
revoke all on function public.activities_defaults() from public, anon, authenticated;
revoke all on function public.days_activities() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
-- These are for people who are logged in.
revoke all on function public.challenge_seat() from public, anon;
grant execute on function public.challenge_seat() to authenticated;
revoke all on function public.team_feed(timestamptz, int, text, boolean) from public, anon;
grant execute on function public.team_feed(timestamptz, int, text, boolean) to authenticated;
-- is_coach(), is_member() and has_feature() stay callable: the access rules below use them for everyone.

-- 3. The waiting list is closed: nobody can add to it any more.
drop policy if exists "anyone can join" on public.waitlist;

-- 4. Access rules: ask "who is this?" once per query instead of once per row. Same rules, same answers.
do $$
declare
  p record;
  fix constant text := '(?<!select )((auth\.uid|is_coach|is_member|public\.is_coach|public\.is_member)\(\)|(public\.)?has_feature\(''[a-z_]+''::text\))';
  q text; c text;
begin
  for p in select * from pg_policies where schemaname = 'public' loop
    -- already wrapped expressions read "( SELECT auth.uid() AS uid)": leave those alone
    continue when coalesce(p.qual, '') || coalesce(p.with_check, '') ~* '\( *select +(auth\.uid|(public\.)?is_coach|(public\.)?is_member|(public\.)?has_feature)';
    q := regexp_replace(p.qual, fix, '(select \1)', 'g');
    c := regexp_replace(p.with_check, fix, '(select \1)', 'g');
    continue when q is not distinct from p.qual and c is not distinct from p.with_check;
    execute format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename)
      || case when q is not null then format(' using (%s)', q) else '' end
      || case when c is not null then format(' with check (%s)', c) else '' end;
  end loop;
end $$;

-- 5. Indexes for lookups by person (and for deleting an account quickly).
create index if not exists activity_comments_user on public.activity_comments (user_id);
create index if not exists content_reports_activity on public.content_reports (activity_id);
create index if not exists content_reports_comment on public.content_reports (comment_id);
create index if not exists content_reports_reported on public.content_reports (reported_user);
create index if not exists content_reports_reporter on public.content_reports (reporter_id);
create index if not exists event_rsvps_user on public.event_rsvps (user_id);
create index if not exists goals_user on public.goals (user_id);
create index if not exists health_supplement_log_supplement on public.health_supplement_log (supplement_id);
create index if not exists kudos_user on public.kudos (user_id);
create index if not exists messages_sender on public.messages (sender_id);
create index if not exists team_blocks_blocked on public.team_blocks (blocked_id);
create index if not exists workout_schedule_workout on public.workout_schedule (workout_id);

-- 6. The coach sees who never confirmed the email (they cannot log in) and who has filled in day 0.
create or replace function public.coach_signup_status()
returns table (id uuid, confirmed boolean, logged_in boolean, day0 boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_coach() then raise exception 'not allowed'; end if;
  return query
    select p.id, u.email_confirmed_at is not null, u.last_sign_in_at is not null,
           exists (select 1 from public.challenge_intake i where i.user_id = p.id)
    from public.profiles p join auth.users u on u.id = p.id
    where p.role = 'client';
end; $$;
revoke all on function public.coach_signup_status() from public, anon;
grant execute on function public.coach_signup_status() to authenticated;
