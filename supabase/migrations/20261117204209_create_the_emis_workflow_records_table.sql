-- EMIS workflow records table (W01–W07 shared work records)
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
  updated_at timestamptz not null default now(),
  unique (reference)
);

create index if not exists emis_workflow_records_type_idx on public.emis_workflow_records (record_type);
create index if not exists emis_workflow_records_status_idx on public.emis_workflow_records (status);
create index if not exists emis_workflow_records_assignee_idx on public.emis_workflow_records (current_assignee_staff_id);
create index if not exists emis_workflow_records_voided_idx on public.emis_workflow_records (is_voided);

alter table public.emis_workflow_records enable row level security;

drop policy if exists "emis_workflow_records_read_authenticated" on public.emis_workflow_records;
create policy "emis_workflow_records_read_authenticated"
  on public.emis_workflow_records for select
  to authenticated
  using (true);

drop policy if exists "emis_workflow_records_write_authenticated" on public.emis_workflow_records;
create policy "emis_workflow_records_write_authenticated"
  on public.emis_workflow_records for insert
  to authenticated
  with check (true);

drop policy if exists "emis_workflow_records_update_authenticated" on public.emis_workflow_records;
create policy "emis_workflow_records_update_authenticated"
  on public.emis_workflow_records for update
  to authenticated
  using (true)
  with check (true);

grant select, insert, update, delete on public.emis_workflow_records to authenticated;
grant all on public.emis_workflow_records to service_role;

-- Seed the initial sample EMIS records (W01–W05, W07) from the blueprint
insert into public.emis_workflow_records (reference, record_type, status, payload, created_by_staff_id, created_by_name, current_assignee_staff_id, current_assignee_name, created_at, updated_at)
values
  ('VLC-LRN-2026-001','W01','Open', jsonb_build_object(
    'workflow','W01','applicantName','Thokozani Phiri','applicantPhone','+265 991 234 567',
    'courseRequested','FARM STEW Community Wellness & Nutrition','intakeCohort','Cohort 2026-B',
    'enrollmentStatus','Application Captured','onboardingChecklistDone',false,
    'engagementMentorStaffId','D27','departmentCode','vlc',
    'mealVerified',false,
    'history', jsonb_build_array(jsonb_build_object('timestamp','2026-04-10T08:30:00Z','staffId','D28','staffName','Bridget Chibambo','action','Application captured from online enquiry form'))
  ), 'D28','Bridget Chibambo','D28','Bridget Chibambo','2026-04-10T08:30:00Z','2026-04-10T08:30:00Z'),
  ('VLC-LRN-2026-002','W01','In Progress', jsonb_build_object(
    'workflow','W01','applicantName','Madalitso Banda','applicantPhone','+265 888 765 432',
    'courseRequested','Sustainable Kitchen Gardening','intakeCohort','Cohort 2026-B',
    'enrollmentStatus','Admitted','onboardingChecklistDone',true,
    'engagementMentorStaffId','D27','departmentCode','vlc','mealVerified',false,
    'lastContactDate','2026-04-09','lastContactNotes','Welcome call completed. Orientation module link sent.',
    'history', jsonb_build_array(
      jsonb_build_object('timestamp','2026-04-08T10:15:00Z','staffId','D28','staffName','Bridget Chibambo','action','Application captured & verified'),
      jsonb_build_object('timestamp','2026-04-09T11:00:00Z','staffId','D30','staffName','John Chepe','action','Enrollment pipeline approved for Cohort 2026-B'),
      jsonb_build_object('timestamp','2026-04-09T14:00:00Z','staffId','D26','staffName','Jane Meja','action','Assigned to Moses Supuni for onboarding engagement')
    )
  ), 'D28','Bridget Chibambo','D27','Moses Supuni','2026-04-08T10:15:00Z','2026-04-09T14:00:00Z'),
  ('FS-ACT-2026-012','W02','In Progress', jsonb_build_object(
    'workflow','W02','region','Central Region','communityName','Mchinji Boma / Mkanda Cluster',
    'activityType','Nutrition Training','scheduledDate','2026-04-12',
    'trainerStaffId','D12','trainerName','Peter Kaniye',
    'departmentCode','farmstew','dataQueryStatus','Clean','mealVerified',false,
    'history', jsonb_build_array(jsonb_build_object('timestamp','2026-04-06T09:00:00Z','staffId','D12','staffName','Peter Kaniye','action','Regional activity scheduled for Mchinji cluster'))
  ), 'D12','Peter Kaniye','D12','Peter Kaniye','2026-04-06T09:00:00Z','2026-04-08T16:00:00Z'),
  ('FS-ACT-2026-011','W02','Submitted for Review', jsonb_build_object(
    'workflow','W02','region','Northern Region','communityName','Mzimba South / Ekwendeni',
    'activityType','Tier 3 Household Certification','scheduledDate','2026-04-05','deliveredDate','2026-04-05',
    'attendeesCount',42,'trainerStaffId','D13','trainerName','Dr. Mwale',
    'departmentCode','farmstew','dataQueryStatus','Clean','mealVerified',true,
    'evidenceRef','ATTENDANCE_SHEET_EKWENDENI_APR26.pdf',
    'history', jsonb_build_array(
      jsonb_build_object('timestamp','2026-04-05T17:00:00Z','staffId','D13','staffName','Dr. Mwale','action','Activity completed with 42 households certified'),
      jsonb_build_object('timestamp','2026-04-07T11:00:00Z','staffId','D15','staffName','Mollen Sinthani','action','FARM STEW dataset checked and verified without errors'),
      jsonb_build_object('timestamp','2026-04-07T14:30:00Z','staffId','D19','staffName','Harry Soko','action','MEAL review complete: dataset logged in Q2 indicators')
    )
  ), 'D13','Dr. Mwale','D15','Mollen Sinthani','2026-04-04T11:00:00Z','2026-04-07T14:30:00Z'),
  ('MEDIA-POD-2026-004','W03','Submitted for Review', jsonb_build_object(
    'workflow','W03','title','Episode 14: Wholeness in Malawian Kitchen Gardens','episodeNumber','14',
    'contentType','Podcast Episode','briefLeadStaffId','D18',
    'scriptDraftUrl','BRIEF_EPISODE_14_FINAL.docx',
    'linkedDesignTicketId','w03-des-001','linkedTranslationTicketId','w03-trans-001',
    'targetLanguages', jsonb_build_array('Chichewa','Tumbuka'),
    'publicationStatus','In Review',
    'departmentCode','farmstew',
    'history', jsonb_build_array(jsonb_build_object('timestamp','2026-04-02T10:00:00Z','staffId','D18','staffName','Emmanuel Mkombezi','action','Draft episode brief and script submitted'))
  ), 'D18','Emmanuel Mkombezi','D30','John Chepe','2026-04-02T10:00:00Z','2026-04-08T15:20:00Z'),
  ('ENT-AFR-2026-008','W04','In Progress', jsonb_build_object(
    'workflow','W04','customerName','Chitukuko Community Day Secondary School',
    'customerContact','Head Teacher - +265 999 444 321',
    'productType','Afripads Menstrual Kit','quantity',120,
    'deliveryLocation','Salima District Education Zone',
    'fulfilmentStatus','Stock Verified','financialStatus','Invoiced',
    'departmentCode','enterprise',
    'history', jsonb_build_array(
      jsonb_build_object('timestamp','2026-04-07T08:45:00Z','staffId','D10','staffName','Chrissy Gondwe','action','Order request captured and verified with school'),
      jsonb_build_object('timestamp','2026-04-08T10:00:00Z','staffId','D09','staffName','Arnold Banda','action','Afripads inventory confirmed in central stock'),
      jsonb_build_object('timestamp','2026-04-09T11:15:00Z','staffId','D08','staffName','Wezie Basikolo','action','Dispatched coordination assigned to courier driver')
    )
  ), 'D10','Chrissy Gondwe','D08','Wezie Basikolo','2026-04-07T08:45:00Z','2026-04-09T11:15:00Z'),
  ('E2S-F01-2026-041','W05','In Progress', jsonb_build_object(
    'workflow','W05','formCode','F01','amount',185000,'currency','MWK',
    'purpose','Stationery & Training Materials for Central Region Workshop',
    'budgetLine','7210 - Community Workshop Logistics',
    'requesterStaffId','D12','requesterName','Peter Kaniye',
    'departmentEndorsementStatus','Endorsed','financeCompletenessStatus','Documents Complete',
    'financeReviewStatus','Reviewed & Compliant','finalApprovalStatus','Approved',
    'paymentExecutionStatus','Voucher F02 Prepared',
    'departmentCode','farmstew',
    'history', jsonb_build_array(
      jsonb_build_object('timestamp','2026-04-06T14:00:00Z','staffId','D12','staffName','Peter Kaniye','action','Submitted F01 Financial Request with 3 quotes attached'),
      jsonb_build_object('timestamp','2026-04-07T09:30:00Z','staffId','D11','staffName','Bertha Malonda','action','Department Lead endorsed against Central training workplan'),
      jsonb_build_object('timestamp','2026-04-08T11:00:00Z','staffId','D05','staffName','Alex Kamwendo','action','Invoices verified & completeness confirmed'),
      jsonb_build_object('timestamp','2026-04-09T14:15:00Z','staffId','D04','staffName','Yankho Chimala','action','Finance Lead review completed: budget line has sufficient headroom')
    )
  ), 'D12','Peter Kaniye','D05','Alex Kamwendo','2026-04-06T14:00:00Z','2026-04-09T16:00:00Z'),
  ('GH-ACT-2026-003','W07','In Progress', jsonb_build_object(
    'workflow','W07','communityLocation','Dowa District / Dzaleka Community',
    'activityTitle','Emergency Relief & Nutrition Distribution',
    'scheduledDate','2026-04-14','beneficiariesTargeted',85,
    'resourceNeedsSummary','Transport logistics and dry ration kits coordination',
    'mealVerified',false,'departmentCode','givehope',
    'history', jsonb_build_array(jsonb_build_object('timestamp','2026-04-07T09:00:00Z','staffId','D33','staffName','Moses Chikopa','action','Give-Hope activity registered with local community committee'))
  ), 'D33','Moses Chikopa','D33','Moses Chikopa','2026-04-07T09:00:00Z','2026-04-08T12:00:00Z')
on conflict (reference) do nothing;