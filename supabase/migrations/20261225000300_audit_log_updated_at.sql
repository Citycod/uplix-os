-- M7: keep the audit log table aligned with the workspace table convention.
alter table public.audit_logs
  add column updated_at timestamptz not null default now();
