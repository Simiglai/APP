-- Team feed tests. Run after local_stub.sql + all migrations (+ rls_test.sql, which defines the helpers and users).
\set ON_ERROR_STOP 1
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'nina@test', '{"name":"Nina Nonmember"}');
delete from public.days;

-- ── Anna turns sharing on, ticks off training → shared workout
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
update public.profiles set share_activity = true where id = auth.uid();
select pg_temp.check((select share_consented_at is not null from public.profiles where id = auth.uid()), 'sharing opt-in is time-stamped');
insert into public.days (user_id, date, data) values (auth.uid(), current_date, '{"training":{"text":"","done":true,"notes":"knee hurts"}}');
select pg_temp.check((select count(*) from public.activities where user_id = auth.uid() and kind = 'workout' and shared) = 1, 'ticking training creates a shared workout');
select pg_temp.check((select note from public.activities where user_id = auth.uid()) = '', 'private training notes are not copied to the feed');
insert into public.activities (user_id, kind, sport, title, minutes, distance_km, note) values (auth.uid(), 'post', 'run', 'Morning run', 42, 8.2, 'Felt strong');
select pg_temp.check((select shared from public.activities where title = 'Morning run'), 'posts follow the sharing setting');
select pg_temp.fails($$insert into public.activities (user_id, kind, title) values (auth.uid(), 'workout', 'fake')$$, 'cannot fake an automatic workout');
select pg_temp.fails($$insert into public.activities (user_id, kind, title) values ('00000000-0000-0000-0000-0000000000e1', 'post', 'x')$$, 'cannot post as someone else');

-- ── Erik keeps sharing off
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
insert into public.days (user_id, date, data) values (auth.uid(), current_date, '{"training":{"text":"","done":true,"notes":""}}');
select pg_temp.check((select count(*) from public.activities where user_id = auth.uid() and not shared) = 1, 'erik''s workout is private (sharing off)');
select pg_temp.check((select count(*) from public.team_feed() where not mine) = 2, 'erik sees anna''s 2 shared activities');
select pg_temp.check((select name from public.team_feed() where not mine limit 1) = 'Anna', 'feed shows first name');
insert into public.kudos (activity_id, user_id) select id, auth.uid() from public.activities where title = 'Morning run';
insert into public.activity_comments (activity_id, user_id, text) select id, auth.uid(), 'Strong!' from public.activities where title = 'Morning run';
delete from public.activities where title = 'Morning run';
update public.activities set title = 'hacked' where title = 'Morning run';
select pg_temp.check((select count(*) from public.activities where title = 'Morning run') = 1, 'erik cannot delete or edit anna''s activity');
select pg_temp.fails($$insert into public.kudos (activity_id, user_id) select id, '00000000-0000-0000-0000-0000000000a1' from public.activities where title = 'Morning run'$$, 'cannot give kudos as someone else');

-- ── Anna sees kudos + comment; cannot see erik's private workout
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.check((select kudos = 1 and comments = 1 from public.team_feed() where title = 'Morning run'), 'kudos and comment counted');
select pg_temp.check((select public.activity_kudos(id) from public.activities where title = 'Morning run') = array['Erik'], 'kudos names');
select pg_temp.check((select count(*) from public.activity_thread((select id from public.activities where title = 'Morning run'))) = 1, 'comment thread');
select pg_temp.check((select count(*) from public.team_feed() where not mine) = 0, 'anna does not see erik''s private workout');
select pg_temp.check((select count(*) from public.activities where user_id <> auth.uid()) = 0, 'private activities hidden from the table too');
-- anna can remove erik's comment on her own activity
delete from public.activity_comments where activity_id = (select id from public.activities where title = 'Morning run');
select pg_temp.check((select count(*) from public.activity_comments) = 0, 'owner removes comments on own activity');
-- unticking training removes the automatic workout
update public.days set data = '{"training":{"text":"","done":false,"notes":""}}' where user_id = auth.uid() and date = current_date;
select pg_temp.check((select count(*) from public.activities where user_id = auth.uid() and kind = 'workout') = 0, 'unticking removes the workout');

-- ── Streak: 7 mornings in a row → milestone
reset role;
insert into public.days (user_id, date, data)
  select '00000000-0000-0000-0000-0000000000a1', current_date - g, jsonb_build_object('morningDoneAt', now())
  from generate_series(1, 6) g;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
update public.days set data = data || jsonb_build_object('morningDoneAt', now()) where user_id = auth.uid() and date = current_date;
select pg_temp.check((select title from public.activities where kind = 'streak') = '7', '7-day streak milestone');

-- ── Nina (no active plan) sees nothing and cannot interact
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select pg_temp.check((select count(*) from public.team_feed()) = 0, 'non-member sees no feed');
select pg_temp.check((select count(*) from public.activities) = 0, 'non-member reads no activities');
select pg_temp.fails($$insert into public.kudos (activity_id, user_id) values ((select id from public.activities limit 1), auth.uid())$$, 'non-member cannot give kudos');

-- ── Coach moderates
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
delete from public.activities where title = 'Morning run';
select pg_temp.check((select count(*) from public.activities where title = 'Morning run') = 0, 'coach can remove an activity');
reset role;
select 'ALL TEAM TESTS PASSED';
