-- A check's result, so a past check opens again from Train's history. The video and still frames stay on the phone.
-- ai: false for a result from the phone alone (the coach didn't answer, or it's a different exercise). Only ai rows
-- count toward the daily limit, since only those cost an AI call.
alter table public.form_checks
  add column result jsonb check (octet_length(result::text) < 100000),
  add column ai boolean not null default true;
