-- Existing-customer link: request_existing_access(). Run after rls_test.sql (helpers, users Anna a1 / Erik e1).
\set ON_ERROR_STOP 1
reset role;
delete from public.messages;
update public.profiles set plan_status = 'none', access_requested_at = null where id = '00000000-0000-0000-0000-0000000000e1';
update public.profiles set plan_status = 'active' where id = '00000000-0000-0000-0000-0000000000a1';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select public.request_existing_access();
select public.request_existing_access();
select pg_temp.check((select access_requested_at is not null from public.profiles where id = auth.uid()), 'request is stored');
select pg_temp.check((select count(*) from public.messages where client_id = auth.uid() and body like '👋%') = 1, 'coach is told once');
select pg_temp.fails($$update public.profiles set access_requested_at = null where id = auth.uid()$$, 'clients cannot edit the flag directly');
select pg_temp.fails($$update public.profiles set plan_status = 'active' where id = auth.uid()$$, 'still cannot activate themselves');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select public.request_existing_access();
select pg_temp.check((select access_requested_at is null from public.profiles where id = auth.uid()), 'active members are not flagged');
reset role;
select pg_temp.check((select access_requested_at is not null from public.coach_client_overview where id = '00000000-0000-0000-0000-0000000000e1'), 'coach overview shows the request');
delete from public.messages;
\echo 'existing customer tests passed'
