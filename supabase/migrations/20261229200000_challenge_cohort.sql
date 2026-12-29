-- Unbreakable 30 runs in rounds: everyone who signs up before a round, or in its first week, starts on
-- the round's date (and can catch up). Otherwise you start the day you sign up.
-- First round: 1 January 2027. To add a round, change challenge_cohort_start() in a new migration.
create or replace function public.challenge_cohort_start() returns date
language sql immutable as $$ select date '2027-01-01' $$;

create or replace function public.challenge_start_for_signup() returns date
language sql stable as $$
  select case
    when (now() at time zone 'Europe/Copenhagen')::date <= public.challenge_cohort_start() + 6 then public.challenge_cohort_start()
    else (now() at time zone 'Europe/Copenhagen')::date
  end
$$;

create or replace function public.start_challenge(marketing boolean default false) returns date
language plpgsql security definer set search_path = public as $$
declare d date;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.profiles set
    challenge_start = coalesce(challenge_start, public.challenge_start_for_signup()),
    onboarded = true,
    marketing_consent_at = case when marketing then coalesce(marketing_consent_at, now()) else marketing_consent_at end
  where id = auth.uid()
  returning challenge_start into d;
  return d;
end; $$;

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
    case when challenge then public.challenge_start_for_signup() end,
    challenge,
    case when challenge and meta ->> 'marketing' = 'true' then now() end
  );
  return new;
end;
$$;
