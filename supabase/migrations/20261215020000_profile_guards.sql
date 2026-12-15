-- A member writes their own profile through the API, so the database checks what the app's code relies on.

-- The reminder and weekly-email jobs read every member's timezone; one the app can't read (like 'x') stopped them for
-- everyone. Only real zone names: posix/ and right/ copies and 'Factory' are left out, since browsers and Node refuse them.
create function public.is_timezone(tz text) returns boolean language sql stable set search_path = '' as $$
  select tz !~ '^(posix|right)/' and tz <> 'Factory' and exists (select 1 from pg_catalog.pg_timezone_names where name = tz)
$$;
alter table public.profiles add constraint profiles_timezone_valid check (public.is_timezone(timezone));

-- Deleting their own profile row and signing up again started a fresh free trial. Deleting the account still removes it
-- (that cascades from auth.users).
revoke delete on public.profiles from anon, authenticated;

-- Calls done and ratings add up in one statement, so two at once can't lose one.
create function public.bump_expert(p_expert uuid, p_calls int, p_stars int) returns void language sql set search_path = '' as $$
  update public.experts
  set calls_done = calls_done + p_calls, rating_sum = rating_sum + p_stars, rating_count = rating_count + (p_stars > 0)::int
  where id = p_expert
$$;
revoke execute on function public.bump_expert from public, anon, authenticated;
