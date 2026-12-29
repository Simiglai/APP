-- Unbreakable 30: a free 30-day challenge. Anyone with an account can join (no payment), one task a day.
-- People who sign up via app.patricksimiglai.com/unbreakable start straight away (signup metadata),
-- members start it from Today. Marketing e-mails need their own opt-in (marketing_consent_at).
alter table public.profiles
  add column challenge_start date,
  add column marketing_consent_at timestamptz;

create table public.challenge_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day int not null check (day between 1 and 30),
  done_at timestamptz not null default now(),
  note text not null default '' check (length(note) <= 2000),
  primary key (user_id, day)
);
alter table public.challenge_progress enable row level security;
create policy "own challenge progress" on public.challenge_progress for select using (user_id = auth.uid() or public.is_coach());
revoke insert, update, delete on public.challenge_progress from anon, authenticated;

/** Today's challenge day for a start date (1 = the start date). Uses the earliest time zone, so no one is ever ahead of the server. */
create or replace function public.challenge_day_today(start date) returns int
language sql stable as $$ select ((now() at time zone 'Pacific/Kiritimati')::date - start) + 1 $$;

-- Start (or keep) the challenge. Never moves the start date of someone who already started.
create or replace function public.start_challenge(marketing boolean default false) returns date
language plpgsql security definer set search_path = public as $$
declare d date;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.profiles set
    challenge_start = coalesce(challenge_start, (now() at time zone 'Europe/Copenhagen')::date),
    onboarded = true,
    marketing_consent_at = case when marketing then coalesce(marketing_consent_at, now()) else marketing_consent_at end
  where id = auth.uid()
  returning challenge_start into d;
  return d;
end; $$;

-- Tick off a day (today or an earlier day you missed), with an optional reflection.
create or replace function public.complete_challenge_day(d int, reflection text default '') returns void
language plpgsql security definer set search_path = public as $$
declare s date;
begin
  select challenge_start into s from public.profiles where id = auth.uid();
  if s is null then raise exception 'challenge not started'; end if;
  if d < 1 or d > least(30, public.challenge_day_today(s)) then raise exception 'this day is not open yet'; end if;
  insert into public.challenge_progress (user_id, day, note) values (auth.uid(), d, left(coalesce(reflection, ''), 2000))
  on conflict (user_id, day) do update set note = excluded.note;
end; $$;

create or replace function public.undo_challenge_day(d int) returns void
language sql security definer set search_path = public as $$
  delete from public.challenge_progress where user_id = auth.uid() and day = d;
$$;

revoke all on function public.start_challenge(boolean), public.complete_challenge_day(int, text), public.undo_challenge_day(int) from public, anon;
grant execute on function public.start_challenge(boolean), public.complete_challenge_day(int, text), public.undo_challenge_day(int) to authenticated;

-- Sign-up via the challenge link: start right away, skip the membership onboarding.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  challenge boolean := coalesce(meta ->> 'challenge' = 'unbreakable30', false);
begin
  insert into public.profiles (id, name, language, currency, consent_version, consented_at, challenge_start, onboarded, marketing_consent_at)
  values (
    new.id,
    coalesce(meta ->> 'name', ''),
    case when meta ->> 'language' = 'da' then 'da' else 'en' end,
    case when meta ->> 'currency' in ('USD', 'DKK') then meta ->> 'currency'
         when meta ->> 'language' = 'da' then 'DKK' else 'USD' end,
    nullif(meta ->> 'consent_version', ''),
    case when meta ? 'consent_version' then now() end,
    case when challenge then (now() at time zone 'Europe/Copenhagen')::date end,
    challenge,
    case when challenge and meta ->> 'marketing' = 'true' then now() end
  );
  return new;
end;
$$;

create or replace view public.coach_client_overview with (security_invoker = true) as
select
  p.id, p.name, p.plan, p.plan_status, p.created_at,
  (select max(d.date) from public.days d where d.user_id = p.id and d.morning_done_at is not null) as last_checkin,
  (select count(*) from public.days d where d.user_id = p.id and d.morning_done_at is not null and d.date > current_date - 7) as checkins_7d,
  (select round(avg(d.mood), 1) from public.days d where d.user_id = p.id and d.date > current_date - 7) as mood_7d,
  (select round(avg(d.energy), 1) from public.days d where d.user_id = p.id and d.date > current_date - 7) as energy_7d,
  (select round(avg(d.rating), 1) from public.days d where d.user_id = p.id and d.date > current_date - 7) as rating_7d,
  (select count(*) from public.messages m where m.client_id = p.id and m.sender_id = p.id and m.read_at is null) as unread,
  p.requested_tier, p.requested_at, p.approved_tiers,
  p.access_requested_at,
  p.challenge_start,
  (select count(*) from public.challenge_progress c where c.user_id = p.id) as challenge_done,
  p.marketing_consent_at
from public.profiles p
where p.role = 'client';
