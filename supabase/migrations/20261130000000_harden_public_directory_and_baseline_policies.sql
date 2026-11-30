drop view if exists public.published_program_directory;

create view public.published_program_directory as
select id, partner_id, partner_name, title, category, summary, description,
  objectives, format, province, city, address, start_date, end_date, schedule,
  target_quota, enrolled_count, requirements, accessibility_info, deadline,
  proposal_status, published_status, image, created_at, execution_status,
  public_announcement
from public.programs
where proposal_status = 'approved' and published_status in ('published', 'closed');

grant select on public.published_program_directory to anon, authenticated, service_role;

drop view if exists public.public_program_status_history;

create view public.public_program_status_history as
select program_id, status, announcement as public_announcement, created_at
from public.program_status_history
where is_public = true;

grant select on public.public_program_status_history to anon, authenticated, service_role;

revoke all on public.program_status_history from anon;
revoke insert, update, delete on public.program_status_history from anon, authenticated;
grant select on public.program_status_history to authenticated, service_role;

drop policy if exists "Read public program status history or relevant roles" on public.program_status_history;

create policy "Read program status history or public events"
  on public.program_status_history for select to authenticated
  using (
    (is_public and public.is_public_program(program_id))
    or public.current_user_is_psa_admin()
    or exists (
      select 1 from public.programs p
      join public.partner_organizations o on o.id = p.partner_id
      where p.id = program_status_history.program_id and o.user_id = auth.uid()::text
    )
  );

revoke all on function public.current_user_is_psa_admin() from public;
revoke all on function public.current_user_is_psa_admin() from anon;
grant execute on function public.current_user_is_psa_admin() to authenticated;

drop policy if exists "Enable access for users" on public.users;
drop policy if exists "Enable access for volunteer profiles" on public.volunteer_profiles;
drop policy if exists "Enable access for partner organizations" on public.partner_organizations;
drop policy if exists "Enable access for partner documents" on public.partner_documents;
drop policy if exists "Enable access for programs" on public.programs;
drop policy if exists "Enable access for volunteer applications" on public.volunteer_applications;
drop policy if exists "Enable access for audit logs" on public.audit_logs;
drop policy if exists "Enable access for notifications" on public.notifications;
drop policy if exists "Public can view published programs" on public.programs;
drop policy if exists "Public can view approved partners" on public.partner_organizations;

revoke all on public.users, public.volunteer_profiles, public.partner_organizations,
  public.partner_documents, public.programs, public.volunteer_applications,
  public.audit_logs, public.notifications, public.program_status_history,
  public.program_reports, public.email_followup_logs, public.partnership_applications,
  public.partnership_application_documents, public.volunteer_registrations,
  public.follow_up_logs, public.banners from anon;
