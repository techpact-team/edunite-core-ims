import { Briefcase, Network, ShieldCheck, Bell, UserRound, FileText } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Executive Lead Applications catalogue for the cube launcher.
 * Displayed when the user is the Executive Director / Executive Lead.
 *
 * Reflects organizational oversight responsibilities only — no operational
 * departmental processing (Finance, Procurement, HR administration, MEAL
 * collection, etc.) which remain in their own authorized dashboards.
 *
 * The six applications mirror the Executive Lead Dashboard's purpose:
 *   1. Executive Dashboard  — oversight, reports, tasks, escalations, org reports
 *   2. Reporting Hub       — submit/review operational & executive reports
 *   3. Audit & Compliance  — review governance and audit activity
 *   4. Notifications       — executive notifications centre
 *   5. My Profile          — personal profile / self-service
 *   6. Policies            — read-only organizational policies
 */
export const EXEC_APPS: LauncherModule[] = [
  {
    id: "executive-dashboard",
    label: "Executive Dashboard",
    icon: Briefcase,
    tile: "bg-brand-deepgreen text-white",
  },
  {
    id: "reporting",
    label: "Reporting Hub",
    icon: Network,
    tile: "bg-brand-sky text-white",
  },
  {
    id: "audit-logs",
    label: "Audit & Compliance",
    icon: ShieldCheck,
    tile: "bg-brand-magenta text-white",
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
    tile: "bg-brand-orange text-white",
  },
  {
    id: "self-service",
    label: "My Profile",
    icon: UserRound,
    tile: "bg-brand-green text-white",
  },
  {
    id: "policies",
    label: "Policies",
    icon: FileText,
    tile: "bg-brand-gold text-white",
  },
];
