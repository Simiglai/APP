-- The coach can see a client's email (to write to them personally, e.g. a welcome video).
create or replace function public.coach_client_email(client uuid) returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_coach() then raise exception 'not allowed'; end if;
  return (select email::text from auth.users where id = client);
end; $$;
revoke all on function public.coach_client_email(uuid) from public, anon;
grant execute on function public.coach_client_email(uuid) to authenticated;
