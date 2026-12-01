-- Time-period attachment for staff tasks: every task is anchored to a start
-- date + due date window, and a reminder_state jsonb tracks which due-date
-- reminders (approaching / overdue) have already been issued so we don't spam
-- the notification bell.
alter table public.emis_staff_tasks
  add column if not exists start_date date;
alter table public.emis_staff_tasks
  add column if not exists reminder_state jsonb not null default '{}'::jsonb;

-- Index due_date so the approaching/overdue scan is cheap.
create index if not exists idx_emis_staff_tasks_due
  on public.emis_staff_tasks (due_date)
  where due_date is not null;

-- Allow an authenticated user to insert their OWN task-reminder notifications
-- (recipient = their staff binding). Existing read/update policies already
-- scope to the current staff; this closes the insert gap so the client-side
-- reminder hook can write approaching/overdue reminders without a service key.
drop policy if exists "Own notifications insert" on public.emis_notifications;
create policy "Own notifications insert" on public.emis_notifications
  for insert to authenticated
  with check (
    recipient_staff_id = public.emis_current_staff_id()
    and notification_type like 'task_%'
  );