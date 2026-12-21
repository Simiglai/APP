-- Invite link for existing customers (app.patricksimiglai.com/kunde).
-- They create an account, say they already are a customer, and wait for the coach to activate their plan.
alter table public.profiles add column access_requested_at timestamptz;

create or replace function public.request_existing_access() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- once only, and never for someone who already has an active plan
  update public.profiles set access_requested_at = now()
  where id = auth.uid() and access_requested_at is null and plan_status not in ('active', 'trialing', 'past_due');
  if found then
    insert into public.messages (client_id, sender_id, body)
    values (auth.uid(), auth.uid(), '👋 Jeg er allerede kunde hos dig. Vil du aktivere min adgang til appen?');
  end if;
end; $$;
revoke all on function public.request_existing_access() from public, anon;
grant execute on function public.request_existing_access() to authenticated;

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
  p.access_requested_at
from public.profiles p
where p.role = 'client';
