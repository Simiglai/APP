-- Health agent tables: owners only, merge import keeps manual values. Run after the migrations.
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'a@x'), ('22222222-2222-2222-2222-222222222222', 'b@x');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into health_metrics (user_id, date, weight_kg, notes) values (auth.uid(), '2026-11-20', 82.4, 'manual');
select health_import('[{"date":"2026-11-20","steps":9000,"sleep_hours":7.2,"source":"apple_health"},{"date":"2026-11-21","weight_kg":82.1,"source":"apple_health"}]'::jsonb) as imported;
do $$ begin
  assert (select weight_kg from health_metrics where date = '2026-11-20') = 82.4, 'import wiped manual weight';
  assert (select steps from health_metrics where date = '2026-11-20') = 9000, 'steps not merged';
  assert (select source from health_metrics where date = '2026-11-20') = 'manual+apple_health', 'source not merged';
  assert (select count(*) from health_metrics) = 2, 'expected 2 days';
end $$;
insert into health_meals (user_id, description, kcal) values (auth.uid(), 'eggs', 300);
insert into storage.objects (bucket_id, name) values ('meal-photos', '11111111-1111-1111-1111-111111111111/a.jpg');
-- another user sees nothing and cannot write into the first user's photo folder
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from health_metrics) = 0, 'metrics leaked';
  assert (select count(*) from health_meals) = 0, 'meals leaked';
  assert (select count(*) from storage.objects) = 0, 'photos leaked';
  begin
    insert into health_meals (user_id, description) values ('11111111-1111-1111-1111-111111111111', 'x');
    raise exception 'wrote a meal for someone else';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('meal-photos', '11111111-1111-1111-1111-111111111111/b.jpg');
    raise exception 'uploaded into someone else''s folder';
  exception when insufficient_privilege then null; end;
  begin
    insert into health_reports (user_id, answer) values (auth.uid(), 'x');
    raise exception 'clients must not write reports directly';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'health tests passed' as result;
-- saved meals are private too
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into health_saved_meals (user_id, name, kcal) values (auth.uid(), 'Smoothie', 850);
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin assert (select count(*) from health_saved_meals) = 0, 'saved meals leaked'; end $$;
reset role;
select 'saved meals tests passed' as result;
-- supplements are private too
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into health_supplements (user_id, slot, name) values (auth.uid(), 'morning', 'D3');
insert into health_supplement_log (user_id, date, supplement_id) select auth.uid(), '2026-11-28', id from health_supplements;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from health_supplements) = 0, 'supplements leaked';
  assert (select count(*) from health_supplement_log) = 0, 'supplement log leaked';
end $$;
reset role;
select 'supplement tests passed' as result;
-- plan, phases, labs and reminders are private too
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into health_training_plan (user_id, date, day_type, sessions) values (auth.uid(), '2026-12-07', 'hard', 'x');
insert into health_phases (user_id, kind, start_date, end_date) values (auth.uid(), 'build', '2026-12-01', '2027-01-10');
insert into health_labs (user_id, date, marker, value) values (auth.uid(), '2026-11-17', 'Ferritin', 45);
insert into health_reminders (user_id, due_date, title) values (auth.uid(), '2027-02-09', 'Ferritin');
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from health_training_plan) + (select count(*) from health_phases) + (select count(*) from health_labs) + (select count(*) from health_reminders) = 0, 'plan/labs leaked';
end $$;
reset role;
select 'plan & labs tests passed' as result;
-- Strava: activities are readable only by their owner and written only by the server; tokens are never readable
insert into health_activities (id, user_id, date, start_local, sport_type, name, kcal)
  values (1, '11111111-1111-1111-1111-111111111111', '2026-12-07', '2026-12-07 16:13', 'Run', '4x4', 764);
insert into strava_connections (user_id, access_token, refresh_token) values ('11111111-1111-1111-1111-111111111111', 'a', 'r');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  assert (select count(*) from health_activities) = 1, 'owner cannot read activities';
  assert (select count(*) from strava_connections) = 0, 'tokens readable from the browser';
  begin
    insert into health_activities (id, user_id, date, start_local, sport_type) values (2, auth.uid(), '2026-12-08', '2026-12-08 08:00', 'Run');
    raise exception 'clients must not write activities directly';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin assert (select count(*) from health_activities) = 0, 'activities leaked'; end $$;
reset role;
select 'strava tests passed' as result;
