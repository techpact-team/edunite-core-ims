import {
  LayoutDashboard,
  GraduationCap,
  Sparkles,
  Wrench,
  FileText,
  MessageSquare,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Regional Field Trainer Dashboard Applications catalogue — exactly six
 * applications per the Regional Field Trainer Dashboard spec:
 * 1. Overview  2. Training Sessions  3. Success Stories
 * 4. Corrected Issues  5. Coordinator Reports  6. Messages
 */
export type RftViewId = "overview" | "training" | "stories" | "issues" | "reports" | "messages";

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
    label: "Corrected Issues",
    icon: Wrench,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "rft-reports",
    label: "Coordinator Reports",
    icon: FileText,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
  {
    id: "rft-messages",
    label: "Messages",
    icon: MessageSquare,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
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
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function rftTabFromView(view: RftViewId): string {
  return `rft-${view}`;
}
