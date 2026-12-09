-- The "About you" text doubles as a personal coaching brief for the health agent; allow up to 12 000 characters.
alter table public.health_settings drop constraint if exists health_settings_context_check;
alter table public.health_settings add constraint health_settings_context_check check (length(context) <= 12000);
