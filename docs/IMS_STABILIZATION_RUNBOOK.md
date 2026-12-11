# EMIS integration stabilization — staging and rollout guide

**Status:** Draft implementation. Not production certified. No database migrations from this branch have been deployed.

## Shared repository / GoHighLevel AI Studio

GoHighLevel AI Studio reads and writes the main branch. Work only in the pull-request branch until the tests below pass. Never force-push main or merge a failing build. After any GHL change to main, reconcile the branch and rerun tests before merge. Review all schema migrations against actual staging data and backups.

## What this branch changes

- Stops the unauthenticated mail diagnostics endpoint from issuing real email and authentication links. Public health checks expose liveness only.
- Protects active staff/Super Admin identity, Executive decision transitions, independent field-verification actions, Operations management, Finance records and confidential MEAL information.
- Resolves centralized workflow actor identity through real staff-auth bindings; preserves forwarded attachments/lineage; rejects forged origin departments and unauthorized reviewers; records status transitions in a single database transaction.
- Adds field-data collection, assigned/published forms, private evidence paths and basic period-filtered MEAL summaries.
- Uses actual departmental directory values in Operations; sends in-app meeting notices rather than marking a timestamp alone.
- Records notification delivery attempts for both sender and recipient. Provider acceptance is **not** mailbox delivery.
- Prevents payment-confirmation tampering and transactions in locked Finance reporting periods.
- Corrects Executive metrics to show proper VLC scope and latest verified MEAL indicators; scope is explicitly labeled.
- Routes National Coordinators, Regional Trainers and Executive Assistants to separate roles; an unconfigured department membership defaults to ordinary Staff.

## Migration order — staging first

Apply against a **restored staging copy** with the repository's pre-existing Supabase migrations already applied, in this order:

1. supabase/migrations/20261211190000_ims_authorization_hardening.sql
2. supabase/migrations/20261211191000_ims_workflow_authority_and_audit.sql
3. supabase/migrations/20261211192000_ims_permissions_and_retention.sql
4. supabase/migrations/20261211193000_ims_notification_delivery_audit.sql
5. supabase/migrations/20261211194000_finance_period_integrity.sql
6. supabase/migrations/20261211195000_finance_cross_dept_integrity.sql
7. supabase/migrations/20261211196000_procurement_finance_links.sql

Before applying, inspect actual schema, active staff-role assignments, helper functions and RLS policy names. Back up **database plus private object storage**. The migrations intentionally restrict access. Ensure named roles exist before enabling them.

Do not run historical destructive reset migrations against production. Do not repair permissions by disabling RLS.

## Acceptance gates

### A. CI source checks

- Bun install with frozen lockfile.
- TypeScript noEmit compile.
- ESLint.
- Production build.
- Pure unit tests for workflow transitions and dashboard routing.
- GitHub Actions must report a passing check on the final PR head.

### B. Authorized-account access

Test separate real or staging accounts: Super Admin, Staff, Team Lead, Department Lead, Executive Director, Executive Assistant, HR Lead, CFO/Finance Lead, MEAL Lead, National Coordinator, Regional Field Trainer, and an unrelated employee.

The unauthorized account must NOT read MEAL beneficiaries/complaints, modify Finance payments, impersonate originating departments, verify field corrections, access Executive decisions, or submit another person's report.

### C. Critical reporting chain

- Configure a Staff -> Team Lead -> Department Lead -> Executive relationship in Super Admin.
- Verify that source-checked notifications have actual persisted record UUIDs and matching owner bindings; HR forms use a recent-response verification RPC.
- Staff submits a real report with a private storage attachment.
- Check the original persisted report, record reference and actual recipient inbox under the recipient's login.
- Sender and recipient each have a distinct in-app notification and email dispatch-attempt record.
- Recipient requests corrections; sender can see and resubmit; authorized reviewer finalizes.
- Changes and corrections remain in audit history after logout and login.
- Test Finance requisition VLC -> CFO -> ED -> CFO -> VLC and invoice/feedback separately.

### D. Field and MEAL

- MEAL Lead creates, assigns and publishes a questionnaire.
- Assigned collector signs in, submits real data and a private attachment.
- Authorized reviewer reads and reviews it; an unassigned account cannot.
- Latest indicator snapshots are distinguished from date-filtered activity counts.
- Trainer reports activity, story and corrected issue; National Coordinator (separate account) verifies correction; trainer cannot self-verify.

### E. Finance and operations

- CFO budget lines are currency-aware and year-bound; values with different currencies are NOT summed.
- Verify the restored database accepts `Under CFO Review`, ED decision and invoice statuses; inspect legacy statuses before validating the replacement CHECK constraint.
- Confirm unrelated staff cannot read any Finance requisitions simply through `work.read`, and only authorized CFO/ED accounts may update Finance-specific fields.
- Only authorized Finance Lead may confirm a processed payment with a payment reference.
- Confirmed payments cannot be edited; locked/closed financial periods block backdated changes.
- Operations Lead can manage assets/meetings; generic non-Operations coordinator cannot.
- Procurement Officer can manage requests, but not assets, contracts or confidential suppliers. Validate that every new procurement approval selects a real approved Finance budget, and every paid request has a confirmed Finance payment explicitly linked to that request.
- Finance Lead can link a payment request to an eligible procurement invoice; an unrelated confirmed payment cannot be reused for a different procurement.
- In-app meeting invitations are verified at recipient; email meeting invitations are **not** currently implemented.

### F. Security / credential exposure

- Mail diagnostic route returns HTTP 404 and does not generate authentication tokens.
- Check prior access logs for unexpected diagnostic endpoint use and reset-link exposure.
- Review tracked .env contents and Git history. If any secrets were committed, revoke and rotate them. Removing the file from HEAD alone does not remove earlier Git history exposure.
- Backups and restoration are independently tested.

## Automated unified-task deadline reminders

The new `/api/ims-reminders` endpoint and `.github/workflows/ims-reminders.yml`
provide scheduled reminders for the **existing unified-workflow tasks**, not all
legacy tasks. It runs at **06:00 CAT (04:00 UTC)** once the workflow is merged
into `main` and GitHub Actions schedules are enabled.

Before enabling in production:

1. Apply migration `20261211197000_scheduled_reminder_attempts.sql` in staging
   after all prior new migrations, verify the unique ledger and RLS, then deploy
   it only after a successful stage restore.
2. Configure a strong, randomly generated `IMS_REMINDER_SECRET` (at least 32
   characters) in **both** the application server environment and GitHub
   Actions repository secrets. Do not commit the secret.
3. Configure repository variable `IMS_APP_URL` with your deployed HTTPS
   application origin, for example `https://emis.edunite2serve.org`.
4. Verify an unauthenticated POST returns HTTP 401. Test one overdue
   `emis_workflow_tasks` record with a real assigned staff member and an
   operational reporting relationship. Confirm the assignee and configured
   supervisor each receive an inbox record and an email dispatch attempt.
5. Trigger the same job again; verify the unique ledger prevents duplicate
   reminders for the same recipient, task, reminder kind and calendar day.
6. A `sent` ledger status means an in-app notification was saved and the email
   provider accepted the message. It does **not** mean mailbox delivery.
7. This initial scheduler deliberately uses **at-most-once** daily dispatch,
   not a durable retry queue. A failed send remains recorded but will not be
   retried that day; an operator must examine the ledger. Add retry leasing,
   a provider webhook and an outbox before production SLA commitments.

The endpoint processes up to 10 assigned tasks per request. GitHub Actions
follows `nextCursor` until it reaches the end of the eligible tasks. Pages in
the same run share one due-date cutoff and CAT calendar date. The job has a
30-minute timeout. A same-day rerun skips dispatches already claimed in the
ledger and can continue through the remaining tasks.

## Remaining work / release blockers

This branch is an **initial security and reporting stabilization**, not full end-to-end completion of all departmental modules.

- Stage, validate and apply new Supabase migrations; regenerate database types after schema update.
- Verify sender AND recipient email delivery using real SMTP/provider logs and webhook statuses. Database "accepted" means provider accepted, not mailbox delivered.
- Cross-department, unified-workflow and meeting invitation notifications now attempt both channels and persist delivery-attempt audit rows. Complete deduplicated event outbox, retries and provider delivery webhooks before release.
- The central cross-department and Finance notification dispatcher currently persists in-app messages but does not yet provide durable two-party email delivery/retry guarantees. Treat email completeness as a release blocker.
- CI source-level contract tests do not execute Supabase SQL. Apply SQL to a staging restore, run authenticated RLS tests, and compare source schemas before approval.
- Add durable idempotent email outbox/retries, avoiding duplicate email on client or job retry.
- Audit all older React-only/local-state reporting forms and replace every reachable fake success path with canonical persisted records.
- Implement transactional Finance budget revisions, true line-item bank reconciliation, reliable payment and procurement associations and configurable FX rates.
- Complete period-specific MEAL indicator measurements, beneficiary follow-up, evaluation comparisons, secure collector access across roles and full impact report exports.
- Complete automatic overdue reminders with a verified scheduler and a deduplicating worker.
- Integrate the organization-wide Executive metrics beyond the existing VLC programme register; update labels as data coverage expands.
- Implement complete cross-department links (HR leave, Finance invoice, Procurement goods-received, VLC tasks, MEAL indicators, Field reports) and record-specific deep-link navigation.
- Add live multi-user integration tests for all routes and mobile viewport tests; do not claim production readiness before these pass.

**Release decision:** keep the pull request draft and keep GoHighLevel synchronized main untouched until all release-blocking gates have passed.
