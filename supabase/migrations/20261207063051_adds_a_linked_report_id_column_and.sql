alter table public.emis_staff_tasks
  add column if not exists linked_report_id uuid references public.emis_operational_reports(id) on delete set null;

alter table public.emis_staff_tasks
  add column if not exists review_feedback text;