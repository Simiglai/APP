-- Invited clients (added by the coach, e.g. after paying via a Stripe payment link)
-- accept terms + health-data consent on first login instead of at sign-up.
create or replace function public.record_consent(version text) returns void
language sql security definer set search_path = public as $$
  update public.profiles set consent_version = version, consented_at = now() where id = auth.uid();
$$;
revoke all on function public.record_consent(text) from public, anon;
grant execute on function public.record_consent(text) to authenticated;

-- Lets the Stripe webhook attach a subscription bought via a payment link to the account with the same email.
create or replace function public.user_id_by_email(addr text) returns uuid
language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(addr) limit 1;
$$;
revoke all on function public.user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.user_id_by_email(text) to service_role;
