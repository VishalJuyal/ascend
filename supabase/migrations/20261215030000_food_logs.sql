-- Meal photos: Ascend AI estimates a photographed meal, and the member can count it as eaten, in place of a planned meal
-- (slot) or as an extra (no slot). One row per scan: day stays null until they say they ate it, and goes back to null
-- when they take it off. Members can't edit or delete rows: the daily scan limit counts them, so the server's key does.
create table public.food_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  day date, -- null: scanned, not (or no longer) counted as eaten
  slot text check (slot in ('breakfast', 'lunch', 'snack', 'dinner')), -- null on a counted day: an extra
  name text not null default '' check (char_length(name) <= 80),
  items jsonb not null default '[]', -- what the AI saw, as the member kept it
  servings numeric not null default 1 check (servings between 0.5 and 2),
  kcal int not null default 0 check (kcal between 0 and 20000),
  protein_g int not null default 0 check (protein_g between 0 and 2000),
  carbs_g int not null default 0 check (carbs_g between 0 and 2000),
  fat_g int not null default 0 check (fat_g between 0 and 2000),
  created_at timestamptz not null default now(),
  check (slot is null or day is not null)
);
create index food_logs_user on public.food_logs (user_id, created_at desc);
create index food_logs_day on public.food_logs (user_id, day) where day is not null;
create unique index food_logs_slot on public.food_logs (user_id, day, slot) where slot is not null; -- one meal per slot a day
alter table public.food_logs enable row level security;
create policy "read own food logs" on public.food_logs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own food logs" on public.food_logs for insert to authenticated
  with check (user_id = (select auth.uid()));
revoke update, delete on public.food_logs from anon, authenticated;

-- A small photo of each counted meal, "<user id>/<food log id>.jpg". Private: uploaded through a one-time signed URL and
-- shown through short-lived signed URLs the server makes for the owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meal-photos', 'meal-photos', false, 204800, array['image/jpeg']);

-- The track record counts what was eaten: a photo meal in a slot replaces the plan's dish there, and extras add on top.
-- A day with only extras is a row too, with no meals ticked.
create or replace view public.track_records with (security_invoker = on) as
select d.user_id, d.day,
  coalesce(t.meals, '{}') as meals,
  (coalesce(t.protein_g, 0) + coalesce(x.protein_g, 0))::int as protein_g,
  (coalesce(t.kcal, 0) + coalesce(x.kcal, 0))::int as kcal
from (
  select user_id, day from public.meal_logs
  union
  select user_id, day from public.food_logs where day is not null
) d
left join lateral (
  select array_agg(l.slot order by array_position(array['breakfast', 'lunch', 'snack', 'dinner'], l.slot)) as meals,
    round(sum(coalesce(f.protein_g, (m.meal ->> 'protein_g')::numeric))) as protein_g,
    round(sum(coalesce(f.kcal, (m.meal ->> 'kcal')::numeric))) as kcal
  from public.meal_logs l
  left join public.food_logs f on f.user_id = l.user_id and f.day = l.day and f.slot = l.slot
  left join lateral (
    -- the dish that day's plan had in that slot; the newest plan counts (one rebuilt on its first day shares starts_on)
    select p.library -> l.slot -> ((p.schedule -> (l.day - p.starts_on)) ->> l.slot)::int as meal
    from public.month_plans p
    where p.user_id = l.user_id and p.starts_on <= l.day
    order by p.starts_on desc, p.created_at desc
    limit 1
  ) m on true
  where l.user_id = d.user_id and l.day = d.day
) t on true
left join lateral (
  select sum(f.protein_g) as protein_g, sum(f.kcal) as kcal
  from public.food_logs f
  where f.user_id = d.user_id and f.day = d.day and f.slot is null
) x on true;
revoke all on public.track_records from anon;
