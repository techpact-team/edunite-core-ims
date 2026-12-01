/**
 * AttendanceSessionPanel — Smart attendance live session UI.
 *
 * Wires the existing smart-attendance backend (already fully built at the
 * server/RPC level but previously orphaned from the UI) into the staff
 * experience:
 *   - myAttendanceSessionFn  → current active session (check-in, location)
 *   - attendanceHeartbeatFn  → periodic GPS check; departure/return + knock-off
 *   - createAttendanceExceptionFn / myAttendanceExceptionsFn → exception requests
 *
 * No backend changes; reuses the established emis_attendance_* RPCs and RLS.
 */
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  MapPin,
  Clock,
  LogIn,
  LogOut,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  Timer,
  RefreshCw,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  myAttendanceSessionFn,
  attendanceHeartbeatFn,
  createAttendanceExceptionFn,
  myAttendanceExceptionsFn,
  type AttendanceSession,
  type HeartbeatResult,
  type AttendanceException,
} from "@/lib/attendance-functions";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";

function fmtTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Blantyre",
    });
  } catch {
    return iso;
  }
}

type StatusMeta = { label: string; tone: string; icon: typeof LogIn };
const CLOSED_META: StatusMeta = {
  label: "Session Closed",
  tone: "text-muted-foreground",
  icon: Clock,
};
const STATUS_META: Record<string, StatusMeta> = {
  active: { label: "Checked In", tone: "text-emerald-600", icon: LogIn },
  outside: { label: "Outside Office", tone: "text-amber-600", icon: MapPin },
  knocked_off: { label: "Automatically Knocked Off", tone: "text-red-600", icon: LogOut },
  closed: CLOSED_META,
};
const EXCEPTION_TYPES = [
  "field_assignment",
  "official_meeting",
  "approved_external_work",
  "business_travel",
  "official_event",
  "approved_remote",
  "temporary_office",
  "gps_network_interruption",
];

export function AttendanceSessionPanel({ staffId }: { staffId: string | null }) {
  const getSession = useServerFn(myAttendanceSessionFn);
  const heartbeat = useServerFn(attendanceHeartbeatFn);
  const createException = useServerFn(createAttendanceExceptionFn);
  const listExceptions = useServerFn(myAttendanceExceptionsFn);

  const [session, setSession] = useState<AttendanceSession | null>(null);
  const [hb, setHb] = useState<HeartbeatResult | null>(null);
  const [exceptions, setExceptions] = useState<AttendanceException[]>([]);
  const [loading, setLoading] = useState(true);
  const [beating, setBeating] = useState(false);
  const [error, setError] = useState("");
  const [showExc, setShowExc] = useState(false);
  const [excType, setExcType] = useState(EXCEPTION_TYPES[0]!);
  const [excStart, setExcStart] = useState("");
  const [excEnd, setExcEnd] = useState("");
  const [excDesc, setExcDesc] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [s, ex] = await Promise.all([getSession(), listExceptions()]);
      setSession((s as AttendanceSession[])?.[0] ?? null);
      setExceptions((ex as AttendanceException[]) ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load attendance session.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  // Foreground heartbeat while a session is active and GPS monitoring enabled.
  // We do NOT claim background tracking; the browser suspends this when the
  // tab is hidden. On visibility regain we immediately re-check.
  const beat = useRef<() => void>(() => {});
  beat.current = async () => {
    if (!session || session.status === "closed" || session.status === "knocked_off") return;
    if (!navigator.geolocation) return;
    setBeating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const r = await heartbeat({
            data: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            },
          });
          setHb(r as HeartbeatResult);
          if ((r as HeartbeatResult)?.knocked_off) {
            toast.error("You were automatically knocked off after being outside the office.");
            void refresh();
          }
        } catch {
          /* non-fatal; next beat retries */
        } finally {
          setBeating(false);
        }
      },
      () => setBeating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };

  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => void beat.current(), 120000); // 2 min
    const onVisible = () => {
      if (document.visibilityState === "visible") void beat.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session?.session_id, session?.status]);

  async function submitException() {
    if (!excStart || !excEnd) {
      setError("Please choose a start and end time for the exception.");
      return;
    }
    try {
      await createException({
        data: {
          exceptionType: excType,
          startAt: new Date(excStart).toISOString(),
          endAt: new Date(excEnd).toISOString(),
          description: excDesc,
        },
      });
      toast.success("Exception request submitted for HR approval.");
      setShowExc(false);
      setExcDesc("");
      setExcStart("");
      setExcEnd("");
      void refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not submit exception.");
    }
  }

  const meta: StatusMeta = session ? (STATUS_META[session.status] ?? CLOSED_META) : CLOSED_META;
  const absenceMs = session?.absence_started_at
    ? Date.now() - new Date(session.absence_started_at).getTime()
    : 0;
  const absenceMin = Math.floor(absenceMs / 60000);

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        Loading your live attendance…
      </div>
    );
  }

  const Icon = meta.icon;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Timer className="w-4 h-4 text-brand-sky" /> Live Attendance Session
        </h3>
        <SecondaryButton size="sm" onClick={() => void refresh()} disabled={beating}>
          <RefreshCw className={`w-3.5 h-3.5 ${beating ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      </div>

      {!navigator.geolocation && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300/50 bg-amber-50 dark:bg-amber-900/20 p-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          GPS is not available on this device/browser. Location verification and automatic knock-off
          cannot run. Submit a manual attendance form below or request an HR exception.
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {!session ? (
        <div className="text-center py-4 text-sm text-muted-foreground">
          <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
          No active attendance session today. Use the “Scan Attendance QR” button to check in at
          your authorised office location.
        </div>
      ) : (
        <div className="space-y-3">
          <div className={`flex items-center gap-2 font-semibold ${meta.tone}`}>
            <Icon className="w-5 h-5" />
            <span>{meta.label}</span>
            {beating && (
              <span className="text-[11px] font-normal text-muted-foreground flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> checking location…
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <Field label="Location" value={session.location_name ?? "—"} />
            <Field label="Geofence" value={`${session.geofence_radius_m} m`} />
            <Field label="Checked In" value={fmtTime(session.check_in_at)} />
            <Field
              label="Last Position"
              value={
                session.last_lat != null && session.last_lng != null
                  ? `${session.last_lat.toFixed(5)}, ${session.last_lng.toFixed(5)}`
                  : "—"
              }
            />
            <Field
              label="Inside Office"
              value={session.last_inside ? "Yes" : "No"}
              tone={session.last_inside ? "text-emerald-600" : "text-amber-600"}
            />
            <Field
              label="Knock-Off At"
              value={fmtTime(session.knock_off_at)}
              tone={session.knock_off_at ? "text-red-600" : ""}
            />
          </div>

          {session.status === "outside" && session.absence_started_at && (
            <div className="rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-900/20 p-3 text-sm">
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                You are currently outside the office geofence.
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                Continuous absence: {absenceMin} min. If you remain outside beyond the configured
                threshold, an automatic knock-off will be recorded.
              </p>
            </div>
          )}

          {session.status === "active" && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Location verified — session active.
            </div>
          )}

          <p className="text-[11px] text-muted-foreground flex items-start gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            Location monitoring runs only while this app is open and your session is active. It
            resumes automatically when you return to the tab.
          </p>
        </div>
      )}

      {/* Exception requests */}
      <div className="border-t border-border pt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-brand-orange" /> Approved Exceptions
          </h4>
          <SecondaryButton size="sm" onClick={() => setShowExc((v) => !v)}>
            <PlusCircle className="w-3.5 h-3.5" /> Request Exception
          </SecondaryButton>
        </div>

        {showExc && (
          <div className="rounded-lg border border-border bg-background p-3 space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-foreground">
                Exception Type
                <select
                  value={excType}
                  onChange={(e) => setExcType(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
                >
                  {EXCEPTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-foreground">
                Start
                <input
                  type="datetime-local"
                  value={excStart}
                  onChange={(e) => setExcStart(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-foreground">
                End
                <input
                  type="datetime-local"
                  value={excEnd}
                  onChange={(e) => setExcEnd(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-foreground sm:col-span-2">
                Description
                <input
                  type="text"
                  value={excDesc}
                  onChange={(e) => setExcDesc(e.target.value)}
                  placeholder="Brief reason for the exception"
                  className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
                />
              </label>
            </div>
            <PrimaryButton size="sm" onClick={() => void submitException()}>
              Submit Exception Request
            </PrimaryButton>
          </div>
        )}

        {exceptions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No exception requests.</p>
        ) : (
          <div className="space-y-1.5">
            {exceptions.slice(0, 5).map((e) => (
              <div
                key={e.exception_id}
                className="flex items-center justify-between gap-2 text-xs rounded-lg border border-border/60 px-3 py-2"
              >
                <span className="font-medium capitalize text-foreground">
                  {e.exception_type.replace(/_/g, " ")}
                </span>
                <span className="text-muted-foreground">
                  {fmtTime(e.start_at)} → {fmtTime(e.end_at)}
                </span>
                <span
                  className={`font-semibold ${
                    e.status === "approved"
                      ? "text-emerald-600"
                      : e.status === "rejected"
                        ? "text-red-600"
                        : "text-amber-600"
                  }`}
                >
                  {e.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {session && (session.status === "outside" || !navigator.geolocation) && (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <WifiOff className="w-3.5 h-3.5" /> Offline attendance is saved locally and syncs
          automatically when you reconnect.
        </div>
      )}
    </div>
  );
}

function Field({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className={`font-medium ${tone ?? "text-foreground"}`}>{value}</p>
    </div>
  );
}
