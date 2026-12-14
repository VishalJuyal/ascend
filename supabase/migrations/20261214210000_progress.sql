-- Progress: a workout marked done and a weigh-in, at most one of each a day. Meals already have meal_logs.
create table public.workout_logs (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.weight_logs (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  weight_kg numeric not null check (weight_kg between 35 and 250),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.workout_logs enable row level security;
alter table public.weight_logs enable row level security;
create policy "own workout logs" on public.workout_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own weight logs" on public.weight_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
