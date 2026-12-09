-- Training plan (one row per day), nutrition phases (build / cut / maintain) with targets per day type,
-- lab results and retest reminders. All private to their owner.
create table public.health_training_plan (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  day_type text not null check (day_type in ('rest', 'easy', 'hard', 'hardplus', 'long')),
  sessions text not null default '' check (length(sessions) <= 500),
  primary key (user_id, date)
);

-- targets: {"rest": {"kcal":2850,"protein_g":170,"carbs_g":340,"fat_g":90}, "easy": {...}, ...}
create table public.health_phases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('build', 'cut', 'maintain')),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  weekly_change_kg_min numeric(3, 2),
  weekly_change_kg_max numeric(3, 2),
  targets jsonb not null default '{}',
  note text not null default '',
  created_at timestamptz not null default now()
);
create index health_phases_user on public.health_phases (user_id, start_date);

create table public.health_labs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  test text not null default '' check (length(test) <= 100),      -- e.g. "Blodprøve, Gentofte"
  marker text not null check (length(marker) between 1 and 100),  -- e.g. "Ferritin"
  value numeric not null,
  unit text not null default '' check (length(unit) <= 30),
  ref_low numeric, ref_high numeric,       -- the lab's reference range
  target_low numeric, target_high numeric, -- personal target (e.g. from a practitioner)
  note text not null default '' check (length(note) <= 500),
  created_at timestamptz not null default now()
);
create index health_labs_user on public.health_labs (user_id, marker, date);

create table public.health_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  due_date date not null,
  title text not null check (length(title) between 1 and 200),
  note text not null default '' check (length(note) <= 1000),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index health_reminders_user on public.health_reminders (user_id, due_date);

alter table public.health_training_plan enable row level security;
alter table public.health_phases enable row level security;
alter table public.health_labs enable row level security;
alter table public.health_reminders enable row level security;
create policy "own training plan" on public.health_training_plan for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own phases" on public.health_phases for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own labs" on public.health_labs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own reminders" on public.health_reminders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
