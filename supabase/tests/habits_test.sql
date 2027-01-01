-- Habits: own and coach only, own ticks only, history kept.
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000fb01','h1@example.com'),('00000000-0000-0000-0000-00000000fb02','h2@example.com'),('00000000-0000-0000-0000-00000000fb03','h3@example.com'),('00000000-0000-0000-0000-00000000fb09','hc@example.com');
update public.profiles set role='coach' where id='00000000-0000-0000-0000-00000000fb09';
update public.profiles set plan_status='none', challenge_start=current_date where id='00000000-0000-0000-0000-00000000fb01';
update public.profiles set plan_status='active' where id='00000000-0000-0000-0000-00000000fb02';
update public.profiles set plan_status='none', challenge_start=null where id='00000000-0000-0000-0000-00000000fb03';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000fb01',true);
select public.set_habits(array['Løb','  Læs 10 sider ','']);
insert into public.habit_checks (habit_id,user_id,day) select id,user_id,current_date from public.habits where slot=1;
select public.set_habits(array['Løb 5 km','Læs 10 sider','Sov kl. 22']);
do $$ begin
  assert (select count(*) from public.habits where archived_at is null)=3, 'three active';
  assert (select count(*) from public.habits where archived_at is not null)=1, 'ticked habit kept as history';
  begin insert into public.habit_checks select id,user_id,current_date-20 from public.habits where slot=2; raise exception 'FAIL old day'; exception when insufficient_privilege then null; end;
  begin insert into public.habits (user_id,slot,text) values (auth.uid(),1,'x'); raise exception 'FAIL direct write'; exception when insufficient_privilege then null; end;
end $$;
select set_config('h.id',(select id::text from public.habits where slot=2),true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000fb02',true);
do $$ begin
  assert (select count(*) from public.habits)+(select count(*) from public.habit_checks)=0, 'reads another';
  begin insert into public.habit_checks values (current_setting('h.id')::uuid,auth.uid(),current_date); raise exception 'FAIL ticks another'; exception when insufficient_privilege then null; end;
  perform public.set_habits(array['Min']); assert (select count(*) from public.habits)=1, 'member saves';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000fb03',true);
do $$ declare ok boolean := false; begin begin perform public.set_habits(array['x']); ok:=true; exception when others then null; end; assert not ok, 'outsider saved'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000fb09',true);
do $$ begin assert (select count(*) from public.habits where user_id='00000000-0000-0000-0000-00000000fb01')=4, 'coach reads'; end $$;
reset role;
do $$ begin
  assert not exists (select 1 from public.habit_mail_due() where id::text like '%fb0_'), 'not on the day they are written';
  update public.habits set created_at = now() - interval '2 days';
  assert (select array_agg(id::text) from public.habit_mail_due() where id::text like '%fb0_') = array['00000000-0000-0000-0000-00000000fb02'], 'member due, participant not';
  insert into public.habit_mail_log (user_id, day) select id, day from public.habit_mail_due();
  assert not exists (select 1 from public.habit_mail_due()), 'once a day';
  delete from public.habit_mail_log; update public.profiles set habit_mails = false;
  assert not exists (select 1 from public.habit_mail_due()), 'unsubscribed';
  assert not has_function_privilege('authenticated', 'public.habit_mail_due()', 'execute'), 'clients can list';
end $$;
rollback;
