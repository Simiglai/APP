-- Unbreakable 30 full version: Day 0 is private (own + coach), seat numbers, no video library (Athlete and up).
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000aa', 'z1@example.com'), ('00000000-0000-0000-0000-0000000000ab', 'z2@example.com');
update public.profiles set challenge_start = (now() at time zone 'Europe/Copenhagen')::date + 2, plan_status = 'none', created_at = now() - interval '1 hour' where id = '00000000-0000-0000-0000-0000000000aa';
update public.profiles set challenge_start = (now() at time zone 'Europe/Copenhagen')::date + 2, plan_status = 'none', created_at = now() where id = '00000000-0000-0000-0000-0000000000ab';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000aa', false);
insert into public.challenge_intake (user_id, sleep, goal) values ('00000000-0000-0000-0000-0000000000aa', 5, 'mit mål');
do $$ begin
  if (select seat from public.challenge_seat()) <> 1 or (select total from public.challenge_seat()) <> 2 then raise exception 'FAIL seat'; end if;
  if public.has_feature('library') then raise exception 'FAIL library is Athlete and up'; end if;
  if public.has_feature('training') then raise exception 'FAIL training is paid only'; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ab', false);
do $$ begin
  if exists (select 1 from public.challenge_intake where user_id = '00000000-0000-0000-0000-0000000000aa') then raise exception 'FAIL others can read day 0'; end if;
  if (select seat from public.challenge_seat()) <> 2 then raise exception 'FAIL seat 2'; end if;
  begin insert into public.challenge_intake (user_id) values ('00000000-0000-0000-0000-0000000000aa'); raise exception 'FAIL wrote for someone else'; exception when insufficient_privilege or unique_violation then null; end;
  raise notice 'challenge deluxe tests passed';
end $$;
reset role;
