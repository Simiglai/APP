-- Team feed moderation: report + block. Run after rls_test.sql, team_test.sql (helpers, users Anna a1 / Erik e1).
\set ON_ERROR_STOP 1
reset role;
delete from public.activities; delete from public.messages;
update public.profiles set share_activity = true where id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1');
insert into public.activities (user_id, kind, title, shared) values ('00000000-0000-0000-0000-0000000000a1', 'post', 'Anna run', true);
insert into public.activity_comments (activity_id, user_id, text)
  select id, '00000000-0000-0000-0000-0000000000a1', 'rude words' from public.activities where title = 'Anna run';

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select pg_temp.check((select count(*) from public.team_feed() where name = 'Anna') = 1, 'erik sees anna''s post');
-- report the comment → stored + message to coach in erik's chat
select public.report_content(comment => (select id from public.activity_comments where text = 'rude words'));
select pg_temp.check((select count(*) from public.messages where client_id = auth.uid() and body like '🚩%rude words%') = 1, 'report lands in the coach chat');
select pg_temp.check((select count(*) from public.content_reports) = 0, 'members cannot read reports');
select pg_temp.fails($$select public.report_content()$$, 'report needs a target');
-- block anna → her post and comments vanish for erik only
insert into public.team_blocks (user_id, blocked_id) values (auth.uid(), '00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from public.team_feed() where name = 'Anna') = 0, 'blocked member''s posts are hidden');
select pg_temp.fails($$insert into public.team_blocks (user_id, blocked_id) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1')$$, 'cannot block on behalf of someone else');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.check((select count(*) from public.team_blocks) = 0, 'blocks are private');
select pg_temp.check((select count(*) from public.team_feed() where mine) = 1, 'anna still sees her own post');
reset role;
select pg_temp.check((select count(*) from public.content_reports) = 1, 'report stored');
delete from public.team_blocks; delete from public.activities; delete from public.messages;
\echo 'moderation tests passed'
