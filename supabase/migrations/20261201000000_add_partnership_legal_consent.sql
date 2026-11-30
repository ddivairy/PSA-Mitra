alter table public.partnership_applications
  add column if not exists privacy_consent_at timestamptz,
  add column if not exists legal_version text;

grant select, insert, update, delete on public.partnership_applications to service_role;
