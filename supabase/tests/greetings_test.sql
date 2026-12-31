-- Coach video greetings: only the coach sends, only the client (and coach) sees, client can only mark seen.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'g1@example.com'), ('00000000-0000-0000-0000-0000000000c2', 'g2@example.com'), ('00000000-0000-0000-0000-0000000000c9', 'gc@example.com');
update public.profiles set role = 'coach' where id = '00000000-0000-0000-0000-0000000000c9';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c9', false);
insert into public.coach_greetings (client_id, path) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1/a.mp4');
do $$ begin
  begin insert into public.coach_greetings (client_id, path) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2/x.mp4'); raise exception 'FAIL path outside client folder'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
do $$ begin
  if exists (select 1 from public.coach_greetings) then raise exception 'FAIL other client sees greeting'; end if;
  begin insert into public.coach_greetings (client_id, path) values ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c2/b.mp4'); raise exception 'FAIL client sends'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
update public.coach_greetings set seen_at = now();
do $$ begin
  if (select count(*) from public.coach_greetings where seen_at is not null) <> 1 then raise exception 'FAIL mark seen'; end if;
  begin update public.coach_greetings set path = 'x'; raise exception 'FAIL client edits path'; exception when insufficient_privilege then null; end;
  raise notice 'greetings tests passed';
end $$;
reset role;
