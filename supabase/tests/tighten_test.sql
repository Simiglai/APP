-- Visitors cannot call member functions; the coach sees sign-up status, a client does not.
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000fa01', 'tighten-coach@example.com', '{"name":"C"}'),
  ('00000000-0000-0000-0000-00000000fa02', 'tighten-client@example.com', '{"name":"K"}');
update public.profiles set role = 'coach' where id = '00000000-0000-0000-0000-00000000fa01';

do $$ begin
  assert not has_function_privilege('anon', 'public.team_feed(timestamptz, int, text, boolean)', 'execute'), 'visitor can read the team feed';
  assert not has_function_privilege('anon', 'public.challenge_seat()', 'execute'), 'visitor can read seats';
  assert not has_function_privilege('anon', 'public.coach_signup_status()', 'execute'), 'visitor can read sign-up status';
  assert not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'), 'trigger function callable';
  assert has_function_privilege('authenticated', 'public.team_feed(timestamptz, int, text, boolean)', 'execute'), 'member lost the team feed';
  assert not exists (select 1 from pg_policies where tablename = 'waitlist' and cmd = 'INSERT' and 'anon' = any(roles)), 'waitlist still open';
  assert not exists (select 1 from pg_policies where schemaname = 'public'
    and regexp_replace(coalesce(qual,'') || ' ' || coalesce(with_check,''), '\( *SELECT +(auth\.uid|is_coach|is_member|has_feature)\(', '', 'gi') ~ 'auth\.uid\('), 'a rule still asks per row';
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000fa02', true), set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000fa02"}', true);
do $$ begin
  begin perform * from public.coach_signup_status(); raise exception 'client got in';
  exception when others then assert sqlerrm like '%not allowed%', sqlerrm; end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000fa01', true), set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000fa01"}', true);
do $$ begin
  assert (select count(*) from public.coach_signup_status() where id = '00000000-0000-0000-0000-00000000fa02' and not day0) = 1, 'coach does not see the client';
end $$;
rollback;
