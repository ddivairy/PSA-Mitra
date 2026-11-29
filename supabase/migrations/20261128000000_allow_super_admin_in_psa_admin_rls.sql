create or replace function public.current_user_is_psa_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
set row_security = off
as $$
  select exists (
    select 1 from public.users u
    where lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and u.role in ('admin', 'super_admin')
      and auth.jwt() -> 'app_metadata' ->> 'psa_role' in ('admin', 'super_admin')
  );
$$;

revoke all on function public.current_user_is_psa_admin() from public, anon, authenticated;
grant execute on function public.current_user_is_psa_admin() to authenticated;
grant execute on function public.current_user_is_psa_admin() to anon;
