import {
  LayoutDashboard,
  GraduationCap,
  Sparkles,
  Wrench,
  FileText,
  MessageSquare,
  MapPin,
  Compass,
  BarChart3,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Regional Field Trainer Dashboard Applications catalogue — the nine
 * applications spanning the Regional Field Trainer and National Coordinator
 * workflows:
 * 1. Overview  2. Training Sessions  3. Success Stories  4. Corrected Issues
 * 5. Coordinator Reports  6. Messages  7. Regional Assignments
 * 8. National Coordination  9. Regional Performance
 */
export type RftViewId =
  | "overview"
  | "training"
  | "stories"
  | "issues"
  | "reports"
  | "messages"
  | "assignments"
  | "coordination"
  | "performance";

export const RFT_APPS: LauncherModule[] = [
  {
    id: "rft-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "rft-training",
    label: "Training Sessions",
    icon: GraduationCap,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7ca1]",
  },
  {
    id: "rft-stories",
    label: "Success Stories",
    icon: Sparkles,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "rft-issues",
    label: "Corrective Actions",
    icon: Wrench,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "rft-reports",
    label: "Field Reports",
    icon: FileText,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
  {
    id: "rft-messages",
    label: "Messages",
    icon: MessageSquare,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
  {
    id: "rft-assignments",
    label: "Assignments",
    icon: MapPin,
    tile: "bg-[#0d9488] text-white hover:bg-[#0b7d74]",
  },
  {
    id: "rft-coordination",
    label: "Coordination",
    icon: Compass,
    tile: "bg-[#4f46e5] text-white hover:bg-[#4338ca]",
  },
  {
    id: "rft-performance",
    label: "Performance",
    icon: BarChart3,
    tile: "bg-[#0891b2] text-white hover:bg-[#0e7490]",
  },
];

/** Map an rft-* tab id to the dashboard's internal view id. */
export function rftViewFromTab(tab: string): RftViewId {
  const map: Record<string, RftViewId> = {
    "rft-overview": "overview",
    "rft-training": "training",
    "rft-stories": "stories",
    "rft-issues": "issues",
    "rft-reports": "reports",
    "rft-messages": "messages",
    "rft-assignments": "assignments",
    "rft-coordination": "coordination",
    "rft-performance": "performance",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function rftTabFromView(view: RftViewId): string {
  return `rft-${view}`;
}
