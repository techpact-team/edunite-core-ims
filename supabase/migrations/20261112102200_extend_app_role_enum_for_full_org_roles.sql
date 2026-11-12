-- Edunite2Serve IMS — extend app_role enum with all organisational roles
-- required by the master workflow (platform, board, lead admin, line manager,
-- independent reviewer, grant owner, procurement, asset custodian, compliance, partner)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'platform_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'board';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'lead_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'line_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'independent_reviewer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'grant_owner';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'procurement_officer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'asset_custodian';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'compliance_officer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'partner';