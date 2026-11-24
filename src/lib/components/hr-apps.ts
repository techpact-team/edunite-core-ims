import { Landmark, Users, Clock, CalendarClock, FileText } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * HR Applications catalogue for the cube launcher.
 * Displayed when user is inside the HR module.
 * Overview, People, Leave, Attendance, and Reporting.
 */
export const HR_APPS: LauncherModule[] = [
  { id: "hr-overview", label: "Overview", icon: Landmark, tile: "bg-brand-teal text-white" },
  { id: "hr-people", label: "People", icon: Users, tile: "bg-brand-deepgreen text-white" },
  { id: "hr-leave", label: "Leave", icon: Clock, tile: "bg-brand-orange text-white" },
  {
    id: "hr-attendance",
    label: "Attendance",
    icon: CalendarClock,
    tile: "bg-brand-sky text-white",
  },
  {
    id: "hr-reporting",
    label: "Reporting",
    icon: FileText,
    tile: "bg-brand-purple text-white",
  },
];
