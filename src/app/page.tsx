"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sun, Moon, Undo2, RefreshCw, Check, Loader2 } from "lucide-react";
import JSZip from "jszip";
import { ThemeLogo } from "@/components/ThemeLogo";
import { UploadScreen, type QuickPreset } from "@/components/UploadScreen";
import { CanvasStage } from "@/components/CanvasStage";
import { InspectorPanel } from "@/components/InspectorPanel";
import { processRemoveBackground } from "@/lib/removeBg";
import { loadImage, renderComposition, canvasToBlob } from "@/lib/canvasRender";
import type {
  BatchItem,
  CheckerMode,
  EditorSettings,
  InspectorTab,
  ModelPreset,
  ToolMode,
} from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

export default function HomePage() {
  const [isDark, setIsDark] = useState(true);
  const [selectedModel, setSelectedModel] = useState<ModelPreset>("balanced");
  const [batch, setBatch] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<InspectorTab>("potong");
  const [toolMode, setToolMode] = useState<ToolMode>("compare");
  const [checkerMode, setCheckerMode] = useState<CheckerMode>("dark");
  const [brushSize, setBrushSize] = useState(28);
  const [brushHardness, setBrushHardness] = useState(80);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const cutoutMapRef = useRef<Record<string, HTMLCanvasElement>>({});
  const originalCutoutRef = useRef<Record<string, HTMLCanvasElement>>({});
  const historyRef = useRef<Record<string, HTMLCanvasElement[]>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [revision, setRevision] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("zx-cut-theme");
    const dark = saved ? saved === "dark" : true;
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("zx-cut-theme", next ? "dark" : "light");
      showToast(next ? "Mode gelap aktif" : "Mode terang aktif");
      return next;
    });
  }, [showToast]);

  const handleUndo = useCallback(() => {
    if (!activeId) return;
    const stack = historyRef.current[activeId];
    if (!stack || stack.length === 0) return;
    const previous = stack.pop();
    if (previous) {
      cutoutMapRef.current[activeId] = previous;
      setRevision((r) => r + 1);
      showToast("Sapuan kuas dibatalkan");
    }
  }, [activeId, showToast]);

  const handleFilesSelected = useCallback(
    async (files: File[], quickPreset: QuickPreset) => {
      if (quickPreset === "pasfoto") {
        setSettings({
          ...DEFAULT_SETTINGS,
          canvasRatio: "3:4",
          backgroundMode: "solid",
          solidColor: "#D01920",
          showPasFotoGuide: true,
        });
        setActiveTab("potong");
      } else if (quickPreset === "sticker") {
        setSettings({
          ...DEFAULT_SETTINGS,
          backgroundMode: "transparent",
          strokeEnabled: true,
          strokeWidth: 10,
          strokeColor: "#FFFFFF",
        });
        setActiveTab("efek");
      } else if (quickPreset === "transparent") {
        setSettings({
          ...DEFAULT_SETTINGS,
          backgroundMode: "transparent",
        });
        setActiveTab("latar");
      }

      const newItems: BatchItem[] = files.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: file.name,
        width: 0,
        height: 0,
        originalUrl: URL.createObjectURL(file),
        cutoutUrl: null,
        status: "pending",
        progress: 0,
        progressLabel: "Menunggu antrean...",
      }));

      setBatch(newItems);
      setActiveId(newItems[0].id);

      for (const item of newItems) {
        setBatch((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: "processing", progress: 2 } : it
          )
        );

        try {
          const origImg = await loadImage(item.originalUrl);
          const blob = await processRemoveBackground(
            item.file,
            selectedModel,
            (progress, label) => {
              setBatch((prev) =>
                prev.map((it) =>
                  it.id === item.id
                    ? { ...it, progress, progressLabel: label }
                    : it
                )
              );
            }
          );

          const cutoutUrl = URL.createObjectURL(blob);
          const cutoutImg = await loadImage(cutoutUrl);

          const workCanvas = document.createElement("canvas");
          workCanvas.width = cutoutImg.width;
          workCanvas.height = cutoutImg.height;
          workCanvas.getContext("2d")?.drawImage(cutoutImg, 0, 0);

          const backupCanvas = document.createElement("canvas");
          backupCanvas.width = cutoutImg.width;
          backupCanvas.height = cutoutImg.height;
          backupCanvas.getContext("2d")?.drawImage(cutoutImg, 0, 0);

          cutoutMapRef.current[item.id] = workCanvas;
          originalCutoutRef.current[item.id] = backupCanvas;
          historyRef.current[item.id] = [];

          setBatch((prev) =>
            prev.map((it) =>
              it.id === item.id
                ? {
                    ...it,
                    width: origImg.width,
                    height: origImg.height,
                    cutoutUrl,
                    status: "done",
                    progress: 100,
                    progressLabel: "Selesai",
                  }
                : it
            )
          );
          setRevision((r) => r + 1);
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Gagal memproses foto.";
          setBatch((prev) =>
            prev.map((it) =>
              it.id === item.id
                ? { ...it, status: "error", progressLabel: msg, error: msg }
                : it
            )
          );
        }
      }
    },
    [selectedModel]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "d") {
        toggleTheme();
      } else if (key === "v" && activeId) {
        setToolMode("compare");
      } else if (key === "e" && activeId) {
        setToolMode("erase");
        setActiveTab("potong");
      } else if (key === "b" && activeId) {
        setToolMode("restore");
        setActiveTab("potong");
      } else if (key === "c" && activeId) {
        setSettings((prev) => ({
          ...prev,
          showPasFotoGuide: !prev.showPasFotoGuide,
        }));
      } else if ((e.ctrlKey || e.metaKey) && key === "z" && activeId) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, toggleTheme, handleUndo]);

  // Clipboard Ctrl+V paste on home screen
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (activeId) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        showToast("Foto ditempel dari clipboard");
        void handleFilesSelected(files.slice(0, 5), "none");
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [activeId, handleFilesSelected, showToast]);

  const handleBrushCommit = (updatedCanvas: HTMLCanvasElement) => {
    if (!activeId) return;
    const current = cutoutMapRef.current[activeId];
    if (current) {
      const snapshot = document.createElement("canvas");
      snapshot.width = current.width;
      snapshot.height = current.height;
      snapshot.getContext("2d")?.drawImage(current, 0, 0);
      const stack = historyRef.current[activeId] ?? [];
      stack.push(snapshot);
      if (stack.length > 15) stack.shift();
      historyRef.current[activeId] = stack;
    }

    const next = document.createElement("canvas");
    next.width = updatedCanvas.width;
    next.height = updatedCanvas.height;
    next.getContext("2d")?.drawImage(updatedCanvas, 0, 0);
    cutoutMapRef.current[activeId] = next;
    setRevision((r) => r + 1);
  };

  const handleResetCutout = () => {
    if (!activeId) return;
    const backup = originalCutoutRef.current[activeId];
    if (!backup) return;
    const clone = document.createElement("canvas");
    clone.width = backup.width;
    clone.height = backup.height;
    clone.getContext("2d")?.drawImage(backup, 0, 0);
    cutoutMapRef.current[activeId] = clone;
    historyRef.current[activeId] = [];
    setRevision((r) => r + 1);
    showToast("Sapuan kuas direset");
  };

  const handleDownloadCurrent = async () => {
    const activeItem = batch.find((b) => b.id === activeId);
    const cutout = activeId ? cutoutMapRef.current[activeId] : null;
    if (!activeItem || !cutout) return;
    setIsExporting(true);
    try {
      const canvas = await renderComposition(
        activeItem.originalUrl,
        cutout,
        settings,
        true
      );
      const blob = await canvasToBlob(
        canvas,
        settings.exportFormat,
        settings.exportQuality
      );
      const ext = settings.exportFormat === "jpeg" ? "jpg" : settings.exportFormat;
      const base = activeItem.name.replace(/\.[^/.]+$/, "");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}-zxcut.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Foto disimpan (EXIF bersih)");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadZip = async () => {
    const doneItems = batch.filter((b) => b.status === "done");
    if (doneItems.length === 0) return;
    setIsExporting(true);
    try {
      const zip = new JSZip();
      const ext = settings.exportFormat === "jpeg" ? "jpg" : settings.exportFormat;
      for (const item of doneItems) {
        const cutout = cutoutMapRef.current[item.id];
        if (!cutout) continue;
        const canvas = await renderComposition(
          item.originalUrl,
          cutout,
          settings,
          true
        );
        const blob = await canvasToBlob(
          canvas,
          settings.exportFormat,
          settings.exportQuality
        );
        const base = item.name.replace(/\.[^/.]+$/, "");
        zip.file(`${base}-zxcut.${ext}`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "zxcut-batch.zip";
      a.click();
      URL.revokeObjectURL(url);
      showToast(`${doneItems.length} foto disimpan (.zip)`);
    } finally {
      setIsExporting(false);
    }
  };

  const resetAll = () => {
    batch.forEach((b) => {
      URL.revokeObjectURL(b.originalUrl);
      if (b.cutoutUrl) URL.revokeObjectURL(b.cutoutUrl);
    });
    cutoutMapRef.current = {};
    originalCutoutRef.current = {};
    historyRef.current = {};
    setBatch([]);
    setActiveId(null);
    setToolMode("compare");
  };

  const activeItem = batch.find((b) => b.id === activeId) ?? null;
  const activeCutout = activeId ? cutoutMapRef.current[activeId] ?? null : null;
  const batchDoneCount = batch.filter((b) => b.status === "done").length;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-4">
        <div className="flex items-center gap-4 min-w-0">
          <ThemeLogo />
          {activeItem && activeItem.width > 0 && (
            <span className="hidden truncate font-mono text-xs text-muted sm:inline">
              {activeItem.width} × {activeItem.height} px
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeItem && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                title="Batal sapuan kuas (Ctrl+Z)"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-canvas px-2.5 text-xs text-muted transition-all hover:text-ink active:scale-95"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Batal</span>
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-canvas px-2.5 text-xs text-ink transition-all hover:border-muted active:scale-95"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ganti foto</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            title="Ubah tema Gelap/Terang (D)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 text-xs text-ink transition-all hover:border-muted active:scale-95"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden font-mono text-[10px] text-muted sm:inline">
              D
            </span>
          </button>
        </div>
      </header>

      {!activeItem ? (
        <main className="flex flex-1 flex-col">
          <UploadScreen
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            onFilesSelected={handleFilesSelected}
          />
        </main>
      ) : (
        <main className="flex flex-1 flex-col lg:flex-row">
          <div className="flex flex-1 flex-col min-w-0">
            {activeItem.status === "processing" || activeItem.status === "pending" ? (
              <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6">
                <img
                  src={activeItem.originalUrl}
                  alt="Sedang diproses"
                  className="max-h-[58vh] w-auto rounded-xl object-contain opacity-30 blur-[2px] transition-opacity"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-full max-w-xs rounded-xl border border-line bg-surface/95 p-5">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent" />
                    <p className="mt-3 text-sm font-medium text-ink">
                      {activeItem.progressLabel}
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full bg-accent transition-all duration-200"
                        style={{ width: `${activeItem.progress}%` }}
                      />
                    </div>
                    <p className="mt-2 font-mono text-xs text-muted">
                      {activeItem.progress}%
                    </p>
                  </div>
                </div>
              </div>
            ) : activeItem.status === "error" ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <p className="text-sm font-medium text-accent">
                  Foto gagal diproses
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted">
                  {activeItem.error ||
                    "Coba ganti ke kualitas Cepat atau gunakan foto lain."}
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-4 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-accent-fg active:scale-95"
                >
                  Pilih foto lain
                </button>
              </div>
            ) : (
              <CanvasStage
                originalUrl={activeItem.originalUrl}
                cutoutCanvas={activeCutout}
                settings={settings}
                toolMode={toolMode}
                checkerMode={checkerMode}
                brushSize={brushSize}
                brushHardness={brushHardness}
                onBrushCommit={handleBrushCommit}
                revision={revision}
              />
            )}

            {batch.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto border-t border-line bg-surface px-3 py-2">
                {batch.map((item) => {
                  const selected = item.id === activeId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border transition-colors ${
                        selected ? "border-accent" : "border-line"
                      }`}
                    >
                      <img
                        src={item.originalUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                      {item.status === "done" && (
                        <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                      {item.status === "processing" && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2 text-[11px] text-muted">
              <div className="flex items-center gap-2">
                <span>Kotak pratinjau:</span>
                {(["dark", "gray", "light"] as CheckerMode[]).map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    onClick={() => setCheckerMode(cm)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] transition-all active:scale-95 ${
                      checkerMode === cm
                        ? "border-accent bg-accent/10 text-ink"
                        : "border-line hover:text-ink"
                    }`}
                  >
                    {cm === "dark" ? "Gelap" : cm === "gray" ? "Abu" : "Terang"}
                  </button>
                ))}
              </div>
              <div className="hidden font-mono sm:block">
                V Geser · E Hapus · B Pulih · C Panduan · D Tema
              </div>
            </div>
          </div>

          <InspectorPanel
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            settings={settings}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            toolMode={toolMode}
            onChangeToolMode={setToolMode}
            brushSize={brushSize}
            onChangeBrushSize={setBrushSize}
            brushHardness={brushHardness}
            onChangeBrushHardness={setBrushHardness}
            onResetCutout={handleResetCutout}
            onDownloadCurrent={handleDownloadCurrent}
            onDownloadZip={handleDownloadZip}
            batchDoneCount={batchDoneCount}
            isExporting={isExporting}
          />
        </main>
      )}

      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink shadow-md">
          {toast}
        </div>
      )}
    </div>
  );
}
