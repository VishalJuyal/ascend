-- Where they work out: the gym, or at home with no equipment. Onboarding asks; the Train tab switches it.
alter table public.profiles
  add column workout_place text not null default 'gym' check (workout_place in ('gym', 'home'));
grant insert (workout_place) on public.profiles to authenticated;
grant update (workout_place) on public.profiles to authenticated;
