-- Experts (B2C calls, B2B payouts). Only verified experts are visible; bookings go through book_call().

create table public.experts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null, -- the expert's own login, for their dashboard
  name text not null,
  kind text not null check (kind in ('coach', 'dietitian', 'doctor')),
  headline text not null,
  bio text not null,
  photo_url text,
  country text not null,
  languages text[] not null default '{English}',
  timezone text not null,
  availability jsonb not null default '{}', -- { "mon": ["18:00", "18:30"], ... } in the expert's timezone
  verified boolean not null default false,
  calls_done int not null default 0,
  rating_sum int not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.expert_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  kind text not null check (kind in ('coach', 'dietitian', 'doctor')),
  country text not null,
  credentials text not null,
  links text,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  expert_id uuid not null references public.experts on delete cascade,
  starts_at timestamptz not null,
  credits int not null check (credits between 1 and 2),
  status text not null default 'booked' check (status in ('booked', 'done', 'cancelled', 'no_show')),
  meet_url text not null,
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now()
);
create unique index bookings_one_per_slot on public.bookings (expert_id, starts_at) where status <> 'cancelled';
create index bookings_user on public.bookings (user_id, created_at desc);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts on delete cascade,
  booking_id uuid not null unique references public.bookings on delete cascade,
  tier text not null,
  amount_usd numeric(8, 2) not null,
  amount_inr int not null,
  paid_at timestamptz, -- v1: paid out by hand each month
  created_at timestamptz not null default now()
);

alter table public.experts enable row level security;
alter table public.expert_applications enable row level security;
alter table public.bookings enable row level security;
alter table public.payouts enable row level security;

create policy "verified experts are public" on public.experts for select to anon, authenticated using (verified);
create policy "experts see their own row" on public.experts for select to authenticated using (user_id = (select auth.uid()));
create policy "people see their bookings" on public.bookings for select to authenticated
  using (user_id = (select auth.uid()) or expert_id in (select id from public.experts where user_id = (select auth.uid())));
create policy "experts see their payouts" on public.payouts for select to authenticated
  using (expert_id in (select id from public.experts where user_id = (select auth.uid())));
-- expert_applications: no policies, written by the server only.
revoke insert, update, delete on public.experts, public.bookings, public.payouts from anon, authenticated;

-- One booking at a time per person: checks credits left this billing month, then takes the slot.
-- Called by the server with the secret key; cost and allowance come from app code.
create function public.book_call(p_user uuid, p_expert uuid, p_starts timestamptz, p_cost int, p_allow int, p_since timestamptz, p_meet text)
returns uuid language plpgsql set search_path = public as $$
declare
  v_used int;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select coalesce(sum(credits), 0) into v_used from bookings
    where user_id = p_user and status <> 'cancelled' and created_at >= p_since;
  if v_used + p_cost > p_allow then raise exception 'out_of_calls'; end if;
  insert into bookings (user_id, expert_id, starts_at, credits, meet_url)
    values (p_user, p_expert, p_starts, p_cost, p_meet) returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.book_call from public, anon, authenticated;
