import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useIMS, BRAND_LOGO_URL } from "../ims-context";
import { SystemNotification, UserRole } from "../ims-types";
import { displayNameFromEmail, initialsFromDisplayName } from "../display-name";
import { Bell, Boxes, LogOut, CheckCheck, X, Sun, Moon, UserRound, FileText } from "lucide-react";
import { resolveLauncherModules, isRegularStaffRole, isExecutiveRole } from "./launcher-modules";
import { STAFF_APPS } from "./staff-apps";
import type { StaffTab } from "./staff/StaffDashboard";
import { useRealtimeNotifications, type LiveNotification } from "../use-realtime-notifications";
import { notificationNavTarget } from "../notification-routing";
import { defaultTabForRole } from "./AuthSync";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | undefined;
}

/* ------------------------------------------------------------------ */
/* LauncherModule is the shared shape for application tiles. The        */
/* catalogues and role-based resolution live in ./launcher-modules.      */
/* ------------------------------------------------------------------ */
export interface LauncherModule {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Tailwind classes for the icon tile background + foreground. */
  tile: string;
  /** Optional sub-items (e.g. Organisation & Access Management). */
  children?: { id: string; label: string }[];
}

/* ------------------------------------------------------------------ */
/* Main navigation component — compact single-line top bar.            */
/* ------------------------------------------------------------------ */
export function IMSNavbar({
  activeTab,
  setActiveTab,
  role,
  activeStaffSection,
  onNavigateStaffSection,
}: {
  activeTab: string;
  setActiveTab: (t: string) => void;
  role: UserRole;
  activeStaffSection?: StaffTab;
  onNavigateStaffSection?: (section: StaffTab) => void;
}) {
  const { currentUser, state, markNotificationRead } = useIMS();
  const liveNotifs = useRealtimeNotifications();
  const navigate = useNavigate();
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [expandedAdmin, setExpandedAdmin] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(false);

  const launcherRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Synchronize initial theme preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("emis-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const activeDark = stored === "dark" || (!stored && prefersDark);
    setIsDark(activeDark);
    if (activeDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("emis-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("emis-theme", "light");
    }
  };

  // Resolve the authoritative authenticated email from the session so the
  // header identity always reflects the signed-in account (not a stale persona).
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const email = data.user?.email ?? null;
      if (email) setAuthEmail(email);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email ?? null;
      if (email) setAuthEmail(email);
      else setAuthEmail(null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const effectiveEmail = authEmail ?? currentUser.email;
  const displayName = displayNameFromEmail(effectiveEmail);
  const initials = initialsFromDisplayName(displayName);

  const isRegularStaff = isRegularStaffRole(
    role,
    currentUser.mealDesignation,
    currentUser.financeDesignation,
  );
  const isStaffDashboard =
    isRegularStaff ||
    activeTab === "staff-dashboard" ||
    activeTab === "staff-attendance" ||
    activeTab === "staff-sow";
  const isExec = isExecutiveRole(role);
  const showUtilityButtons =
    !isExec && (role as string) !== "unassigned" && (role as string) !== "suspended";

  const modules: LauncherModule[] = resolveLauncherModules(
    activeTab,
    role,
    currentUser.mealDesignation,
    currentUser.financeDesignation,
  );

  const myNotifications = state.notifications.filter(
    (n: SystemNotification) =>
      n.recipientRole === currentUser.role || n.recipientEmployeeId === currentUser.employeeId,
  );
  const unreadNotifs = myNotifications.filter((n) => !n.read).length + liveNotifs.unreadCount;

  // Close popovers on outside click.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (launcherRef.current && !launcherRef.current.contains(e.target as Node)) {
        setLauncherOpen(false);
        setExpandedAdmin(null);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Close on Escape.
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLauncherOpen(false);
        setNotifOpen(false);
        setExpandedAdmin(null);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setLauncherOpen(false);
    setExpandedAdmin(null);
  };

  // Deep-link a live (server-persisted) notification to the dashboard
  // application that holds its associated record, and mark it read. Reading
  // never deletes it — the row stays in history for auditing.
  const handleLiveNotifClick = (n: LiveNotification) => {
    liveNotifs.markRead(n.notification_id);
    const target = notificationNavTarget(n);
    if (target.staffSection && onNavigateStaffSection) {
      setActiveTab("staff-dashboard");
      onNavigateStaffSection(target.staffSection as StaffTab);
    } else {
      setActiveTab(target.tab);
    }
    setNotifOpen(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.info("Signed out.");
    navigate({ to: "/auth" });
  };

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 gap-3">
          {/* LEFT — logo */}
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt="Edunite2Serve logo"
              className="h-9 sm:h-10 w-auto max-w-[140px] object-contain shrink-0"
              style={{ imageRendering: "-webkit-optimize-contrast" }}
            />
            <div className="hidden sm:block min-w-0 leading-tight">
              <div className="text-base font-bold tracking-tight text-foreground truncate">
                Edunite2Serve
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-primary truncate">
                Integrated Management System
              </div>
            </div>
          </div>

          {/* RIGHT — theme toggle, bell, cube launcher, sign-out */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Theme Toggle (Light / Dark) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-150 flex items-center justify-center"
                  aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                  title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                >
                  {isDark ? (
                    <Sun className="w-5 h-5 text-amber-500 transition-transform hover:rotate-45" />
                  ) : (
                    <Moon className="w-5 h-5 text-slate-700 dark:text-slate-300 transition-transform hover:-rotate-12" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>Toggle light or dark appearance</TooltipContent>
            </Tooltip>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadNotifs > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                        {unreadNotifs > 9 ? "9+" : unreadNotifs}
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>View your latest notifications</TooltipContent>
              </Tooltip>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 mt-2 w-[20rem] sm:w-[22rem] max-w-[calc(100vw-1rem)] bg-popover border border-border rounded-xl shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 origin-top-right"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
                    <span className="text-sm font-bold text-foreground">Notifications</span>
                    {unreadNotifs > 0 && (
                      <button
                        onClick={() => {
                          myNotifications
                            .filter((n) => !n.read)
                            .forEach((n) => markNotificationRead(n.id));
                          liveNotifs.markAllRead();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border">
                    {myNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                        You're all caught up.
                      </div>
                    ) : (
                      myNotifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setActiveTab("notifications");
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex gap-3 ${
                            !n.read ? "bg-primary/5" : ""
                          }`}
                        >
                          {!n.read && (
                            <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-foreground truncate">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-muted-foreground shrink-0">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {n.description}
                            </p>
                            <span className="text-[10px] font-medium text-primary mt-1 inline-block">
                              {n.relatedRecordRef}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  {liveNotifs.notifications.length > 0 && (
                    <div className="border-t border-border">
                      <div className="px-4 py-2 bg-muted/30 text-[10px] font-bold uppercase tracking-wide text-muted-foreground flex items-center justify-between">
                        <span>Live Updates</span>
                        <span className="text-primary normal-case font-semibold">Real-time</span>
                      </div>
                      <div className="divide-y divide-border">
                        {liveNotifs.notifications.slice(0, 6).map((n) => (
                          <button
                            key={n.notification_id}
                            onClick={() => handleLiveNotifClick(n)}
                            className={`w-full text-left px-4 py-2.5 flex gap-3 hover:bg-muted/60 transition-colors ${
                              !n.read_at ? "bg-primary/5" : ""
                            }`}
                          >
                            {!n.read_at && (
                              <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-foreground truncate">
                                  {n.notification_type.replace(/_/g, " ")}
                                </span>
                                <span className="text-[10px] text-muted-foreground shrink-0">
                                  {new Date(n.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                                {n.message}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setActiveTab("notifications");
                      setNotifOpen(false);
                    }}
                    className="w-full text-center text-xs font-semibold text-primary py-2.5 border-t border-border hover:bg-muted/60 transition-colors"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>

            {/* Quick utility controls: My Profile + Policies */}
            {showUtilityButtons && (
              <>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setActiveTab("self-service")}
                      className={`p-2 rounded-md transition-colors ${
                        activeTab === "self-service"
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                      aria-label="My Profile"
                    >
                      <UserRound className="w-5 h-5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>My Profile</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setActiveTab("policies")}
                      className={`p-2 rounded-md transition-colors ${
                        activeTab === "policies"
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                      aria-label="Policies"
                    >
                      <FileText className="w-5 h-5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Policies</TooltipContent>
                </Tooltip>
              </>
            )}

            {/* Application launcher */}
            <div className="relative" ref={launcherRef}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setLauncherOpen((o) => !o)}
                    className={`group relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background ${
                      launcherOpen
                        ? "bg-brand/15 text-brand border-brand/40 shadow-sm"
                        : "bg-brand/8 text-brand border-brand/20 hover:bg-brand/15 hover:border-brand/40 hover:shadow-sm active:scale-95"
                    }`}
                    aria-label="Applications"
                    aria-expanded={launcherOpen}
                    aria-haspopup="dialog"
                  >
                    <Boxes className="w-5 h-5 sm:w-[22px] sm:h-[22px] transition-transform group-hover:scale-105" />
                    <span className="sr-only">Applications</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>Applications</TooltipContent>
              </Tooltip>

              {launcherOpen && (
                <div
                  role="dialog"
                  aria-label="Application launcher"
                  className="absolute right-0 mt-2 w-[20rem] sm:w-[26rem] max-w-[calc(100vw-1rem)] bg-popover text-popover-foreground border border-border rounded-2xl shadow-xl p-3 sm:p-4 animate-in fade-in-0 zoom-in-95 origin-top-right z-50"
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
                    <span className="text-sm font-bold text-foreground">Applications</span>
                    <button
                      onClick={() => setLauncherOpen(false)}
                      className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Close launcher"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {isStaffDashboard ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2 py-1">
                        {STAFF_APPS.map((app) => {
                          const IconComp = app.icon;
                          const isActive =
                            activeTab === "staff-dashboard" && activeStaffSection === app.tabKey;
                          return (
                            <button
                              key={app.id}
                              onClick={() => {
                                onNavigateStaffSection?.(app.tabKey);
                                setActiveTab("staff-dashboard");
                                setLauncherOpen(false);
                              }}
                              className={`flex flex-col items-center text-center p-2 rounded-xl transition-all group ${
                                isActive ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-muted"
                              }`}
                            >
                              <div
                                className={`w-10 h-10 rounded-xl ${app.iconBg} flex items-center justify-center shadow-sm mb-1.5 transition-transform duration-150 group-hover:scale-105 group-active:scale-95`}
                              >
                                <IconComp className="w-5 h-5" />
                              </div>
                              <span className="text-[11px] font-medium text-foreground leading-tight line-clamp-2 max-w-[92px]">
                                {app.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {!isRegularStaff && defaultTabForRole(role) !== "staff-dashboard" && (
                        <button
                          onClick={() => {
                            setActiveTab(defaultTabForRole(role));
                            setLauncherOpen(false);
                          }}
                          className="w-full text-center text-xs font-semibold text-primary py-2 border-t border-border hover:bg-muted/60 rounded-b-lg transition-colors"
                        >
                          Back to Role Workspace
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
                      {modules.map((m) => {
                        const Icon = m.icon;
                        const isActive =
                          activeTab === m.id ||
                          (m.id === "finance-overview" &&
                            (activeTab === "finance-module" || activeTab === "finance-overview"));
                        const hasChildren = !!m.children?.length;
                        const isExpanded = expandedAdmin === m.id;
                        return (
                          <div key={m.id} className="flex flex-col items-center">
                            <button
                              onClick={() => {
                                if (hasChildren) {
                                  setExpandedAdmin((cur) => (cur === m.id ? null : m.id));
                                } else {
                                  handleSelect(m.id);
                                }
                              }}
                              className={`group flex flex-col items-center gap-1.5 w-full p-2 rounded-lg transition-all ${
                                isActive ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-muted"
                              }`}
                            >
                              <span
                                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shadow-sm ${m.tile}`}
                              >
                                <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                              </span>
                              <span className="text-[11px] sm:text-[12px] font-medium text-foreground text-center leading-tight line-clamp-2">
                                {m.label}
                              </span>
                            </button>

                            {hasChildren && isExpanded && (
                              <div className="w-full mt-1 mb-1 space-y-0.5 bg-muted/50 rounded-lg p-1.5">
                                {m.children!.map((c: { id: string; label: string }) => (
                                  <button
                                    key={c.id}
                                    onClick={() => handleSelect(c.id)}
                                    className="w-full text-left text-[11px] font-medium text-foreground hover:text-primary hover:bg-card rounded px-2 py-1.5 transition-colors"
                                  >
                                    {c.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sign out */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Sign out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Sign out of your account</TooltipContent>
            </Tooltip>

            {/* User avatar chip (compact) — dynamic identity from session email */}
            <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center font-bold text-primary text-xs shrink-0">
                {initials}
              </div>
              <div className="leading-tight max-w-[9rem]">
                <div className="text-xs font-semibold text-foreground truncate">{displayName}</div>
                <div className="text-[10px] text-muted-foreground truncate">{effectiveEmail}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
