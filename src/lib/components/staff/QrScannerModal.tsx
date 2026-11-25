/**
 * QrScannerModal — Staff QR Code Attendance Scanner.
 *
 * Uses the native BarcodeDetector API (Chrome/Edge/Android) to scan a
 * displayed QR code, captures GPS coordinates, validates everything with
 * the backend (registerQrAttendanceFn), and shows a confirmation screen.
 *
 * Falls back gracefully on unsupported browsers with a clear message and a
 * manual-entry option.
 */
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  X,
  QrCode,
  Loader2,
  Camera,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ScanLine,
} from "lucide-react";
import { registerQrAttendanceFn, type QrRegisterResult } from "@/lib/qr-attendance.functions";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";

interface QrScannerModalProps {
  onClose: () => void;
  onRegistered?: () => void;
}

type Phase = "idle" | "scanning" | "gps" | "submitting" | "success" | "error" | "unsupported";

export function QrScannerModal({ onClose, onRegistered }: QrScannerModalProps) {
  const registerQrAttendance = useServerFn(registerQrAttendanceFn);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const scanLoopRef = useRef<number | null>(null);
  const scannedNonceRef = useRef<string | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<QrRegisterResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [manualPayload, setManualPayload] = useState("");

  // ---- Parse the scanned QR payload into nonce + signature ----
  function parsePayload(raw: string): { nonce: string; signature: string } | null {
    try {
      // The payload is a signed token string. The backend expects the raw
      // payload to be passed back; we send the whole string as both nonce
      // and signature fields are extracted server-side. We send the raw
      // payload as `signature` and a derived nonce.
      const trimmed = raw.trim();
      if (!trimmed) return null;
      // Payload format: "<nonce>.<signature>" OR a JSON object.
      const dotIdx = trimmed.indexOf(".");
      if (dotIdx > 0) {
        return { nonce: trimmed.slice(0, dotIdx), signature: trimmed };
      }
      // Try JSON
      try {
        const obj = JSON.parse(trimmed);
        if (obj.nonce && obj.signature) return { nonce: obj.nonce, signature: obj.signature };
        if (obj.payload) return { nonce: obj.nonce ?? obj.payload, signature: obj.payload };
      } catch {
        // not JSON — treat whole string as signature, hash-ish as nonce
      }
      return { nonce: trimmed.slice(0, 32), signature: trimmed };
    } catch {
      return null;
    }
  }

  // ---- Get GPS coordinates ----
  function getGps(): Promise<{ lat: number; lng: number; accuracy: number } | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
      );
    });
  }

  // ---- Register attendance via backend ----
  async function register(
    nonce: string,
    signature: string,
    gps: { lat: number; lng: number; accuracy: number } | null,
  ) {
    setPhase("submitting");
    try {
      const res = await registerQrAttendance({
        data: {
          nonce,
          signature,
          latitude: gps?.lat,
          longitude: gps?.lng,
          accuracy: gps?.accuracy,
        },
      });
      setResult(res);
      setPhase("success");
      onRegistered?.();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Attendance registration failed.";
      setErrorMsg(msg);
      setPhase("error");
    }
  }

  // ---- Full scan flow ----
  async function handleScannedPayload(raw: string) {
    if (scannedNonceRef.current === raw) return; // prevent duplicate
    scannedNonceRef.current = raw;
    stopCamera();
    const parsed = parsePayload(raw);
    if (!parsed) {
      setErrorMsg("Could not read the QR code. Please try again.");
      setPhase("error");
      return;
    }
    setPhase("gps");
    const gps = await getGps();
    await register(parsed.nonce, parsed.signature, gps);
  }

  // ---- Start camera scanning ----
  async function startCamera() {
    setErrorMsg("");
    setPhase("scanning");
    scannedNonceRef.current = null;
    try {
      // Check for BarcodeDetector support
      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (!BarcodeDetectorCtor) {
        setPhase("unsupported");
        return;
      }
      detectorRef.current = new BarcodeDetectorCtor({
        formats: ["qr_code"],
      });

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Scan loop
      const loop = async () => {
        if (!videoRef.current || !detectorRef.current) return;
        try {
          const codes = await detectorRef.current.detect(videoRef.current);
          if (codes && codes.length > 0) {
            const raw = codes[0].rawValue as string;
            if (raw) {
              void handleScannedPayload(raw);
              return;
            }
          }
        } catch {
          // detection errors are transient; keep scanning
        }
        scanLoopRef.current = window.requestAnimationFrame(loop);
      };
      scanLoopRef.current = window.requestAnimationFrame(loop);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Camera access failed.";
      setErrorMsg(
        msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("denied")
          ? "Camera permission was denied. Please allow camera access and try again."
          : "Could not start the camera. " + msg,
      );
      setPhase("error");
    }
  }

  function stopCamera() {
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  useEffect(() => {
    void startCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleManualSubmit() {
    if (!manualPayload.trim()) {
      toast.error("Paste the QR code value first.");
      return;
    }
    const parsed = parsePayload(manualPayload.trim());
    if (!parsed) {
      toast.error("Invalid QR code value.");
      return;
    }
    setPhase("gps");
    const gps = await getGps();
    await register(parsed.nonce, parsed.signature, gps);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary" />
            Scan Attendance QR Code
          </h3>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Scanning */}
          {(phase === "scanning" || phase === "idle") && (
            <div className="space-y-3">
              <div className="relative aspect-square w-full max-w-xs mx-auto rounded-xl overflow-hidden bg-black border border-border">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 border-2 border-primary/70 rounded-xl relative">
                    <ScanLine className="absolute top-1/2 left-0 w-full h-8 text-primary/40 -translate-y-1/2" />
                  </div>
                </div>
              </div>
              <p className="text-center text-sm text-muted-foreground flex items-center justify-center gap-1.5">
                <Camera className="w-4 h-4" />
                Point your camera at the displayed QR code…
              </p>
            </div>
          )}

          {/* GPS capture */}
          {phase === "gps" && (
            <div className="py-8 text-center space-y-3">
              <MapPin className="w-10 h-10 text-primary mx-auto animate-pulse" />
              <p className="text-sm font-medium text-foreground">Verifying your location…</p>
              <p className="text-xs text-muted-foreground">
                Please allow location access so we can confirm you are at an authorised site.
              </p>
            </div>
          )}

          {/* Submitting */}
          {phase === "submitting" && (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-primary mx-auto animate-spin" />
              <p className="text-sm font-medium text-foreground">Registering your attendance…</p>
            </div>
          )}

          {/* Success */}
          {phase === "success" && result && (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                </div>
                <h4 className="text-lg font-bold text-foreground">Attendance Successful</h4>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm">
                <Row label="Action" value={result.action} />
                <Row label="Location" value={result.location_name} />
                <Row
                  label="QR Status"
                  value={result.qr_status}
                  tone={result.qr_status === "verified" ? "positive" : "warning"}
                />
                <Row
                  label="GPS Status"
                  value={result.gps_status}
                  tone={result.gps_status === "verified" ? "positive" : "warning"}
                />
                {result.distance_m != null && (
                  <Row label="Distance" value={`${Math.round(result.distance_m)} m`} />
                )}
                <Row label="Time" value={new Date(result.time).toLocaleString("en-GB")} />
                <Row label="Reference" value={result.reference_no} mono />
              </div>
              <PrimaryButton className="w-full" onClick={onClose}>
                Done
              </PrimaryButton>
            </div>
          )}

          {/* Error */}
          {phase === "error" && (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
                <h4 className="text-lg font-bold text-foreground">Registration Failed</h4>
                <p className="text-sm text-muted-foreground px-4">{errorMsg}</p>
              </div>
              <div className="flex gap-2">
                <SecondaryButton className="flex-1" onClick={() => void startCamera()}>
                  Try Again
                </SecondaryButton>
                <PrimaryButton className="flex-1" onClick={onClose}>
                  Close
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* Unsupported browser */}
          {phase === "unsupported" && (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
                <h4 className="text-base font-bold text-foreground">Camera Scanner Unavailable</h4>
                <p className="text-sm text-muted-foreground">
                  Your browser does not support QR scanning. Use Chrome or Edge on mobile, or paste
                  the QR code value below.
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">
                  Manual QR Code Value
                </label>
                <textarea
                  rows={3}
                  value={manualPayload}
                  onChange={(e) => setManualPayload(e.target.value)}
                  placeholder="Paste the QR code payload here…"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-mono resize-none focus:ring-2 focus:ring-primary"
                />
                <PrimaryButton className="w-full" onClick={handleManualSubmit}>
                  Submit Manually
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  tone,
  mono,
}: {
  label: string;
  value: string;
  tone?: "positive" | "warning";
  mono?: boolean;
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-600 font-semibold"
      : tone === "warning"
        ? "text-amber-600 font-semibold"
        : "text-foreground";
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`${toneClass} ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}
