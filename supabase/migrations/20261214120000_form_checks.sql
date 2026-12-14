-- AI form checks: one row per check, so each member gets a few a day (each one sends still frames to the AI).
create table public.form_checks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  exercise text not null check (char_length(exercise) between 1 and 40),
  score int check (score between 0 and 100), -- null when the AI couldn't see the exercise
  created_at timestamptz not null default now()
);
create index form_checks_user on public.form_checks (user_id, created_at desc);
alter table public.form_checks enable row level security;
create policy "read own form checks" on public.form_checks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own form checks" on public.form_checks for insert to authenticated
  with check (user_id = (select auth.uid()));
-- No edits or deletes: the daily limit counts these rows.
revoke update, delete on public.form_checks from anon, authenticated;
