-- "Patrick's universe": train and recover with Patrick (the workout library), his recipes and food, and what he recommends.
-- Part of Athlete, Personal and Private. Not in Basic and not in the free challenge.
create or replace function public.has_feature(feature text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (
        p.role = 'coach'
        or (p.plan_status in ('active', 'trialing') and case feature
              when 'training'   then p.plan in ('perform', 'elite', 'private')
              when 'library'    then p.plan in ('perform', 'elite', 'private')
              when 'universe'   then p.plan in ('perform', 'elite', 'private')
              when 'worksheets' then p.plan in ('elite', 'private')
              else true
            end)
      )
  );
$$;

create table if not exists public.universe_items (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('food', 'recommends')),
  title text not null check (length(title) between 1 and 200),
  body text not null default '' check (length(body) <= 6000),
  url text check (url is null or url ~ '^https://'),
  image_path text,
  is_ad boolean not null default false, -- paid, affiliate, own or gifted product: shown as "Reklame"
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists universe_items_section on public.universe_items (section, created_at desc);
alter table public.universe_items enable row level security;
create policy "members read published" on public.universe_items for select using (published and public.has_feature('universe'));
create policy "coach manages" on public.universe_items for all using (public.is_coach()) with check (public.is_coach());
grant select, insert, update, delete on public.universe_items to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('universe', 'universe', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "universe: coach writes" on storage.objects for insert with check (bucket_id = 'universe' and public.is_coach());
create policy "universe: coach deletes" on storage.objects for delete using (bucket_id = 'universe' and public.is_coach());
create policy "universe: members read" on storage.objects for select using (bucket_id = 'universe' and public.has_feature('universe'));
