-- Team topics and pins: only the coach pins, coach posts are shared, topic filter works.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 't1@example.com'), ('00000000-0000-0000-0000-0000000000d9', 'tc@example.com');
update public.profiles set role = 'coach' where id = '00000000-0000-0000-0000-0000000000d9';
update public.profiles set plan = 'accountable', plan_status = 'active', share_activity = true where id = '00000000-0000-0000-0000-0000000000d1';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d9', false);
insert into public.activities (user_id, kind, title, topic) values ('00000000-0000-0000-0000-0000000000d9', 'post', 'Velkommen', 'unbreakable');
select public.coach_pin((select id from public.activities where title = 'Velkommen'), true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
insert into public.activities (user_id, kind, title, topic) values ('00000000-0000-0000-0000-0000000000d1', 'post', 'Mit spørgsmål', 'askpatrick');
do $$ begin
  if (select count(*) from public.team_feed(null, 30, null, true)) <> 1 then raise exception 'FAIL pinned list'; end if;
  if not (select from_coach from public.team_feed(null, 30, null, true) limit 1) then raise exception 'FAIL from_coach'; end if;
  if (select count(*) from public.team_feed(null, 30, 'askpatrick', false)) <> 1 then raise exception 'FAIL topic filter'; end if;
  begin perform public.coach_pin((select id from public.activities where title = 'Mit spørgsmål'), true); raise exception 'FAIL member pins'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; end;
  raise notice 'team topics tests passed';
end $$;
reset role;
