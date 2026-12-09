-- Health for members: daily AI allowances per plan. Run after rls_test.sql (users + helpers).
\set ON_ERROR_STOP 1
reset role;
update public.profiles set plan = 'accountable', plan_status = 'active' where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set plan = 'elite', plan_status = 'active' where id = '00000000-0000-0000-0000-0000000000e1';
delete from public.health_ai_usage;
set role authenticated;
-- Anna: Accountable → 5 meal estimates a day, no agent questions
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.check((select bool_and(public.health_ai_take('meal')) from generate_series(1, 5)), 'accountable: 5 meal estimates');
select pg_temp.check(not public.health_ai_take('meal'), 'accountable: 6th meal estimate refused');
select pg_temp.check(public.health_ai_left('meal') = 0, 'nothing left today');
select pg_temp.check(not public.health_ai_take('agent'), 'accountable: no agent questions');
select public.record_health_consent();
select pg_temp.check((select health_consented_at is not null from public.profiles where id = auth.uid()), 'health consent recorded');
select pg_temp.check((select count(*) from public.health_ai_usage) = 1, 'sees only own usage');
-- Erik: Elite → 10 agent questions
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select pg_temp.check(public.health_ai_left('agent') = 10, 'elite: 10 agent questions');
select pg_temp.check(public.health_ai_take('agent'), 'elite can ask');
select pg_temp.check(public.health_ai_left('agent') = 9, 'one used');
select pg_temp.check((select count(*) from public.health_ai_usage) = 1, 'erik does not see anna''s usage');
-- Coach: unlimited
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select pg_temp.check(public.health_ai_left('agent') is null and public.health_ai_take('agent'), 'coach: unlimited');
reset role;
select 'ALL HEALTH MEMBER TESTS PASSED';
