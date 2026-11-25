/**
 * QrScanner — Staff QR Code Attendance Scanner.
 *
 * Opens the device camera, scans a QR code, validates it with the backend
 * (emis_qr_register RPC), captures GPS, and registers the attendance event.
 *
 * Falls back to manual entry if camera is unavailable.
 */
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  QrCode,
  Camera,
  MapPin,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Keyboard,
} from "lucide-react";
import { registerQrAttendanceFn, type QrRegisterResult } from "@/lib/qr-attendance.functions";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";

// Lightweight QR payload parser: expects "nonce.locationId.epoch.signature"
function parseQrPayload(raw: string): { nonce: string; signature: string } | null {
  const parts = raw.trim().split(".");
  if (parts.length >= 4) {
    const nonce = parts[0] ?? "";
    const signature = parts[3] ?? "";
    if (nonce && signature) return { nonce, signature };
  }
  // Also accept "nonce.signature"
  if (parts.length === 2) {
    const nonce = parts[0] ?? "";
    const signature = parts[1] ?? "";
    if (nonce && signature) return { nonce, signature };
  }
  return null;
}

export function QrScanner({ onClose }: { onClose: () => void }) {
  const register = useServerFn(registerQrAttendanceFn);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<QrRegisterResult | null>(null);
  const [error, setError] = useState("");
  const [manualPayload, setManualPayload] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [gps, setGps] = useState<{ lat: number; lng: number; acc: number } | null>(null);

  // Start camera
  async function startCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      // Begin frame capture loop for QR detection
      requestAnimationFrame(scanLoop);
    } catch {
      setError("Camera access unavailable. Use manual entry below.");
      setShowManual(true);
    }
  }

  // Stop camera
  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  // Simple scan loop: capture frames and attempt to decode via a hidden canvas.
  // We use the browser's built-in BarcodeDetector when available, else fall back.
  const canvasRef = useRef<HTMLCanvasElement>(null);

  async function scanLoop() {
    if (!scanning || !videoRef.current) return;
    const video = videoRef.current;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      // Try BarcodeDetector API
      const BD = (
        window as unknown as {
          BarcodeDetector?: { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
        }
      ).BarcodeDetector;
      if (BD) {
        try {
          const codes = await BD.detect(video);
          const first = codes?.[0]?.rawValue;
          if (first) {
            stopCamera();
            void handleScanned(first);
            return;
          }
        } catch {
          /* ignore */
        }
      }
    }
    requestAnimationFrame(scanLoop);
  }

  // Capture GPS
  async function captureGps(): Promise<{ lat: number; lng: number; acc: number } | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const g = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            acc: pos.coords.accuracy,
          };
          setGps(g);
          resolve(g);
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
      );
    });
  }

  async function handleScanned(raw: string) {
    const parsed = parseQrPayload(raw);
    if (!parsed) {
      setError("Invalid QR code format.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const g = gps ?? (await captureGps());
      const res = await register({
        data: {
          nonce: parsed.nonce,
          signature: parsed.signature,
          latitude: g?.lat,
          longitude: g?.lng,
          accuracy: g?.acc,
        },
      });
      setResult(res);
      toast.success("Attendance registered successfully.");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Attendance registration failed.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary" /> Scan Attendance QR
          </h3>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {result ? (
          <div className="space-y-3 text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="text-xl font-bold text-emerald-700">Attendance Successful</h4>
            <div className="text-sm text-left space-y-1.5 bg-muted/30 rounded-lg p-4 border border-border">
              <Row label="Action" value={result.action.replace("_", " ")} />
              <Row label="Location" value={result.location_name} />
              <Row label="Reference" value={result.reference_no} mono />
              <Row label="Time" value={result.time} />
              <Row label="QR Status" value={result.qr_status} />
              <Row label="GPS Status" value={result.gps_status} />
              {result.distance_m != null && (
                <Row label="Distance" value={`${Math.round(result.distance_m)} m`} />
              )}
            </div>
            <PrimaryButton onClick={onClose}>Done</PrimaryButton>
          </div>
        ) : (
          <>
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2">
                <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {!scanning && !showManual && (
              <div className="space-y-3 text-center py-4">
                <Camera className="w-10 h-10 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Point your camera at the QR code displayed at your authorised location. We'll also
                  verify your GPS position.
                </p>
                <PrimaryButton icon={<Camera className="w-4 h-4" />} onClick={startCamera}>
                  Start Camera Scan
                </PrimaryButton>
                <SecondaryButton
                  icon={<Keyboard className="w-4 h-4" />}
                  onClick={() => setShowManual(true)}
                >
                  Enter Code Manually
                </SecondaryButton>
              </div>
            )}

            {scanning && (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden bg-black aspect-square">
                  <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                  <div className="absolute inset-0 border-4 border-primary/40 rounded-xl pointer-events-none" />
                </div>
                <canvas ref={canvasRef} className="hidden" />
                {busy && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" /> Validating QR & GPS…
                  </div>
                )}
                <SecondaryButton
                  onClick={() => {
                    stopCamera();
                    setShowManual(true);
                  }}
                >
                  Cancel Scan
                </SecondaryButton>
              </div>
            )}

            {showManual && !result && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Paste the QR payload shown on the attendance display.
                </p>
                <textarea
                  rows={3}
                  value={manualPayload}
                  onChange={(e) => setManualPayload(e.target.value)}
                  placeholder="nonce.locationId.epoch.signature"
                  className="w-full rounded-lg border border-input bg-background p-3 text-sm font-mono"
                />
                {gps && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    GPS: {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)} (±{Math.round(gps.acc)}m)
                  </div>
                )}
                <div className="flex gap-2">
                  <SecondaryButton
                    onClick={() => {
                      setShowManual(false);
                      startCamera();
                    }}
                  >
                    Use Camera
                  </SecondaryButton>
                  <PrimaryButton
                    disabled={busy || !manualPayload.trim()}
                    onClick={() => void handleScanned(manualPayload)}
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Register Attendance"}
                  </PrimaryButton>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-semibold capitalize ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
