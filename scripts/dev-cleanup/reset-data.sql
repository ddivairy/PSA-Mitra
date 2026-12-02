-- Salin berkas ini ke Supabase SQL Editor. Isi kept_email di editor, jangan simpan email asli ke repository.
-- kept_email harus email admin yang tetap dipertahankan di auth.users dan public.users.
-- confirm_text harus persis HAPUS-DATA-DEV; jika tidak, seluruh transaksi dibatalkan.

begin;

create temp table dev_cleanup_config (
  kept_email text not null,
  confirm_text text not null
) on commit drop;

insert into dev_cleanup_config (kept_email, confirm_text)
values ('', '');

do $$
declare
  v_kept_email text;
  v_confirm_text text;
  v_auth_count bigint;
  v_user_count bigint;
begin
  select trim(kept_email), confirm_text
  into v_kept_email, v_confirm_text
  from dev_cleanup_config;

  if v_confirm_text <> 'HAPUS-DATA-DEV' then
    raise exception 'Pembersihan dibatalkan: confirm_text harus persis HAPUS-DATA-DEV.';
  end if;

  if v_kept_email = '' then
    raise exception 'Pembersihan dibatalkan: kept_email belum diisi.';
  end if;

  select count(*)
  into v_auth_count
  from auth.users
  where lower(coalesce(email, '')) = lower(v_kept_email);

  select count(*)
  into v_user_count
  from public.users
  where lower(coalesce(email, '')) = lower(v_kept_email);

  if v_auth_count <> 1 then
    raise exception 'Pembersihan dibatalkan: kept_email harus tepat satu akun di auth.users.';
  end if;

  if v_user_count <> 1 then
    raise exception 'Pembersihan dibatalkan: kept_email harus tepat satu akun di public.users.';
  end if;
end
$$;

create temp table dev_cleanup_counts (
  fase text not null,
  nama_tabel text not null,
  jumlah bigint not null
) on commit drop;

do $$
declare
  t text;
begin
  foreach t in array array[
    'public.users',
    'public.volunteer_profiles',
    'public.partner_organizations',
    'public.partner_documents',
    'public.programs',
    'public.volunteer_applications',
    'public.audit_logs',
    'public.notifications',
    'public.email_followup_logs',
    'public.partnership_applications',
    'public.partnership_application_documents',
    'public.volunteer_registrations',
    'public.follow_up_logs',
    'public.program_status_history',
    'public.program_reports',
    'public.banners',
    'auth.users'
  ] loop
    execute format(
      'insert into dev_cleanup_counts (fase, nama_tabel, jumlah) select %L, %L, count(*) from %s',
      'sebelum',
      t,
      t
    );
  end loop;
end
$$;

delete from public.partnership_application_documents;
delete from public.program_reports;
delete from public.program_status_history;
delete from public.volunteer_applications;
delete from public.notifications;
delete from public.banners;
delete from public.partner_documents;
delete from public.programs;
delete from public.partnership_applications;
delete from public.email_followup_logs;
delete from public.follow_up_logs;
delete from public.volunteer_registrations;
delete from public.audit_logs;
delete from public.volunteer_profiles;

update public.users
set org_id = null
where org_id is not null;

delete from public.partner_organizations;

delete from public.users
where lower(coalesce(email, '')) <> lower((select trim(kept_email) from dev_cleanup_config));

delete from auth.users
where lower(coalesce(email, '')) <> lower((select trim(kept_email) from dev_cleanup_config));

do $$
declare
  t text;
begin
  foreach t in array array[
    'public.users',
    'public.volunteer_profiles',
    'public.partner_organizations',
    'public.partner_documents',
    'public.programs',
    'public.volunteer_applications',
    'public.audit_logs',
    'public.notifications',
    'public.email_followup_logs',
    'public.partnership_applications',
    'public.partnership_application_documents',
    'public.volunteer_registrations',
    'public.follow_up_logs',
    'public.program_status_history',
    'public.program_reports',
    'public.banners',
    'auth.users'
  ] loop
    execute format(
      'insert into dev_cleanup_counts (fase, nama_tabel, jumlah) select %L, %L, count(*) from %s',
      'sesudah',
      t,
      t
    );
  end loop;
end
$$;

select
  'hitung' as bagian,
  fase,
  nama_tabel,
  null::text as email,
  null::text as role,
  jumlah
from dev_cleanup_counts

union all

select
  'user_tersisa' as bagian,
  ''::text as fase,
  'public.users'::text as nama_tabel,
  email,
  role::text as role,
  null::bigint as jumlah
from public.users

order by bagian, fase, nama_tabel;

commit;
