import { Briefcase, Bell, UserRound, FileText } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Executive Lead Applications catalogue.
 *
 * Reflects the Executive Director's organizational-oversight responsibilities
 * only — no operational departmental processing (Finance, Procurement, HR
 * administration, MEAL collection) and no Audit & Compliance, which is not
 * authorized for the Executive Lead unless a separate executive compliance
 * view is explicitly provisioned.
 *
 * The Executive Lead's working surface is the six-section Executive Lead
 * Dashboard. Reporting-Hub review functionality is connected into that
 * dashboard's Reports & Submissions section rather than surfaced as a
 * separate tile, so the catalogue lists only the shared utility resources:
 *   1. Executive Dashboard — oversight, reports, tasks, escalations, org reports
 *   2. Notifications       — executive notifications centre
 *   3. My Profile          — personal profile / self-service
 *   4. Policies            — read-only shared organizational policies
 */
export const EXEC_APPS: LauncherModule[] = [
  {
    id: "executive-dashboard",
    label: "Executive Dashboard",
    icon: Briefcase,
    tile: "bg-brand-deepgreen text-white",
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
