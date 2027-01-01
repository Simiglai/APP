-- Everyone in the app can see what is in Patrick's universe (title, minutes, photo), so they know what they would get.
-- The content itself (text, links, videos) still needs Athlete or up.
create or replace function public.universe_preview()
returns table (id uuid, section text, title text, minutes int, image_path text)
language sql stable security definer set search_path = public as $$
  select w.id, case when w.category = 'recovery' then 'recovery' else 'train' end, w.title, w.duration_min::int, null::text
  from public.workouts w where w.published and public.is_member()
  union all
  select i.id, i.section, i.title, null::int, i.image_path
  from public.universe_items i where i.published and public.is_member()
$$;
revoke all on function public.universe_preview() from public, anon;
grant execute on function public.universe_preview() to authenticated;

drop policy if exists "universe: members read" on storage.objects;
create policy "universe: members read" on storage.objects for select using (bucket_id = 'universe' and public.is_member());
