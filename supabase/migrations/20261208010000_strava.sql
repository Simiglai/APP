-- Strava sync for the health agent: activities feed the day type (and so the macro targets) and the agent's analysis.

-- One row per Strava activity. Written by the `strava` edge function (service role); the owner can read and delete.
create table public.health_activities (
  id bigint primary key,                    -- Strava activity id
  user_id uuid not null references auth.users on delete cascade,
  date date not null,                       -- local start date
  start_local timestamp not null,
  sport_type text not null,
  name text not null default '',
  description text not null default '',
  moving_time_s int,
  elapsed_time_s int,
  distance_m numeric,
  elevation_m numeric,
  kcal int,
  avg_hr numeric,
  max_hr numeric,
  avg_watts numeric,
  relative_effort int,
  workout_type int,                         -- Strava: run 0 default, 1 race, 2 long run, 3 workout
  source text not null default 'strava',
  synced_at timestamptz not null default now()
);
create index health_activities_user_date on public.health_activities (user_id, date);
alter table public.health_activities enable row level security;
create policy "own activities: read" on public.health_activities for select using (auth.uid() = user_id);
create policy "own activities: delete" on public.health_activities for delete using (auth.uid() = user_id);

-- OAuth tokens. No policies: only the edge function (service role) can read them, never the browser.
create table public.strava_connections (
  user_id uuid primary key references auth.users on delete cascade,
  athlete_id bigint,
  athlete_name text not null default '',
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  scope text not null default '',
  state text,                               -- pending OAuth state while connecting
  state_expires_at timestamptz,
  last_sync_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.strava_connections enable row level security;
