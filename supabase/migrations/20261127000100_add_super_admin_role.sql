-- Add super_admin role for Sesi 4c-2. Do not apply automatically; user applies manually.
-- This migration extends existing role checks; it does not modify earlier migration files.

alter table public.users
  drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check
  check (role in ('public', 'volunteer', 'partner', 'admin', 'staf_internal', 'magang', 'super_admin'));

alter table public.audit_logs
  drop constraint if exists audit_logs_actor_role_check;
alter table public.audit_logs
  add constraint audit_logs_actor_role_check
  check (actor_role in ('public', 'volunteer', 'partner', 'admin', 'staf_internal', 'magang', 'super_admin'));

create or replace function public.sync_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_role text;
  v_profile_id text;
begin
  if new.email is null then
    return new;
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Pengguna PSA'
  );
  v_phone := nullif(trim(new.raw_user_meta_data ->> 'phone'), '');
  v_role := case
    when new.raw_app_meta_data ->> 'psa_role' in ('public', 'volunteer', 'partner', 'admin', 'staf_internal', 'magang', 'super_admin')
      then new.raw_app_meta_data ->> 'psa_role'
    else null
  end;

  select u.id into v_profile_id
  from public.users as u
  where u.id = new.id::text
     or lower(u.email) = lower(new.email)
  order by (u.id = new.id::text) desc
  limit 1;

  if v_profile_id is null then
    insert into public.users (id, name, email, phone, role, verified)
    values (new.id::text, v_name, lower(new.email), v_phone, coalesce(v_role, 'public'), new.email_confirmed_at is not null);
  else
    update public.users as u
    set id = new.id::text,
        name = v_name,
        email = lower(new.email),
        phone = coalesce(v_phone, u.phone),
        role = coalesce(v_role, u.role),
        verified = new.email_confirmed_at is not null
    where u.id = v_profile_id;
  end if;

  return new;
end;
$$;

revoke all on function public.sync_auth_user_profile() from public, anon, authenticated;

-- No new table, so no table GRANT/RLS additions required. Existing audit_logs/users RLS remains as configured.