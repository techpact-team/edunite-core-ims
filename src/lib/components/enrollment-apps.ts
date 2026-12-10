import { LayoutDashboard, UserPlus, GraduationCap, Briefcase } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Enrollment & Recruitment Dashboard applications.
 * 1. Overview  2. Enrollment  3. Learners  4. Recruitment
 */
export type EnrollmentViewId = "overview" | "enrollment" | "learners" | "recruitment";

export const ENROLLMENT_APPS: LauncherModule[] = [
  {
    id: "enr-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "enr-enrollment",
    label: "Enrollment",
    icon: UserPlus,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7aa0]",
  },
  {
    id: "enr-learners",
    label: "Learners",
    icon: GraduationCap,
    tile: "bg-[#6366f1] text-white hover:bg-[#4f5bd5]",
  },
  {
    id: "enr-recruitment",
    label: "Recruitment",
    icon: Briefcase,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
];

/** Map an enr-* tab id to the dashboard's internal view id. */
export function enrollmentViewFromTab(tab: string): EnrollmentViewId {
  const map: Record<string, EnrollmentViewId> = {
    "enr-overview": "overview",
    "enr-enrollment": "enrollment",
    "enr-learners": "learners",
    "enr-recruitment": "recruitment",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function enrollmentTabFromView(view: EnrollmentViewId): string {
  return `enr-${view}`;
}
