-- A plan rebuilt on the day it started has the same starts_on as the one it replaces: the newest one counts.
create or replace view public.track_records with (security_invoker = on) as
select l.user_id, l.day,
  array_agg(l.slot order by array_position(array['breakfast', 'lunch', 'snack', 'dinner'], l.slot)) as meals,
  coalesce(round(sum((m.meal ->> 'protein_g')::numeric)), 0)::int as protein_g,
  coalesce(round(sum((m.meal ->> 'kcal')::numeric)), 0)::int as kcal
from public.meal_logs l
left join lateral (
  -- the dish that day's plan had in that slot
  select p.library -> l.slot -> ((p.schedule -> (l.day - p.starts_on)) ->> l.slot)::int as meal
  from public.month_plans p
  where p.user_id = l.user_id and p.starts_on <= l.day
  order by p.starts_on desc, p.created_at desc
  limit 1
) m on true
group by l.user_id, l.day;
revoke all on public.track_records from anon;
