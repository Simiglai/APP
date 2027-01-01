-- Personal track: participants see only their own, and only the coach writes personal challenges.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000ef1', 'p1@example.com'), ('00000000-0000-0000-0000-000000000ef2', 'p2@example.com'), ('00000000-0000-0000-0000-000000000ef9', 'pc@example.com');
update public.profiles set role = 'coach' where id = '00000000-0000-0000-0000-000000000ef9';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ef9', false);
insert into public.challenge_custom (user_id, week, text) values ('00000000-0000-0000-0000-000000000ef1', 1, 'Kun til dig');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ef1', false);
insert into public.challenge_focus (user_id, focus) values ('00000000-0000-0000-0000-000000000ef1', 'voice');
insert into public.challenge_weekly_done (user_id, week) values ('00000000-0000-0000-0000-000000000ef1', 1);
do $$ begin
  if (select text from public.challenge_custom) <> 'Kun til dig' then raise exception 'FAIL own custom'; end if;
  begin insert into public.challenge_custom (user_id, week, text) values ('00000000-0000-0000-0000-000000000ef1', 2, 'x'); raise exception 'FAIL member writes custom'; exception when insufficient_privilege then null; end;
  begin insert into public.challenge_focus (user_id, focus) values ('00000000-0000-0000-0000-000000000ef2', 'body'); raise exception 'FAIL writes for other'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ef2', false);
do $$ begin
  if (select count(*) from public.challenge_custom) + (select count(*) from public.challenge_focus) + (select count(*) from public.challenge_weekly_done) <> 0 then raise exception 'FAIL reads other'; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ef9', false);
do $$ begin
  if (select count(*) from public.challenge_focus where user_id = '00000000-0000-0000-0000-000000000ef1') <> 1 then raise exception 'FAIL coach reads'; end if;
  raise notice 'challenge personal tests passed';
end $$;
reset role;
