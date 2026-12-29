-- Unbreakable 30 daily mail: who is due, one mail per day, unsubscribe, clients cannot list.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a9', 'mail1@example.com');
update public.profiles set challenge_start = (now() at time zone 'Europe/Copenhagen')::date - 4, language = 'da' where id = '00000000-0000-0000-0000-0000000000a9';
do $$ begin
  if (select day from public.challenge_mail_due() where id = '00000000-0000-0000-0000-0000000000a9') <> 5 then raise exception 'FAIL due day'; end if;
  insert into public.challenge_mail_log values ('00000000-0000-0000-0000-0000000000a9', 5);
  if exists (select 1 from public.challenge_mail_due() where id = '00000000-0000-0000-0000-0000000000a9') then raise exception 'FAIL sent twice'; end if;
  update public.profiles set challenge_mails = false where id = '00000000-0000-0000-0000-0000000000a9';
  delete from public.challenge_mail_log;
  if exists (select 1 from public.challenge_mail_due() where id = '00000000-0000-0000-0000-0000000000a9') then raise exception 'FAIL unsubscribed'; end if;
  raise notice 'mail tests passed';
end $$;
set role authenticated;
do $$ begin perform public.challenge_mail_due(); raise exception 'FAIL clients can list'; exception when insufficient_privilege then null; end $$;
