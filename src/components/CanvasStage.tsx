"use client";

import { useEffect, useRef, useState } from "react";
import {
  MoveHorizontal,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Hand,
} from "lucide-react";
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
  const frameRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const brushOverlayRef = useRef<HTMLCanvasElement>(null);
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [splitPos, setSplitPos] = useState(50);
  const [isSliding, setIsSliding] = useState(false);
  const [isPainting, setIsPainting] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panMode, setPanMode] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [origImg, setOrigImg] = useState<HTMLImageElement | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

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

  // Reset zoom when switching image
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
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

  const clampZoom = (v: number) => Math.max(0.5, Math.min(4, Math.round(v * 100) / 100));

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 1) {
        setPan({ x: 0, y: 0 });
        setPanMode(false);
      }
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
  };

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const el = brushOverlayRef.current;
    const work = workingCanvasRef.current;
    if (!el || !work) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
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

    const scaledRadius = Math.max(
      4,
      (brushSize / 400) * Math.max(work.width, work.height)
    );
    const inner = Math.max(0.1, brushHardness / 100);

    if (toolMode === "erase") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const grad = ctx.createRadialGradient(
        x,
        y,
        scaledRadius * inner * 0.5,
        x,
        y,
        scaledRadius
      );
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
        const grad = tCtx.createRadialGradient(
          x,
          y,
          scaledRadius * inner * 0.5,
          x,
          y,
          scaledRadius
        );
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

    if (
      preview &&
      settings.backgroundMode === "transparent" &&
      settings.canvasRatio === "original" &&
      !settings.autoCrop
    ) {
      const pCtx = preview.getContext("2d");
      if (pCtx) {
        pCtx.clearRect(0, 0, preview.width, preview.height);
        pCtx.drawImage(work, 0, 0);
      }
    }
  };

  const updateSliderFromClientX = (clientX: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  const isBrushMode = toolMode === "erase" || toolMode === "restore";

  return (
    <div
      className="relative flex flex-1 flex-col items-center justify-center overflow-hidden p-3 sm:p-6"
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey || zoom > 1) {
          e.preventDefault();
          adjustZoom(e.deltaY < 0 ? 0.2 : -0.2);
        }
      }}
    >
      {/* Zoomed / Pannable Stage */}
      <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden">
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "center center",
            transition: isPanning ? "none" : "transform 120ms ease-out",
          }}
        >
          <div
            ref={frameRef}
            className={`relative overflow-hidden rounded-studio border border-line select-none ${checkerClass} ${
              panMode
                ? "cursor-grab active:cursor-grabbing"
                : isBrushMode
                ? "cursor-crosshair"
                : "cursor-ew-resize"
            }`}
            // Always "none" so mobile browser never hijacks horizontal drag as page scroll
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);

              if (panMode) {
                setIsPanning(true);
                panStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  ox: pan.x,
                  oy: pan.y,
                };
                return;
              }

              if (isBrushMode) {
                const pt = getCanvasPoint(e.clientX, e.clientY);
                if (!pt) return;
                setIsPainting(true);
                paintAt(pt.x, pt.y);
              } else {
                setIsSliding(true);
                updateSliderFromClientX(e.clientX);
              }
            }}
            onPointerMove={(e) => {
              if (panMode && isPanning && panStartRef.current) {
                setPan({
                  x: panStartRef.current.ox + (e.clientX - panStartRef.current.x),
                  y: panStartRef.current.oy + (e.clientY - panStartRef.current.y),
                });
                return;
              }

              if (isBrushMode) {
                const pt = getCanvasPoint(e.clientX, e.clientY);
                if (pt) {
                  setCursorPos({ x: pt.sx, y: pt.sy });
                  if (isPainting) paintAt(pt.x, pt.y);
                }
              } else if (isSliding) {
                updateSliderFromClientX(e.clientX);
              }
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              if (isPanning) {
                setIsPanning(false);
                panStartRef.current = null;
              }
              if (isPainting && workingCanvasRef.current) {
                setIsPainting(false);
                onBrushCommit(workingCanvasRef.current);
              }
              setIsSliding(false);
            }}
            onPointerCancel={() => {
              setIsPanning(false);
              panStartRef.current = null;
              if (isPainting && workingCanvasRef.current) {
                setIsPainting(false);
                onBrushCommit(workingCanvasRef.current);
              }
              setIsSliding(false);
            }}
            onPointerLeave={() => {
              setCursorPos(null);
            }}
          >
            {/* Main Composed Preview */}
            <canvas
              ref={previewCanvasRef}
              className="block max-h-[56vh] sm:max-h-[64vh] w-auto max-w-full object-contain pointer-events-none"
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
                <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 text-ink">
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
                <line
                  x1="150"
                  y1="10"
                  x2="150"
                  y2="390"
                  stroke="rgba(255,255,255,0.45)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <line
                  x1="30"
                  y1="175"
                  x2="270"
                  y2="175"
                  stroke="rgba(255,255,255,0.5)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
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
            {isBrushMode && !panMode && (
              <canvas
                ref={brushOverlayRef}
                className="absolute inset-0 h-full w-full pointer-events-none"
              />
            )}

            {/* Brush cursor ring */}
            {isBrushMode && !panMode && cursorPos && (
              <div
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                  toolMode === "erase"
                    ? "border-accent bg-accent/15"
                    : "border-emerald-400 bg-emerald-400/15"
                }`}
                style={{
                  left: cursorPos.x / zoom,
                  top: cursorPos.y / zoom,
                  width: Math.max(12, brushSize / zoom),
                  height: Math.max(12, brushSize / zoom),
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Floating Compact Zoom & Pan Toolbar */}
      <div className="mt-3 flex items-center gap-1 rounded-studio border border-line bg-surface px-1.5 py-1 text-xs">
        <button
          type="button"
          onClick={() => adjustZoom(-0.25)}
          title="Perkecil"
          className="flex h-7 w-7 items-center justify-center rounded-studio text-muted transition-colors hover:bg-elevated hover:text-ink active:scale-95"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] text-ink">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => adjustZoom(0.25)}
          title="Perbesar"
          className="flex h-7 w-7 items-center justify-center rounded-studio text-muted transition-colors hover:bg-elevated hover:text-ink active:scale-95"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>

        {zoom > 1 && (
          <>
            <span className="mx-0.5 h-4 w-[1px] bg-line" />
            <button
              type="button"
              onClick={() => setPanMode((p) => !p)}
              title="Geser posisi foto saat diperbesar"
              className={`inline-flex h-7 items-center gap-1 rounded-studio px-2 text-[11px] transition-colors active:scale-95 ${
                panMode
                  ? "bg-accent text-accent-fg"
                  : "text-muted hover:bg-elevated hover:text-ink"
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Geser</span>
            </button>
            <button
              type="button"
              onClick={resetView}
              title="Reset zoom ke 100%"
              className="flex h-7 w-7 items-center justify-center rounded-studio text-muted transition-colors hover:bg-elevated hover:text-ink active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
