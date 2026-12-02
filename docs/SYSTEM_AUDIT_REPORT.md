# EMIS — System Audit Report (Deliverable D01)

**Date:** 2026-12-02  
**Organization:** Edunite2Serve  
**Repository:** `edunite2serve/edunite-core-ims`

---

## 1. Baseline Build & Tooling Status

- **TypeScript (`tsc.exe --noEmit`)**: Failed initially with `TS2339: Property 'switchUser' does not exist on type 'IMSContextType'` in `src/lib/components/AuthSync.tsx:133` after commit `7938a55` replaced `switchUser` with `setSessionUser` in `src/lib/ims-context.tsx`. Fixed during Phase 1 -> `tsc.exe --noEmit` exits `0`.
- **Vite Production Build (`npm run build`)**: Client and SSR bundles build cleanly (`BUILD_EXIT=0`).
- **ESLint (`eslint.exe src`)**: Flagged Windows CRLF (`prettier/prettier`) across untouched files plus 262 `@typescript-eslint/no-explicit-any` / `no-empty` errors.

---

## 2. Architecture & Data Integration Findings

### A. Disconnected Silos vs. Shared Supabase Database
The codebase contains two generations of modules:
1. **Database-backed modules (Supabase RPCs & tables)**:
   - `StaffDashboard` (`StaffOverview`, `StaffAttendanceTab`, `StaffScopeOfWorkTab`, `StaffMyTasksTab`, `StaffLeaveTab`)
   - `VlcLeadDashboard`, `MEALLeadDashboard`, `ExecutiveDepartmentDashboard`, `PersonalAssistantDashboard`
   - `ReportingHub`, `OperationalReporting`, `LeadInboxView`, `DepartmentalPerformance`, `CrossDepartmentCoordination`
   - `SuperAdminDashboard`, `HRAttendanceAdminPanel`, `QrManagementPanel`, `HRWorkspace`
2. **Legacy browser-`localStorage` (`useIMS`) modules**:
   - `HRModule`, `HROverviewTab`, `HRStaffRoster`, `HRCustomizer`, `EmployeeSelfService`, `FinanceDashboard`, `MEALModule`, `OperationsModule`, `MyTasksView`, `GovernanceAndReports`, `ExecutiveDecisionPanels`, `ExecutiveDashboard`, `AdminSettingsModule`.
   - Because `INITIAL_USERS` and seeded arrays were emptied in `src/lib/ims-store.ts`, browser-local dashboards operate in single-browser silos rather than reading and writing the shared EMIS Postgres database (`emis_financial_requests`, `emis_programme_activities`, `emis_meal_checks`, `emis_enterprise_requests`, `emis_applications`, `emis_work_items`, `policies`, `policy_acknowledgements`, `emis_hr.*`).

### B. Identity, Seeding & Hardcoded Data Defects
- `src/lib/components/AuthSync.tsx`: Still searched `state.users` (which is empty) and called removed `switchUser`, while `recordLoginAudit` indexed `state.users[0]!`. Must build `UserAccount` directly from `resolveMyRole()` + Supabase auth user via `setSessionUser`.
- `src/lib/components/staff/use-staff-tasks.ts`: `seedInitialTasksIfEmpty()` inserts 4 fictional starter tasks (`starter-1`..`starter-4`) into UI state and `emis_staff_tasks` whenever a user has zero tasks.
- Hardcoded fallback names/identities/counts found in:
  - `src/lib/superadmin.functions.ts` (`"Kumvana"` / `"Lusungu"` fallback)
  - `src/lib/superadmin-setup.functions.ts` (`"Lusungu"` fallback name)
  - `src/lib/superadmin-org.functions.ts` (line 1189 hardcoded `"D01"`)
  - `src/lib/bootstrap-superadmin.server.ts` (hardcoded `"yohanechepe@gmail.com"` fallback)
  - `src/lib/components/GovernanceAndReports.tsx` (`"E2S-001"` / `"Dr. Miriam Mwangi"`)
  - `src/lib/components/superadmin/SuperAdminDashboard.tsx` (`"33 entries across 8 departments"` static string)
  - `src/lib/components/EMISWorkflowsDashboard.tsx` & `src/lib/data/emis-roster.ts` (static 33-person roster instead of live DB staff)
  - `src/lib/components/workflow/grants/DisbursementsAndPartnerPortalTab.tsx` (`"Nkhoma Community Health Action"` hardcoded label)

### C. Workflow & SQL Schema Defects
1. **HR Workspace Regression (`supabase/migrations/20261125060003` & `20261125060308`)**: Overwrote `emis_hr_workspace()` and `emis_hr_save()` with unpermissioned stubs (`false AS managed`, empty arrays for `documents`, `activities`, `forms`, `responses`, `balances`), removing HR permission checks and Creator != Approver enforcement, while `StaffVerification.tsx` still gates `HRWorkspace` behind AAL2 2FA.
2. **PA Consolidation SQL Bug (`20261202073000_add_exr_create_action_for_pa_consolidated.sql:225`)**: Queries `public.emis_staff s where s.id = me` instead of `s.staff_id = me`.
3. **Residual AAL2 Locks (`20261118063954`–`20261118065517`)**: `20261124195241` removed AAL2 checks from RLS policies and attendance/leave triggers, but left AAL2 checks inside `emis_guard_financial_request`, `emis_record_financial_action`, `emis_work_items` RPCs, `emis_applications`, `emis_enterprise_requests`, `emis_meal_checks`, and `storage.objects` (`emis-evidence`).
4. **Cross-Department Sync Bug (`CrossDepartmentCoordination.tsx` + `20261201081751`)**: Frontend queries `emis_departments(id, name, code)` and `originating_department_id` while schema uses `code` and `originating_department_code`; SQL RLS checks `s.staff_id = auth.uid()::text` instead of `public.emis_current_staff_id()`.
5. **`StaffOverview.tsx:148`**: Hardcodes `pendingTasks: 0` instead of querying `emis_staff_tasks` and `emis_executive_actions`.
6. **Health Check Endpoint Missing**: `SystemMaintenanceTab.tsx` calls `/api/health-check`, which does not exist in `src/routes/api/`.

---

## 3. Navigation, Launcher & UI/UX Findings

- **Application Launcher Dark Mode Bug (`Navigation.tsx:406-464`)**: Forces `bg-[#0d1117] text-white border-zinc-800` when `isStaffDashboard` is true, even in light mode.
- **Work Plans Label (`staff-apps.ts`, `StaffOverview.tsx`, `StaffScopeOfWorkTab.tsx`)**: Displays `"Scope of Work & Plans"` instead of `"Work Plans"` and lacks streamlined return/resubmit progress clarity.
- **Double HR Rendering (`AppShell.tsx:263-283`)**: Renders `<HRModule />` alongside duplicate `<HRAttendanceSection />` / `<HRStaffRoster />` and leaves unguarded tabs accessible by direct state mutation.
- **No URL State Sync (`AppShell.tsx`)**: Active application and sub-tab are stored in React `useState`, breaking browser refresh and back/forward navigation.
- **Role Surface Excesses**: `exec-apps.ts` includes local-only Finance/Procurement/Personnel panels (`ExecutiveDecisionPanels.tsx`) reading empty local arrays; `launcher-modules.ts` exposes legacy Finance/Operations/Approval tiles broadly; verbose instructional/security text appears inside UI headers.

---

## 4. Security Findings (Critical / High)

1. **`repairSuperAdminPrivilegesFn` (`superadmin-setup.functions.ts:262-316`)**: Protected only by `requireSupabaseAuth`; any signed-in staff user can call it to assign themselves `super_admin` and `system.super_admin.access`.
2. **Unauthenticated/Unscoped Server Functions**:
   - All 13 exports in `src/lib/superadmin-org.functions.ts` lack `.middleware([requireSuperAdmin])`.
   - `listEmisRecords`, `saveEmisRecord`, `voidEmisRecord` (`src/lib/emis-workflow.functions.ts`) use `supabaseAdmin` without `requireSupabaseAuth`.
   - `notifyStaffSubmissionFn` (`src/lib/staff-submission-notifications.functions.ts`) lacks `requireSupabaseAuth` and trusts client-supplied `staffId`.
   - `saveQrLocationFn` / `revokeQrLocationFn` (`src/lib/qr-attendance.functions.ts`) require only `requireSupabaseAuth`, not HR/Super Admin permission.
   - `sendMailFn`, `sendInvitationEmailFn`, `sendPasswordResetEmailFn`, `sendNotificationEmailFn`, `sendPasswordChangedEmailFn` lack auth/role middleware.
3. **`emis_staff_tasks` RLS (`20261201102959`)**: Allows rows matching `user_id IS NULL` and lacks strict insert `WITH CHECK`.
4. **Hardcoded Comment Author (`vlc-lead/CommentDrawer.tsx`)**: Needs authenticated staff identity rather than hardcoded `"VLC Lead"`.
