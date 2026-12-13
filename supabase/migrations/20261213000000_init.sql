-- Ascend v1 schema. Every table has RLS; users only ever see their own rows.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  sex text not null check (sex in ('male', 'female')),
  age int not null check (age between 18 and 100),
  height_cm numeric not null check (height_cm between 120 and 230),
  weight_kg numeric not null check (weight_kg between 35 and 250),
  activity text not null default 'moderate' check (activity in ('low', 'moderate', 'high')),
  goal text not null check (goal in ('lose', 'lean', 'gain')),
  diet text not null check (diet in ('nonveg', 'egg', 'veg', 'vegan')),
  allergies text[] not null default '{}',
  meal_times jsonb not null default '{"breakfast":"08:00","lunch":"13:00","snack":"17:00","dinner":"20:00"}',
  timezone text not null default 'UTC',
  trial_started_at timestamptz not null default now(),
  role text not null default 'user' check (role in ('user', 'expert', 'admin')),
  created_at timestamptz not null default now()
);

create table public.month_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  starts_on date not null,
  library jsonb not null,  -- { breakfast: Meal[], lunch: Meal[], snack: Meal[], dinner: Meal[] }
  schedule jsonb not null, -- 30 x { breakfast: i, lunch: i, snack: i, dinner: i }
  targets jsonb not null,  -- { kcal, protein, carbs, fat }
  created_at timestamptz not null default now()
);
create index month_plans_user on public.month_plans (user_id, starts_on desc);

create table public.meal_logs (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'snack', 'dinner')),
  created_at timestamptz not null default now(),
  primary key (user_id, day, slot)
);

create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.reminder_sends (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  slot text not null,
  primary key (user_id, day, slot)
);

create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text not null,
  status text not null,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.month_plans enable row level security;
alter table public.meal_logs enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_sends enable row level security;
alter table public.subscriptions enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own plans" on public.month_plans for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own logs" on public.meal_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own push" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "read own subscription" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
-- reminder_sends: no policy, server only.

-- Users can't give themselves a role or a longer trial.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, name, sex, age, height_cm, weight_kg, activity, goal, diet, allergies, meal_times, timezone)
  on public.profiles to authenticated;
-- id is listed because upsert sets it; the policy above keeps it equal to auth.uid().
grant update (id, name, sex, age, height_cm, weight_kg, activity, goal, diet, allergies, meal_times, timezone)
  on public.profiles to authenticated;
-- Subscriptions are written by the Stripe webhook only.
revoke insert, update, delete on public.subscriptions from anon, authenticated;
