-- Unbreakable 30: a daily morning email with the day's task (edge function challenge-mail, run by pg_cron).
alter table public.profiles add column if not exists challenge_mails boolean not null default true;

create table if not exists public.challenge_mail_log (
  user_id uuid not null references auth.users on delete cascade,
  day int not null check (day between 1 and 30),
  sent_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.challenge_mail_log enable row level security; -- no policies: only the service role uses it

-- who gets today's mail: running the challenge (day 1-30 in Copenhagen), mails on, today's mail not sent yet
create or replace function public.challenge_mail_due()
returns table (id uuid, name text, language text, day int, email text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.language,
         ((now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1)::int,
         u.email::text
  from public.profiles p join auth.users u on u.id = p.id
  where p.challenge_start is not null and p.challenge_mails
    and (now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1 between 1 and 30
    and u.email is not null
    and not exists (select 1 from public.challenge_mail_log l where l.user_id = p.id
                    and l.day = (now() at time zone 'Europe/Copenhagen')::date - p.challenge_start + 1)
$$;
revoke all on function public.challenge_mail_due() from public, anon, authenticated;
