-- Perbaikan alur program, relawan, dan mitra.
-- Hanya menambah kolom, fungsi, dan trigger. Tidak ada tabel atau data yang dihapus.
-- Diterapkan manual oleh pemilik repository.

-- 1. Riwayat proposal. API mitra sudah menulis kolom ini, tetapi kolomnya belum pernah dibuat.
alter table public.programs
  add column if not exists history jsonb not null default '[]'::jsonb;

-- 2. Perubahan data penting organisasi yang menunggu keputusan admin.
alter table public.partner_organizations
  add column if not exists pending_changes jsonb;

-- 3. Kuota: pendaftar yang ditolak atau mundur tidak lagi memakan kuota.
-- Pendaftaran baru tetap dihitung oleh submit_public_program_application.
create or replace function public.sync_program_enrolled_count()
returns trigger
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
begin
  -- Kunci program lebih dulu agar hitungan tidak bertabrakan dengan pendaftaran baru.
  perform 1 from public.programs p where p.id = old.program_id for update;
  update public.programs p
  set enrolled_count = (
    select count(*) from public.volunteer_applications a
    where a.program_id = old.program_id and a.status not in ('rejected', 'withdrawn')
  )
  where p.id = old.program_id;
  return null;
end;
$$;
revoke all on function public.sync_program_enrolled_count() from public, anon, authenticated;

drop trigger if exists on_volunteer_application_status_change on public.volunteer_applications;
create trigger on_volunteer_application_status_change
  after update of status on public.volunteer_applications
  for each row when (old.status is distinct from new.status)
  execute function public.sync_program_enrolled_count();

drop trigger if exists on_volunteer_application_deleted on public.volunteer_applications;
create trigger on_volunteer_application_deleted
  after delete on public.volunteer_applications
  for each row execute function public.sync_program_enrolled_count();

-- Samakan hitungan program yang sudah ada.
update public.programs p
set enrolled_count = c.total
from (
  select q.id, count(a.id) filter (where a.status not in ('rejected', 'withdrawn'))::integer as total
  from public.programs q left join public.volunteer_applications a on a.program_id = q.id
  group by q.id
) c
where c.id = p.id and p.enrolled_count is distinct from c.total;

-- 4. Penyelesaian program: laporan yang diminta revisi tidak lagi mengunci program
-- bila laporan yang lebih baru sudah disetujui. Program final tidak bisa diubah lagi.
create or replace function public.finalize_program_execution(
  p_program_id text, p_status text, p_notes text, p_user_id text, p_actor_name text
)
returns public.programs
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  v_program public.programs%rowtype;
  v_updated public.programs%rowtype;
begin
  select * into v_program from public.programs p where p.id = p_program_id for update;
  if not found or v_program.proposal_status <> 'approved' or v_program.published_status not in ('published', 'closed') then
    raise exception using errcode = 'P0001', message = 'program_unavailable';
  end if;
  if p_status not in ('completed', 'canceled') then
    raise exception using errcode = 'P0001', message = 'invalid_final_status';
  end if;
  if v_program.execution_status in ('completed', 'canceled') then
    raise exception using errcode = 'P0001', message = 'program_is_final';
  end if;
  if p_status = 'completed' then
    if v_program.execution_status <> 'pending_completion'
      or not exists (select 1 from public.program_reports r where r.program_id = p_program_id and r.status = 'approved')
      or exists (select 1 from public.program_reports r where r.program_id = p_program_id and r.status = 'submitted')
      or exists (
        select 1 from public.program_reports r
        where r.program_id = p_program_id and r.status = 'revision_required'
          and not exists (
            select 1 from public.program_reports newer
            where newer.program_id = p_program_id and newer.status = 'approved' and newer.created_at > r.created_at
          )
      ) then
      raise exception using errcode = 'P0001', message = 'reports_not_complete';
    end if;
  elsif length(trim(coalesce(p_notes, ''))) = 0 then
    raise exception using errcode = 'P0001', message = 'cancellation_note_required';
  end if;
  update public.programs set execution_status = p_status,
    public_announcement = nullif(trim(p_notes), '')
  where id = p_program_id returning * into v_updated;
  insert into public.program_status_history (program_id, status, announcement, is_public, actor_id, actor_role)
  values (p_program_id, p_status, nullif(trim(p_notes), ''), true, p_user_id, 'admin');
  insert into public.audit_logs (id, actor_name, actor_role, action, entity_type, entity_id, details)
  values (gen_random_uuid()::text, p_actor_name, 'admin', 'PROGRAM_' || upper(p_status), 'program', p_program_id,
    'Status pelaksanaan dikonfirmasi menjadi ' || p_status || '. Catatan: ' || coalesce(nullif(trim(p_notes), ''), '-'));
  return v_updated;
end;
$$;
revoke all on function public.finalize_program_execution(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.finalize_program_execution(text,text,text,text,text) to service_role;

-- 5. Kirim ulang profil organisasi: id pengajuan bertipe uuid, sebelumnya dibaca sebagai text sehingga selalu gagal.
create or replace function public.resubmit_partner_application(p_partner_id text, p_user_id text)
returns void
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  v_org public.partner_organizations%rowtype;
  v_application_id uuid;
begin
  select * into v_org
  from public.partner_organizations
  where id = p_partner_id and user_id = p_user_id
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'partner_not_found';
  end if;
  if v_org.status <> 'revision_required' then
    raise exception using errcode = 'P0001', message = 'revision_not_requested';
  end if;

  select id into v_application_id
  from public.partnership_applications
  where partner_id = p_partner_id
  order by created_at desc
  limit 1
  for update;
  if v_application_id is null then
    raise exception using errcode = 'P0001', message = 'application_not_found';
  end if;

  update public.partner_organizations
  set status = 'submitted', review_notes = null,
      history = coalesce(history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'status', 'submitted', 'date', now(), 'actor', v_org.pic_name,
        'note', 'Mitra mengirim perbaikan profil.'
      ))
  where id = p_partner_id;
  update public.partnership_applications
  set status = 'submitted', review_notes = null, updated_at = now()
  where id = v_application_id;
  insert into public.audit_logs (id, actor_name, actor_role, action, entity_type, entity_id, details)
  values (gen_random_uuid()::text, v_org.pic_name, 'partner', 'PARTNER_PROFILE_RESUBMITTED',
    'partnership', p_partner_id, 'Mitra mengirim perbaikan profil untuk ditinjau admin.');
end;
$$;
revoke all on function public.resubmit_partner_application(text,text) from public, anon, authenticated;
grant execute on function public.resubmit_partner_application(text,text) to service_role;

-- 6. Keputusan admin atas perubahan data penting organisasi, dalam satu transaksi.
create or replace function public.review_partner_changes(
  p_partner_id text, p_approve boolean, p_expected jsonb, p_notes text, p_actor_id text, p_actor_name text
)
returns public.partner_organizations
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  v_org public.partner_organizations%rowtype;
  v_changes jsonb;
begin
  select * into v_org from public.partner_organizations o where o.id = p_partner_id for update;
  if not found or v_org.pending_changes is null then
    raise exception using errcode = 'P0001', message = 'no_pending_changes';
  end if;
  -- Admin hanya memutuskan isi yang benar-benar dilihatnya.
  if v_org.pending_changes is distinct from p_expected then
    raise exception using errcode = 'P0001', message = 'changes_outdated';
  end if;
  v_changes := v_org.pending_changes;

  if p_approve then
    update public.partner_organizations o set
      name = coalesce(nullif(trim(v_changes ->> 'name'), ''), o.name),
      sector = coalesce(nullif(trim(v_changes ->> 'sector'), ''), o.sector),
      address = coalesce(nullif(trim(v_changes ->> 'address'), ''), o.address),
      pic_name = coalesce(nullif(trim(v_changes ->> 'pic_name'), ''), o.pic_name),
      pic_role = coalesce(nullif(trim(v_changes ->> 'pic_role'), ''), o.pic_role),
      pic_phone = coalesce(nullif(trim(v_changes ->> 'pic_phone'), ''), o.pic_phone)
    where o.id = p_partner_id returning * into v_org;
    update public.programs p set partner_name = v_org.name
    where p.partner_id = p_partner_id and p.partner_name is distinct from v_org.name;
  end if;

  update public.partner_organizations o set
    pending_changes = null,
    review_notes = nullif(trim(p_notes), ''),
    history = coalesce(o.history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'timestamp', now(), 'actor', 'Admin PSA',
      'action', case when p_approve then 'Perubahan Data Disetujui' else 'Perubahan Data Ditolak' end,
      'details', (select string_agg(k, ', ') from jsonb_object_keys(v_changes) k)
    ))
  where o.id = p_partner_id returning * into v_org;

  -- Log hanya memuat nama kolom, bukan isi data pribadi.
  insert into public.audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details)
  values (gen_random_uuid()::text, p_actor_id, p_actor_name, 'admin',
    case when p_approve then 'PARTNER_CHANGES_APPROVED' else 'PARTNER_CHANGES_REJECTED' end,
    'partnership', p_partner_id,
    'Permintaan perubahan data mitra: ' || (select string_agg(k, ', ') from jsonb_object_keys(v_changes) k) || '.');
  return v_org;
end;
$$;
revoke all on function public.review_partner_changes(text,boolean,jsonb,text,text,text) from public, anon, authenticated;
grant execute on function public.review_partner_changes(text,boolean,jsonb,text,text,text) to service_role;

notify pgrst, 'reload schema';
