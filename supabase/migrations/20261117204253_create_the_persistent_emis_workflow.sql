create table if not exists public.emis_workflow_records (
  id uuid primary key default gen_random_uuid(),
  reference text not null,
  record_type text not null check (record_type in ('W01','W02','W03','W04','W05','W06','W07')),
  status text not null default 'Open',
  payload jsonb not null default '{}'::jsonb,
  created_by_staff_id text,
  created_by_name text,
  current_assignee_staff_id text,
  current_assignee_name text,
  is_voided boolean not null default false,
  void_reason text,
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists emis_workflow_records_type_idx on public.emis_workflow_records (record_type);
create index if not exists emis_workflow_records_status_idx on public.emis_workflow_records (status);
create index if not exists emis_workflow_records_voided_idx on public.emis_workflow_records (is_voided);
create unique index if not exists emis_workflow_records_reference_key on public.emis_workflow_records (reference) where (is_voided = false);

alter table public.emis_workflow_records enable row level security;

create policy "Service role full access to emis workflow records"
  on public.emis_workflow_records
  for all
  to service_role
  using (true)
  with check (true);

revoke all on public.emis_workflow_records from anon, authenticated;
grant all on public.emis_workflow_records to service_role;