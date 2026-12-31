-- Personal video greetings from the coach to one client (e.g. a welcome before Unbreakable 30).
-- Private: only that client and the coach can see the video. Files live under "<client id>/…".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('greetings', 'greetings', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'])
on conflict (id) do nothing;
create policy "greetings: coach writes" on storage.objects for insert
  with check (bucket_id = 'greetings' and public.is_coach());
create policy "greetings: coach deletes" on storage.objects for delete
  using (bucket_id = 'greetings' and public.is_coach());
create policy "greetings: client or coach reads" on storage.objects for select
  using (bucket_id = 'greetings' and (public.is_coach() or (storage.foldername(name))[1] = auth.uid()::text));

create table if not exists public.coach_greetings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  mailed_at timestamptz
);
create index if not exists coach_greetings_client on public.coach_greetings (client_id, created_at desc);
alter table public.coach_greetings enable row level security;
create policy "read own or coach" on public.coach_greetings for select using (client_id = auth.uid() or public.is_coach());
create policy "coach sends" on public.coach_greetings for insert
  with check (public.is_coach() and path like client_id::text || '/%');
create policy "coach deletes" on public.coach_greetings for delete using (public.is_coach());
create policy "client marks seen" on public.coach_greetings for update using (client_id = auth.uid()) with check (client_id = auth.uid());
revoke update on public.coach_greetings from authenticated;
grant select, insert, delete on public.coach_greetings to authenticated;
grant update (seen_at) on public.coach_greetings to authenticated;
