-- Unbreakable 30. Run after rls_test.sql (helpers, coach c, Anna a1, Erik e1).
\set ON_ERROR_STOP 1
reset role;
delete from public.challenge_progress;
update public.profiles set challenge_start = null, marketing_consent_at = null;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select pg_temp.fails($$select public.complete_challenge_day(1)$$, 'cannot tick off before starting');
reset role;
update public.profiles set challenge_start = current_date + 3 where id = '00000000-0000-0000-0000-0000000000e1';
set role authenticated;
select pg_temp.fails($$select public.complete_challenge_day(1)$$, 'cannot tick off before the round starts');
reset role;
update public.profiles set challenge_start = null where id = '00000000-0000-0000-0000-0000000000e1';
set role authenticated;
select public.start_challenge(true);
select pg_temp.check((select challenge_start is not null and marketing_consent_at is not null and onboarded from public.profiles where id = auth.uid()), 'start sets date, opt-in and onboarded');
select pg_temp.check((select challenge_start = public.challenge_start_for_signup() from public.profiles where id = auth.uid()), 'start date follows the round rule');
select pg_temp.check(public.challenge_start_for_signup() = case when current_date <= date '2027-01-07' then date '2027-01-01' else current_date end, 'before/first week of a round: the round date, later: today');
reset role;
update public.profiles set challenge_start = current_date - 4 where id = '00000000-0000-0000-0000-0000000000e1';
set role authenticated;
select public.start_challenge(false);
select pg_temp.check((select challenge_start = current_date - 4 from public.profiles where id = auth.uid()), 'starting again keeps the original start date');
select public.complete_challenge_day(1, 'fordi jeg vil');
select public.complete_challenge_day(5);
select public.complete_challenge_day(5, 'opdateret');
select pg_temp.check((select count(*) from public.challenge_progress) = 2, 'days 1 and 5 are done (no duplicates)');
select pg_temp.fails($$select public.complete_challenge_day(9)$$, 'future days are locked');
select pg_temp.fails($$select public.complete_challenge_day(31)$$, 'only 30 days');
select pg_temp.fails($$insert into public.challenge_progress (user_id, day) values (auth.uid(), 8)$$, 'no direct inserts');
select public.undo_challenge_day(5);
select pg_temp.check((select count(*) from public.challenge_progress) = 1, 'undo removes a day');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.check((select count(*) from public.challenge_progress) = 0, 'others cannot see my progress');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select pg_temp.check((select challenge_done from public.coach_client_overview where id = '00000000-0000-0000-0000-0000000000e1') = 1, 'coach overview counts done days');
reset role;
-- signup via the challenge link
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b7', 'fri@test', '{"name":"Fri","challenge":"unbreakable30","marketing":"true"}');
select pg_temp.check((select challenge_start is not null and onboarded and marketing_consent_at is not null from public.profiles where id = '00000000-0000-0000-0000-0000000000b7'), 'challenge signup starts right away');
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b8', 'normal@test', '{"name":"Normal"}');
select pg_temp.check((select challenge_start is null and not onboarded and marketing_consent_at is null from public.profiles where id = '00000000-0000-0000-0000-0000000000b8'), 'normal signup is unchanged');
delete from auth.users where id in ('00000000-0000-0000-0000-0000000000b7', '00000000-0000-0000-0000-0000000000b8');
delete from public.challenge_progress;
update public.profiles set challenge_start = null, marketing_consent_at = null;
\echo 'challenge tests passed'
