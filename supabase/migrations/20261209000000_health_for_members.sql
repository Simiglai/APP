-- Open the health & nutrition features to members, by plan:
--   every plan:        meals (with AI photo estimates), body metrics, trends, Apple Health import
--   Perform and up:    + Strava, training plan with phases and macro targets, the health agent (AI questions)
--   Elite and Private: + supplements and lab results
-- AI calls cost money per use, so each member has a daily allowance per plan (the coach has none).

-- Explicit consent (GDPR art. 9) before health data is logged and AI analysis is used.
alter table public.profiles add column health_consented_at timestamptz;
create or replace function public.record_health_consent() returns void
language sql security definer set search_path = public as $$
  update public.profiles set health_consented_at = coalesce(health_consented_at, now()) where id = auth.uid();
$$;
revoke all on function public.record_health_consent() from public, anon;
grant execute on function public.record_health_consent() to authenticated;

create table public.health_ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default current_date,
  kind text not null check (kind in ('meal', 'agent')),
  used int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.health_ai_usage enable row level security;
create policy "read own usage" on public.health_ai_usage for select using (user_id = auth.uid());

-- Daily allowance for the signed-in user (null = unlimited).
create or replace function public.health_ai_limit(kind text) returns int
language sql stable security definer set search_path = public as $$
  select case
    when p.role = 'coach' then null
    when p.plan_status not in ('active', 'trialing') then 0
    when kind = 'meal' then case p.plan when 'accountable' then 5 when 'perform' then 15 else 30 end
    when kind = 'agent' then case p.plan when 'accountable' then 0 when 'perform' then 3 when 'elite' then 10 else 20 end
    else 0 end
  from public.profiles p where p.id = auth.uid();
$$;

-- Use one AI call from today's allowance. Returns false (and uses nothing) when the allowance is spent.
create or replace function public.health_ai_take(kind text) returns boolean
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  lim int := public.health_ai_limit(kind);
  n int;
begin
  if auth.uid() is null or lim = 0 then return false; end if;
  insert into public.health_ai_usage (user_id, kind, used) values (auth.uid(), kind, 1)
  on conflict on constraint health_ai_usage_pkey do update set used = health_ai_usage.used + 1
  returning used into n;
  if lim is not null and n > lim then
    update public.health_ai_usage set used = used - 1 where user_id = auth.uid() and day = current_date and health_ai_usage.kind = health_ai_take.kind;
    return false;
  end if;
  return true;
end;
$$;

-- What is left today, for the app to show.
create or replace function public.health_ai_left(kind text) returns int
language sql stable security definer set search_path = public as $$
  select case when public.health_ai_limit(kind) is null then null
    else greatest(public.health_ai_limit(kind) - coalesce((select used from public.health_ai_usage u
      where u.user_id = auth.uid() and u.day = current_date and u.kind = health_ai_left.kind), 0), 0) end;
$$;
revoke all on function public.health_ai_limit(text), public.health_ai_take(text), public.health_ai_left(text) from public, anon;
grant execute on function public.health_ai_limit(text), public.health_ai_take(text), public.health_ai_left(text) to authenticated;
