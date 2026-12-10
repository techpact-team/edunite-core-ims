/**
 * GPS attendance helpers — location verification for manual attendance.
 *
 * Staff must ping their GPS coordinates before submitting. The coordinates
 * are sent to the backend (submitAttendanceWithGpsFn → emis_attendance_verify_gps_and_submit)
 * which rejects the submission unless the ping falls inside an approved
 * HR/SuperAdmin geofence. This keeps manual recording just as location-bound
 * as QR scanning.
 */
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { submitAttendanceWithGpsFn } from "@/lib/qr-attendance.functions";

export type GpsStatus = "idle" | "pinging" | "ok" | "error";

export interface GpsCoords {
  lat: number;
  lng: number;
  accuracy: number;
}

export interface GpsSubmitInput {
  staffId?: string;
  attendanceDate: string;
  timeIn: string;
  timeOut?: string;
  remarks: string;
  signature: string;
  existingId?: string;
}

export interface GpsSubmitResult {
  ok: boolean;
  attendance_id: string;
  matched_location_name: string;
  distance_m: number;
  geofence_radius_m: number;
}

export function useGpsAttendance() {
  const [gpsCoords, setGpsCoords] = useState<GpsCoords | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("idle");
  const [gpsMessage, setGpsMessage] = useState("");
  const submitAttendanceWithGps = useServerFn(submitAttendanceWithGpsFn);

  function pingGps() {
    setGpsStatus("pinging");
    setGpsMessage("");
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsMessage("Geolocation is not supported by your device or browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsStatus("ok");
        setGpsMessage(
          `Location captured (±${Math.round(pos.coords.accuracy)}m). Submit to verify it matches an approved site.`,
        );
      },
      (err) => {
        setGpsStatus("error");
        setGpsMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable location access to record attendance."
            : "Could not capture your location. Please try again.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  async function submitGpsAttendance(input: GpsSubmitInput): Promise<GpsSubmitResult> {
    if (!gpsCoords) {
      throw new Error(
        "Please ping your GPS location first. Attendance cannot be recorded without location verification.",
      );
    }
    const data: {
      attendanceDate: string;
      timeIn: string;
      remarks: string;
      signature: string;
      latitude: number;
      longitude: number;
      staffId?: string;
      timeOut?: string;
      accuracy?: number;
      existingId?: string;
    } = {
      attendanceDate: input.attendanceDate,
      timeIn: input.timeIn,
      remarks: input.remarks,
      signature: input.signature,
      latitude: gpsCoords.lat,
      longitude: gpsCoords.lng,
    };
    if (input.staffId) data.staffId = input.staffId;
    if (input.timeOut) data.timeOut = input.timeOut;
    if (gpsCoords.accuracy != null) data.accuracy = gpsCoords.accuracy;
    if (input.existingId) data.existingId = input.existingId;
    return submitAttendanceWithGps({ data }) as Promise<GpsSubmitResult>;
  }

  return { gpsCoords, gpsStatus, gpsMessage, pingGps, submitGpsAttendance };
}

export function GpsPingPanel({
  gpsStatus,
  gpsMessage,
  onPing,
}: {
  gpsStatus: GpsStatus;
  gpsMessage: string;
  onPing: () => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <MapPin className="w-4 h-4 text-primary" />
          GPS Location Verification
        </div>
        <button
          type="button"
          onClick={onPing}
          disabled={gpsStatus === "pinging"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {gpsStatus === "pinging" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <MapPin className="w-3.5 h-3.5" />
          )}
          Ping My Location
        </button>
      </div>
      {gpsStatus === "idle" && (
        <p className="text-xs text-muted-foreground">
          Your location must match an approved attendance site before you can submit. Click "Ping My
          Location" to capture your coordinates.
        </p>
      )}
      {gpsStatus === "pinging" && (
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Capturing your location…
        </p>
      )}
      {gpsStatus === "ok" && (
        <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> {gpsMessage}
        </p>
      )}
      {gpsStatus === "error" && (
        <p className="text-xs text-destructive flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5" /> {gpsMessage}
        </p>
      )}
    </div>
  );
}
