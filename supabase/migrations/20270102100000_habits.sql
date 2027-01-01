-- Three habits each person wants to be held accountable for, ticked off once a day. Only the person and the coach see them.
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  slot int not null check (slot between 1 and 3),
  text text not null check (length(text) between 1 and 120),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create unique index habits_active on public.habits (user_id, slot) where archived_at is null;
create index habits_user on public.habits (user_id);
alter table public.habits enable row level security;
create policy "read own or coach" on public.habits for select using (user_id = (select auth.uid()) or (select public.is_coach()));
revoke all on public.habits from anon, authenticated;
grant select on public.habits to authenticated; -- written through set_habits()

create table public.habit_checks (
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  primary key (habit_id, day)
);
create index habit_checks_user_day on public.habit_checks (user_id, day);
alter table public.habit_checks enable row level security;
create policy "read own or coach" on public.habit_checks for select using (user_id = (select auth.uid()) or (select public.is_coach()));
-- own habit, and only the last week: nobody fills in a whole month afterwards
create policy "tick own" on public.habit_checks for insert with check (
  user_id = (select auth.uid()) and (select public.is_member())
  and day between current_date - 7 and current_date + 1
  and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = (select auth.uid()) and h.archived_at is null));
create policy "untick own" on public.habit_checks for delete using (user_id = (select auth.uid()) and day >= current_date - 7);
revoke all on public.habit_checks from anon, authenticated;
grant select, insert, delete on public.habit_checks to authenticated;

-- Save all three at once. A changed habit starts over; the old one and its ticks are kept as history.
create function public.set_habits(texts text[]) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); i int; want text; cur public.habits;
begin
  if me is null or not public.is_member() then raise exception 'not allowed'; end if;
  for i in 1..3 loop
    want := nullif(left(btrim(coalesce(texts[i], '')), 120), '');
    select * into cur from public.habits where user_id = me and slot = i and archived_at is null;
    continue when cur.text is not distinct from want;
    if cur.id is not null then
      if exists (select 1 from public.habit_checks where habit_id = cur.id) then
        update public.habits set archived_at = now() where id = cur.id;
      else
        delete from public.habits where id = cur.id;
      end if;
    end if;
    if want is not null then insert into public.habits (user_id, slot, text) values (me, i, want); end if;
  end loop;
end; $$;
revoke all on function public.set_habits(text[]) from public, anon;
grant execute on function public.set_habits(text[]) to authenticated;

-- Daily reminder. Participants get their habits inside the challenge mail; other members get a short mail of their own.
alter table public.profiles add column if not exists habit_mails boolean not null default true;
create table public.habit_mail_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.habit_mail_log enable row level security; -- only the mail function uses it
revoke all on public.habit_mail_log from anon, authenticated;

create function public.habit_mail_due() returns table (id uuid, name text, language text, email text, day date)
language sql stable security definer set search_path = public as $$
  with t as (select (now() at time zone 'Europe/Copenhagen')::date as today)
  select p.id, p.name, p.language, u.email::text, t.today
  from t, public.profiles p join auth.users u on u.id = p.id
  where p.habit_mails and u.email is not null and p.role = 'client' and p.plan_status in ('active', 'trialing')
    -- during the 30 days the challenge mail carries the habits
    and (p.challenge_start is null or t.today - p.challenge_start + 1 not between 1 and 30)
    -- from the morning after they wrote them
    and exists (select 1 from public.habits h where h.user_id = p.id and h.archived_at is null and (h.created_at at time zone 'Europe/Copenhagen')::date < t.today)
    and not exists (select 1 from public.habit_mail_log l where l.user_id = p.id and l.day = t.today)
$$;
revoke all on function public.habit_mail_due() from public, anon, authenticated;
grant execute on function public.habit_mail_due() to service_role;
