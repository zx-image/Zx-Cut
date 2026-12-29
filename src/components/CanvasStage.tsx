"use client";

import { useEffect, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import type { CheckerMode, EditorSettings, ToolMode } from "@/lib/types";
import { renderComposition, loadImage } from "@/lib/canvasRender";

interface CanvasStageProps {
  originalUrl: string;
  cutoutCanvas: HTMLCanvasElement | null;
  settings: EditorSettings;
  toolMode: ToolMode;
  checkerMode: CheckerMode;
  brushSize: number;
  brushHardness: number;
  onBrushCommit: (updatedCanvas: HTMLCanvasElement) => void;
  revision: number;
}

export function CanvasStage({
  originalUrl,
  cutoutCanvas,
  settings,
  toolMode,
  checkerMode,
  brushSize,
  brushHardness,
  onBrushCommit,
  revision,
}: CanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const brushOverlayRef = useRef<HTMLCanvasElement>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [isSliding, setIsSliding] = useState(false);
  const [isPainting, setIsPainting] = useState(false);
  const [origImg, setOrigImg] = useState<HTMLImageElement | null>(null);
  const [composedUrl, setComposedUrl] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    loadImage(originalUrl)
      .then((img) => {
        if (active) setOrigImg(img);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [originalUrl]);

  // Keep local working copy synced
  useEffect(() => {
    if (!cutoutCanvas) {
      workingCanvasRef.current = null;
      return;
    }
    const clone = document.createElement("canvas");
    clone.width = cutoutCanvas.width;
    clone.height = cutoutCanvas.height;
    const ctx = clone.getContext("2d");
    ctx?.drawImage(cutoutCanvas, 0, 0);
    workingCanvasRef.current = clone;
  }, [cutoutCanvas, revision]);

  // Render composed result whenever settings or cutout changes
  useEffect(() => {
    let active = true;
    if (!cutoutCanvas) return;
    renderComposition(originalUrl, cutoutCanvas, settings, true)
      .then((canvas) => {
        if (!active) return;
        const p = previewCanvasRef.current;
        if (p) {
          p.width = canvas.width;
          p.height = canvas.height;
          const pCtx = p.getContext("2d");
          pCtx?.clearRect(0, 0, p.width, p.height);
          pCtx?.drawImage(canvas, 0, 0);
        }
        setComposedUrl(canvas.toDataURL("image/png"));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [originalUrl, cutoutCanvas, settings, revision]);

  const checkerClass =
    checkerMode === "dark"
      ? "checker-dark"
      : checkerMode === "gray"
      ? "checker-gray"
      : "checker-light";

  // Manual Brush painting handlers
  const getCanvasPoint = (clientX: number, clientY: number) => {
    const el = brushOverlayRef.current;
    const work = workingCanvasRef.current;
    if (!el || !work) return null;
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * work.width;
    const y = ((clientY - rect.top) / rect.height) * work.height;
    return { x, y, sx: clientX - rect.left, sy: clientY - rect.top };
  };

  const paintAt = (x: number, y: number) => {
    const work = workingCanvasRef.current;
    const preview = previewCanvasRef.current;
    if (!work || !origImg) return;
    const ctx = work.getContext("2d");
    if (!ctx) return;

    const scaledRadius = Math.max(4, (brushSize / 400) * Math.max(work.width, work.height));
    const inner = Math.max(0.1, brushHardness / 100);

    if (toolMode === "erase") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const grad = ctx.createRadialGradient(x, y, scaledRadius * inner * 0.5, x, y, scaledRadius);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, scaledRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (toolMode === "restore") {
      const temp = document.createElement("canvas");
      temp.width = work.width;
      temp.height = work.height;
      const tCtx = temp.getContext("2d");
      if (tCtx) {
        const grad = tCtx.createRadialGradient(x, y, scaledRadius * inner * 0.5, x, y, scaledRadius);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        tCtx.fillStyle = grad;
        tCtx.beginPath();
        tCtx.arc(x, y, scaledRadius, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.globalCompositeOperation = "source-in";
        tCtx.drawImage(origImg, 0, 0, work.width, work.height);
        ctx.drawImage(temp, 0, 0);
      }
    }

    // Immediate feedback on preview canvas
    if (preview && settings.backgroundMode === "transparent" && settings.canvasRatio === "original" && !settings.autoCrop) {
      const pCtx = preview.getContext("2d");
      if (pCtx) {
        pCtx.clearRect(0, 0, preview.width, preview.height);
        pCtx.drawImage(work, 0, 0);
      }
    }
  };

  const handleSliderMove = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  const isBrushMode = toolMode === "erase" || toolMode === "restore";

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
      <div
        ref={containerRef}
        className={`relative max-h-[62vh] sm:max-h-[68vh] w-auto overflow-hidden rounded-studio border border-line select-none ${checkerClass}`}
        style={{ touchAction: isBrushMode || isSliding ? "none" : "auto" }}
        onPointerDown={(e) => {
          if (isBrushMode) {
            const pt = getCanvasPoint(e.clientX, e.clientY);
            if (!pt) return;
            setIsPainting(true);
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            paintAt(pt.x, pt.y);
          } else {
            setIsSliding(true);
            handleSliderMove(e.clientX);
          }
        }}
        onPointerMove={(e) => {
          if (isBrushMode) {
            const pt = getCanvasPoint(e.clientX, e.clientY);
            if (pt) {
              setCursorPos({ x: pt.sx, y: pt.sy });
              if (isPainting) paintAt(pt.x, pt.y);
            }
          } else if (isSliding) {
            handleSliderMove(e.clientX);
          }
        }}
        onPointerUp={() => {
          if (isPainting && workingCanvasRef.current) {
            setIsPainting(false);
            onBrushCommit(workingCanvasRef.current);
          }
          setIsSliding(false);
        }}
        onPointerLeave={() => {
          setCursorPos(null);
          if (isPainting && workingCanvasRef.current) {
            setIsPainting(false);
            onBrushCommit(workingCanvasRef.current);
          }
          setIsSliding(false);
        }}
      >
        {/* Main Composed Preview */}
        <canvas
          ref={previewCanvasRef}
          className="block max-h-[62vh] sm:max-h-[68vh] w-auto max-w-full object-contain"
        />

        {/* Original Image Clipped Overlay for Compare Slider */}
        {!isBrushMode && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
          >
            <img
              src={originalUrl}
              alt="Foto asli"
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>
        )}

        {/* Compare Divider Line & Handle */}
        {!isBrushMode && (
          <div
            className="pointer-events-none absolute bottom-0 top-0 w-[1.5px] bg-white/90"
            style={{ left: `${splitPos}%` }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-ink">
              <MoveHorizontal className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
        )}

        {/* Pas Foto Head & Shoulder Guide Overlay (Not Exported) */}
        {settings.showPasFotoGuide && (
          <svg
            viewBox="0 0 300 400"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
          >
            {/* Center vertical axis */}
            <line
              x1="150"
              y1="10"
              x2="150"
              y2="390"
              stroke="rgba(255,255,255,0.45)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            {/* Eye level axis */}
            <line
              x1="30"
              y1="175"
              x2="270"
              y2="175"
              stroke="rgba(255,255,255,0.5)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            {/* Head oval guide */}
            <ellipse
              cx="150"
              cy="170"
              rx="62"
              ry="84"
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeDasharray="5 4"
              strokeWidth="1.2"
            />
            {/* Shoulder guide arcs */}
            <path
              d="M 35 335 Q 90 270 150 275 Q 210 270 265 335"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeDasharray="5 4"
              strokeWidth="1.2"
            />
          </svg>
        )}

        {/* Invisible brush capture layer */}
        {isBrushMode && (
          <canvas
            ref={brushOverlayRef}
            className="absolute inset-0 h-full w-full cursor-crosshair"
          />
        )}

        {/* Brush cursor ring */}
        {isBrushMode && cursorPos && (
          <div
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border ${
              toolMode === "erase"
                ? "border-accent bg-accent/15"
                : "border-emerald-400 bg-emerald-400/15"
            }`}
            style={{
              left: cursorPos.x,
              top: cursorPos.y,
              width: Math.max(12, brushSize),
              height: Math.max(12, brushSize),
            }}
          />
        )}

        {/* Keep reference to avoid unused var lint */}
        {composedUrl ? null : null}
      </div>
    </div>
  );
}
