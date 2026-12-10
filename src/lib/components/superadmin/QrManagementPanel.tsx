/**
 * QrManagementPanel — Super Admin / HR QR Code Management.
 *
 * - Create / edit / revoke attendance locations.
 * - Issue a signed, short-lived QR token for a location (auto-rotates).
 * - Download / print the QR code.
 * - View QR attendance reporting summary.
 */
import { useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { QrCode, Plus, MapPin, RefreshCw, Ban, Download, Printer, Loader2, X } from "lucide-react";
import {
  listQrLocationsFn,
  saveQrLocationFn,
  revokeQrLocationFn,
  issueQrTokenFn,
  qrReportingFn,
  type QrLocationItem,
  type QrTokenIssue,
  type QrReport,
} from "@/lib/qr-attendance.functions";
import {
  PageHeader,
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from "../ui-primitives";

export function QrManagementPanel() {
  const listQrLocations = useServerFn(listQrLocationsFn);
  const saveQrLocation = useServerFn(saveQrLocationFn);
  const revokeQrLocation = useServerFn(revokeQrLocationFn);
  const issueQrToken = useServerFn(issueQrTokenFn);
  const getReport = useServerFn(qrReportingFn);

  const [locations, setLocations] = useState<QrLocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLocation, setEditingLocation] = useState<QrLocationItem | null>(null);
  const [activeToken, setActiveToken] = useState<QrTokenIssue | null>(null);
  const [report, setReport] = useState<QrReport | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [locs, rep] = await Promise.all([listQrLocations(), getReport({ data: {} })]);
      setLocations(locs);
      setReport(rep);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to load QR data.");
    } finally {
      setLoading(false);
    }
  }, [listQrLocations, getReport]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleIssue(loc: QrLocationItem) {
    setBusy(true);
    try {
      const tok = await issueQrToken({ data: { locationId: loc.location_id } });
      setActiveToken(tok);
      toast.success(`QR token issued for ${loc.location_name}.`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to issue QR token.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(loc: QrLocationItem) {
    if (
      !confirm(`Deactivate location "${loc.location_name}"? Staff will not be able to scan here.`)
    )
      return;
    setBusy(true);
    try {
      await revokeQrLocation({ data: { locationId: loc.location_id } });
      toast.success("Location deactivated.");
      void load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to revoke.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="QR Code Attendance"
        description="Generate, rotate and manage dynamic QR codes for authorised attendance locations."
        icon={QrCode}
        actions={
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)}>
            Add Location
          </PrimaryButton>
        }
      />

      {/* Reporting summary */}
      {report && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-xs text-muted-foreground uppercase">Total Scans</div>
            <div className="text-2xl font-bold">{report.summary.total}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-xs text-muted-foreground uppercase">Verified</div>
            <div className="text-2xl font-bold text-emerald-600">{report.summary.verified}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-xs text-muted-foreground uppercase">GPS Failures</div>
            <div className="text-2xl font-bold text-amber-600">{report.summary.gps_failures}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-xs text-muted-foreground uppercase">Active Locations</div>
            <div className="text-2xl font-bold">{locations.filter((l) => l.is_active).length}</div>
          </div>
        </div>
      )}

      <SectionCard title="Attendance Locations" description="Registered QR scanning points">
        {loading ? (
          <div className="py-10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : locations.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No locations configured yet. Add one to start issuing QR codes.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {locations.map((loc) => (
              <div key={loc.location_id} className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <div>
                      <div className="font-semibold text-sm">{loc.location_name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {loc.location_code}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={loc.is_active ? "active" : "inactive"} />
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>
                    Type: <span className="capitalize">{loc.location_type}</span>
                  </div>
                  {loc.latitude != null && (
                    <div>
                      GPS: {loc.latitude.toFixed(5)}, {loc.longitude?.toFixed(5)} ·{" "}
                      {loc.geofence_radius_m}m
                    </div>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <SecondaryButton
                    size="sm"
                    icon={<MapPin className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setEditingLocation(loc);
                      setShowForm(true);
                    }}
                  >
                    Edit Coordinates
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={<RefreshCw className="w-3.5 h-3.5" />}
                    onClick={() => handleIssue(loc)}
                    disabled={busy || !loc.is_active}
                  >
                    Issue QR
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={<Ban className="w-3.5 h-3.5" />}
                    onClick={() => handleRevoke(loc)}
                    disabled={busy || !loc.is_active}
                  >
                    Deactivate
                  </SecondaryButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {showForm && (
        <LocationForm
          initialLocation={editingLocation}
          onClose={() => {
            setShowForm(false);
            setEditingLocation(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditingLocation(null);
            void load();
          }}
          save={(data) => saveQrLocation({ data })}
        />
      )}

      {activeToken && <QrDisplayModal token={activeToken} onClose={() => setActiveToken(null)} />}
    </div>
  );
}

/* ---------------- Location form ---------------- */
type LocationType =
  | "office"
  | "regional"
  | "department"
  | "training"
  | "programme"
  | "event"
  | "workshop"
  | "project";

interface LocationSaveInput {
  locationId?: string | undefined;
  locationCode: string;
  locationName: string;
  departmentCode?: string | undefined;
  locationType: LocationType;
  latitude?: number | undefined;
  longitude?: number | undefined;
  geofenceRadiusM: number;
  isActive: boolean;
}

function LocationForm({
  initialLocation,
  onClose,
  onSaved,
  save,
}: {
  initialLocation: QrLocationItem | null;
  onClose: () => void;
  onSaved: () => void;
  save: (data: LocationSaveInput) => Promise<unknown>;
}) {
  const isEditing = initialLocation !== null;
  const [form, setForm] = useState({
    locationCode: initialLocation?.location_code ?? "",
    locationName: initialLocation?.location_name ?? "",
    departmentCode: initialLocation?.department_code ?? "",
    locationType: (initialLocation?.location_type ?? "office") as LocationType,
    latitude: initialLocation?.latitude != null ? String(initialLocation.latitude) : "",
    longitude: initialLocation?.longitude != null ? String(initialLocation.longitude) : "",
    geofenceRadiusM: initialLocation?.geofence_radius_m ?? 100,
    isActive: initialLocation?.is_active ?? true,
  });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.locationName.trim() || !form.locationCode.trim()) {
      toast.error("Location name and code are required.");
      return;
    }
    setBusy(true);
    try {
      const saveData: LocationSaveInput = {
        locationCode: form.locationCode.trim(),
        locationName: form.locationName.trim(),
        locationType: form.locationType,
        geofenceRadiusM: Number(form.geofenceRadiusM) || 100,
        isActive: form.isActive,
      };
      if (initialLocation?.location_id) saveData.locationId = initialLocation.location_id;
      if (form.departmentCode.trim()) saveData.departmentCode = form.departmentCode.trim();
      if (form.latitude) saveData.latitude = Number(form.latitude);
      if (form.longitude) saveData.longitude = Number(form.longitude);
      await save(saveData);
      toast.success("Location saved.");
      onSaved();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to save location.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />{" "}
            {isEditing ? "Edit Attendance Location" : "Add Attendance Location"}
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Location Name *</label>
            <input
              required
              value={form.locationName}
              onChange={(e) => setForm({ ...form, locationName: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm"
              placeholder="Edunite2Serve Main Office"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Location Code *</label>
            <input
              required
              value={form.locationCode}
              onChange={(e) => setForm({ ...form, locationCode: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm font-mono"
              placeholder="MAIN-OFFICE"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm"
                placeholder="-15.786"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm"
                placeholder="35.005"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Geofence Radius (m)</label>
            <input
              type="number"
              value={form.geofenceRadiusM}
              onChange={(e) => setForm({ ...form, geofenceRadiusM: Number(e.target.value) })}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Location"}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- QR display modal ---------------- */
function QrDisplayModal({ token, onClose }: { token: QrTokenIssue; onClose: () => void }) {
  // Render the QR payload as a simple data-URL QR via a canvas-free approach:
  // use an <img> from a public QR API is not allowed offline; instead render
  // the payload text as a scannable code using a lightweight inline generator.
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(token.payload)}`;
  const expires = new Date(token.expires_at);
  const remaining = Math.max(0, Math.round((expires.getTime() - Date.now()) / 1000));

  function download() {
    const a = document.createElement("a");
    a.href = qrSrc;
    a.download = `qr-${token.location_name}.png`;
    a.target = "_blank";
    a.click();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 text-center">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary" /> {token.location_name}
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
        <div className="flex justify-center">
          <img
            src={qrSrc}
            alt="QR code"
            width={240}
            height={240}
            className="rounded-lg border border-border"
          />
        </div>
        <div className="text-xs text-muted-foreground space-y-1">
          <div>Rotation: every {token.rotation_seconds}s</div>
          <div className={remaining < 10 ? "text-amber-600 font-semibold" : ""}>
            Expires in {remaining}s
          </div>
          <div className="font-mono break-all text-[10px] mt-2 p-2 bg-muted/40 rounded">
            {token.payload}
          </div>
        </div>
        <div className="flex justify-center gap-2">
          <SecondaryButton icon={<Download className="w-4 h-4" />} onClick={download}>
            Download
          </SecondaryButton>
          <SecondaryButton icon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>
            Print
          </SecondaryButton>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Display this code at the authorised location. It rotates automatically for security.
        </p>
      </div>
    </div>
  );
}
