-- Workouts: gym days a week and when (the reminder goes 30 minutes before).
alter table public.profiles
  add column workout_days smallint not null default 5 check (workout_days between 3 and 7),
  add column workout_time text not null default '18:00' check (workout_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

grant insert (workout_days, workout_time) on public.profiles to authenticated;
grant update (workout_days, workout_time) on public.profiles to authenticated;
