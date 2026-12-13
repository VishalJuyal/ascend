-- Expert onboarding: applicants sign in with Google and upload documents, the sales team approves them in
-- /app/leads, and members who join through an expert's link are credited to that expert.

alter table public.expert_applications
  add column user_id uuid not null references auth.users on delete cascade,
  add column phone text,
  add column timezone text not null default 'UTC',
  add column certificate_paths text[] not null,
  add column id_card_paths text[] not null,
  add column resume_path text,
  add column status text not null default 'new' check (status in ('new', 'approved', 'rejected')),
  add column reviewed_at timestamptz;
create index expert_applications_user on public.expert_applications (user_id, created_at desc);
create policy "applicants see their own applications" on public.expert_applications for select to authenticated
  using (user_id = (select auth.uid()));

-- Private: files are uploaded through one-time signed URLs and read only by the server for the sales team.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expert-docs', 'expert-docs', false, 2097152, array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

-- Set once by the server when someone signs up through an expert's link; users can't write it.
alter table public.profiles add column referred_by uuid references public.experts on delete set null;
create index profiles_referred_by on public.profiles (referred_by) where referred_by is not null;

-- Referral payouts: 20% of a referred member's first paid month, at most one per member (the Stripe webhook writes it).
-- Call and referral pay both stay if the member deletes their account: the expert earned it.
alter table public.payouts
  alter column booking_id drop not null,
  drop constraint payouts_booking_id_fkey,
  add constraint payouts_booking_id_fkey foreign key (booking_id) references public.bookings on delete set null,
  add column member_id uuid unique references auth.users on delete set null;

-- An expert who cancels can't make that time, so the slot stays taken (bookings_one_per_slot still counts it)
-- while the member gets the call back.
alter table public.bookings drop constraint bookings_status_check,
  add constraint bookings_status_check check (status in ('booked', 'done', 'cancelled', 'expert_cancelled', 'no_show'));
create or replace function public.book_call(p_user uuid, p_expert uuid, p_starts timestamptz, p_cost int, p_allow int, p_since timestamptz, p_meet text)
returns uuid language plpgsql set search_path = public as $$
declare
  v_used int;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select coalesce(sum(credits), 0) into v_used from bookings
    where user_id = p_user and status not in ('cancelled', 'expert_cancelled') and created_at >= p_since;
  if v_used + p_cost > p_allow then raise exception 'out_of_calls'; end if;
  insert into bookings (user_id, expert_id, starts_at, credits, meet_url)
    values (p_user, p_expert, p_starts, p_cost, p_meet) returning id into v_id;
  return v_id;
end $$;
