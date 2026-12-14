-- Ascend AI: each member's track record, and their chat with the AI.

-- The track record: one row per day with a ticked meal, which meals, and the protein and calories they added up
-- to. A view over meal_logs, so it can't drift from what was ticked; security_invoker keeps their RLS.
create view public.track_records with (security_invoker = on) as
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
  order by p.starts_on desc
  limit 1
) m on true
group by l.user_id, l.day;
revoke all on public.track_records from anon;

create table public.ai_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index ai_messages_user on public.ai_messages (user_id, id desc);
alter table public.ai_messages enable row level security;
create policy "read own messages" on public.ai_messages for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own messages" on public.ai_messages for insert to authenticated
  with check (user_id = (select auth.uid()));
-- No edits or deletes: the daily message limit counts these rows.
revoke update, delete on public.ai_messages from anon, authenticated;
