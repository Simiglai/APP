-- 1:1 session purchases. Run after rls_test.sql (helpers, coach c, Anna a1, Erik e1).
\set ON_ERROR_STOP 1
reset role;
delete from public.session_purchases;
insert into public.session_purchases (user_id, addon, coach, sessions, amount_dkk, stripe_session_id)
values ('00000000-0000-0000-0000-0000000000a1', 'patrick_2', 'patrick', 2, 3000, 'cs_test_a'),
       ('00000000-0000-0000-0000-0000000000e1', 'umahro_1', 'umahro', 1, 2900, 'cs_test_e');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.check((select count(*) from public.session_purchases) = 1, 'a client sees only their own sessions');
select pg_temp.fails($$insert into public.session_purchases (user_id, addon, coach, sessions, stripe_session_id) values (auth.uid(), 'patrick_1', 'patrick', 1, 'cs_fake')$$, 'clients cannot create sessions without paying');
update public.session_purchases set sessions_used = 2;
select pg_temp.check((select sessions_used from public.session_purchases) = 0, 'clients cannot tick off their own sessions');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select pg_temp.check((select count(*) from public.session_purchases) = 2, 'coach sees all session purchases');
update public.session_purchases set sessions_used = 1 where stripe_session_id = 'cs_test_a';
select pg_temp.check((select sessions_used from public.session_purchases where stripe_session_id = 'cs_test_a') = 1, 'coach ticks off a held session');
select pg_temp.fails($$update public.session_purchases set sessions_used = 3 where stripe_session_id = 'cs_test_a'$$, 'cannot use more sessions than bought');
select pg_temp.fails($$update public.session_purchases set amount_dkk = 0$$, 'coach cannot change the paid amount');
reset role;
delete from public.session_purchases;
\echo 'session purchase tests passed'
