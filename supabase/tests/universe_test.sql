-- Patrick's universe: Athlete and up. Basic and challengers see nothing.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000ee1', 'u1@example.com'), ('00000000-0000-0000-0000-000000000ee2', 'u2@example.com'), ('00000000-0000-0000-0000-000000000ee3', 'u3@example.com'), ('00000000-0000-0000-0000-000000000ee9', 'uc@example.com');
update public.profiles set role = 'coach' where id = '00000000-0000-0000-0000-000000000ee9';
update public.profiles set plan = 'accountable', plan_status = 'active' where id = '00000000-0000-0000-0000-000000000ee1';
update public.profiles set plan = 'perform', plan_status = 'active' where id = '00000000-0000-0000-0000-000000000ee2';
update public.profiles set plan_status = 'none', challenge_start = (now() at time zone 'Europe/Copenhagen')::date where id = '00000000-0000-0000-0000-000000000ee3';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ee9', false);
insert into public.universe_items (section, title) values ('food', 'Havregrød');
insert into public.universe_items (section, title, published) values ('recommends', 'Kladde', false);
insert into public.workouts (title, category) values ('Univers-træning', 'strength');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ee1', false);
do $$ begin if (select count(*) from public.universe_items) + (select count(*) from public.workouts) <> 0 then raise exception 'FAIL basic sees universe'; end if; end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ee3', false);
do $$ begin if (select count(*) from public.universe_items) + (select count(*) from public.workouts) <> 0 then raise exception 'FAIL challenger sees universe'; end if; end $$;
do $$ begin
  if (select count(*) from public.universe_preview() where title in ('Havregrød', 'Univers-træning')) <> 2 then raise exception 'FAIL challenger preview'; end if;
  if exists (select 1 from public.universe_preview() where title = 'Kladde') then raise exception 'FAIL draft in preview'; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ee2', false);
do $$ begin
  if (select count(*) from public.universe_items) <> 1 then raise exception 'FAIL athlete sees published only'; end if;
  if (select count(*) from public.workouts where title = 'Univers-træning') <> 1 then raise exception 'FAIL athlete library'; end if;
  begin insert into public.universe_items (section, title) values ('food', 'x'); raise exception 'FAIL member writes'; exception when insufficient_privilege then null; end;
  raise notice 'universe tests passed';
end $$;
reset role;
update public.profiles set plan_status = 'none' where id = '00000000-0000-0000-0000-000000000ee1';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000ee1', false);
do $$ begin if (select count(*) from public.universe_preview()) <> 0 then raise exception 'FAIL preview without access'; end if; end $$;
reset role;
