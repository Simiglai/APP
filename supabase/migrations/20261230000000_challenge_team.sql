-- Unbreakable 30 participants join the Team feed while the challenge runs (day 0 to day 30 + 3 days),
-- so they can see, cheer and post with the members. Health, coach chat and programs stay for paying members.
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and (role = 'coach'
           or plan_status in ('active', 'trialing')
           or (challenge_start is not null
               and (now() at time zone 'Europe/Copenhagen')::date between challenge_start - 14 and challenge_start + 32))
  );
$$;

-- the daily mail also needs to know who is already paying (they don't get the offer)
drop function if exists public.challenge_mail_due();
create function public.challenge_mail_due()
returns table (id uuid, name text, language text, day int, email text, member boolean, days_done int)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.language,
         ((now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1)::int,
         u.email::text,
         p.plan_status in ('active', 'trialing', 'past_due'),
         (select count(*)::int from public.challenge_progress c where c.user_id = p.id)
  from public.profiles p join auth.users u on u.id = p.id
  where p.challenge_start is not null and p.challenge_mails
    and (now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1 between 1 and 30
    and u.email is not null
    and not exists (select 1 from public.challenge_mail_log l where l.user_id = p.id
                    and l.day = (now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1)
$$;
revoke all on function public.challenge_mail_due() from public, anon, authenticated;
