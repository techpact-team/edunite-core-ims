/**
 * SignaturePad — lightweight handwritten digital signature canvas.
 * Supports mouse and touch drawing, clear, and export to PNG data URL.
 */
import { useRef, useState, useEffect, useCallback } from "react";
import { Eraser } from "lucide-react";

interface SignaturePadProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
}

export function SignaturePad({ value, onChange, disabled }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const [hasSignature, setHasSignature] = useState(Boolean(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#172B3A";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const getPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = useCallback(
    (e: React.PointerEvent) => {
      if (disabled) return;
      e.preventDefault();
      drawing.current = true;
      lastPoint.current = getPos(e);
      setHasSignature(true);
    },
    [disabled],
  );

  const moveDraw = useCallback(
    (e: React.PointerEvent) => {
      if (!drawing.current || disabled) return;
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx || !lastPoint.current) return;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPoint.current = pos;
    },
    [disabled],
  );

  const endDraw = useCallback(() => {
    if (!drawing.current) return;
    drawing.current = false;
    lastPoint.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Check if canvas is blank (all transparent)
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hasPixels = imageData.data.some((ch) => ch !== 0);
    if (hasPixels) {
      onChange(canvas.toDataURL("image/png"));
    } else {
      onChange(null);
      setHasSignature(false);
    }
  }, [onChange]);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange(null);
  }, [onChange]);

  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-foreground">Employee Signature *</label>
      <div className="relative rounded-lg border-2 border-dashed border-border bg-muted/30 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={400}
          height={140}
          className="w-full h-[140px] touch-none cursor-crosshair"
          style={{ touchAction: "none" }}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerLeave={endDraw}
          onPointerCancel={endDraw}
        />
        {!hasSignature && !disabled && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-xs text-muted-foreground/60">
              Sign here using your mouse or touchscreen
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={clear}
          disabled={disabled || !hasSignature}
          className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-card border border-border px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Clear signature"
        >
          <Eraser className="w-3 h-3" /> Clear
        </button>
      </div>
      {value && (
        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-green inline-block" />
          Signature captured
        </p>
      )}
    </div>
  );
}
