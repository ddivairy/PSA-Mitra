-- The audit_logs table already exists; add actor identity linkage.
alter table public.audit_logs
  add column if not exists actor_id text;

create index if not exists idx_audit_logs_actor_id
  on public.audit_logs(actor_id);

update public.audit_logs as a
set actor_id = u.id
from public.users as u
where a.actor_id is null
  and lower(a.actor_name) = lower(u.email);
