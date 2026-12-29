"use client";

import { useRef } from "react";
import { Download, FolderArchive, ImagePlus, RotateCcw } from "lucide-react";
import type {
  CanvasRatio,
  EditorSettings,
  ExportFormat,
  InspectorTab,
  ToolMode,
} from "@/lib/types";
import { GRADIENT_PRESETS, RATIO_OPTIONS } from "@/lib/types";

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  settings: EditorSettings;
  onUpdateSettings: (patch: Partial<EditorSettings>) => void;
  toolMode: ToolMode;
  onChangeToolMode: (m: ToolMode) => void;
  brushSize: number;
  onChangeBrushSize: (v: number) => void;
  brushHardness: number;
  onChangeBrushHardness: (v: number) => void;
  onResetCutout: () => void;
  onDownloadCurrent: () => void;
  onDownloadZip: () => void;
  batchDoneCount: number;
  isExporting: boolean;
}

const SOLID_SWATCHES = [
  { label: "Putih", value: "#FFFFFF" },
  { label: "Hitam", value: "#121214" },
  { label: "Merah Pas Foto", value: "#D01920" },
  { label: "Biru Pas Foto", value: "#0F52BA" },
  { label: "Abu Studio", value: "#3F3F46" },
];

const STROKE_SWATCHES = ["#FFFFFF", "#121214", "#D01920", "#0F52BA", "#FACC15"];

export function InspectorPanel({
  activeTab,
  onChangeTab,
  settings,
  onUpdateSettings,
  toolMode,
  onChangeToolMode,
  brushSize,
  onChangeBrushSize,
  brushHardness,
  onChangeBrushHardness,
  onResetCutout,
  onDownloadCurrent,
  onDownloadZip,
  batchDoneCount,
  isExporting,
}: InspectorPanelProps) {
  const bgFileRef = useRef<HTMLInputElement>(null);

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: "potong", label: "Potong" },
    { id: "latar", label: "Latar" },
    { id: "efek", label: "Efek" },
    { id: "export", label: "Export" },
  ];

  const handleBgUpload = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateSettings({ backgroundMode: "image", customBgUrl: url });
  };

  return (
    <aside className="flex w-full flex-col border-t border-line bg-surface lg:w-[340px] lg:border-l lg:border-t-0">
      {/* Tabs */}
      <div className="grid grid-cols-4 border-b border-line">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`border-b-2 py-3 text-xs font-medium transition-colors sm:text-sm ${
                active
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === "potong" && (
          <>
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink">Kuas perapian</h3>
                <span className="font-mono text-[11px] text-muted">
                  {toolMode === "erase"
                    ? "Mode hapus"
                    : toolMode === "restore"
                    ? "Mode pulih"
                    : "Bandingkan"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeToolMode("compare")}
                  className={`rounded-studio border py-2 text-xs font-medium transition-colors ${
                    toolMode === "compare"
                      ? "border-accent bg-elevated text-ink"
                      : "border-line bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  Geser (V)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolMode("erase")}
                  className={`rounded-studio border py-2 text-xs font-medium transition-colors ${
                    toolMode === "erase"
                      ? "border-accent bg-elevated text-ink"
                      : "border-line bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  Hapus (E)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolMode("restore")}
                  className={`rounded-studio border py-2 text-xs font-medium transition-colors ${
                    toolMode === "restore"
                      ? "border-accent bg-elevated text-ink"
                      : "border-line bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  Pulih (B)
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-muted">Ukuran kuas</span>
                    <span className="font-mono text-ink">{brushSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={96}
                    value={brushSize}
                    onChange={(e) => onChangeBrushSize(Number(e.target.value))}
                    className="studio-slider"
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-muted">Kekerasan tepi</span>
                    <span className="font-mono text-ink">{brushHardness}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={brushHardness}
                    onChange={(e) => onChangeBrushHardness(Number(e.target.value))}
                    className="studio-slider"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={onResetCutout}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-studio border border-line bg-canvas py-2 text-xs font-medium text-ink transition-colors hover:border-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset sapuan kuas
              </button>
            </section>

            <section className="border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold text-ink">
                Preset pas foto
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {RATIO_OPTIONS.filter((r) => r.isPasFoto).map((r) => {
                  const active = settings.canvasRatio === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          canvasRatio: r.id,
                          showPasFotoGuide: true,
                          backgroundMode:
                            settings.backgroundMode === "transparent"
                              ? "solid"
                              : settings.backgroundMode,
                        })
                      }
                      className={`rounded-studio border py-2 text-xs font-medium transition-colors ${
                        active
                          ? "border-accent bg-elevated text-ink"
                          : "border-line bg-canvas text-muted hover:text-ink"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>

              <label className="mt-3 flex cursor-pointer items-center justify-between text-xs">
                <span className="text-muted">Garis panduan wajah & bahu</span>
                <input
                  type="checkbox"
                  checked={settings.showPasFotoGuide}
                  onChange={(e) =>
                    onUpdateSettings({ showPasFotoGuide: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#9E1C28]"
                />
              </label>

              <label className="mt-2.5 flex cursor-pointer items-center justify-between text-xs">
                <span className="text-muted">Auto-crop area kosong</span>
                <input
                  type="checkbox"
                  checked={settings.autoCrop}
                  onChange={(e) =>
                    onUpdateSettings({ autoCrop: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#9E1C28]"
                />
              </label>
            </section>
          </>
        )}

        {activeTab === "latar" && (
          <>
            <section>
              <h3 className="mb-2 text-xs font-semibold text-ink">
                Mode latar belakang
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "transparent", label: "Transparan" },
                  { id: "solid", label: "Warna solid" },
                  { id: "gradient", label: "Gradasi" },
                  { id: "bokeh", label: "Blur asli (Bokeh)" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        backgroundMode: m.id as EditorSettings["backgroundMode"],
                      })
                    }
                    className={`rounded-studio border py-2 text-xs font-medium transition-colors ${
                      settings.backgroundMode === m.id
                        ? "border-accent bg-elevated text-ink"
                        : "border-line bg-canvas text-muted hover:text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </section>

            {settings.backgroundMode === "solid" && (
              <section className="border-t border-line pt-4">
                <h3 className="mb-2 text-xs font-semibold text-ink">
                  Pilih warna solid
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {SOLID_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        onUpdateSettings({ solidColor: sw.value })
                      }
                      className={`h-8 w-8 rounded-studio border ${
                        settings.solidColor.toLowerCase() === sw.value.toLowerCase()
                          ? "border-accent ring-2 ring-accent/40"
                          : "border-line"
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                  <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-studio border border-line bg-canvas px-2 text-xs text-muted hover:text-ink">
                    <span>Lain</span>
                    <input
                      type="color"
                      value={settings.solidColor}
                      onChange={(e) =>
                        onUpdateSettings({ solidColor: e.target.value })
                      }
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </section>
            )}

            {settings.backgroundMode === "gradient" && (
              <section className="border-t border-line pt-4">
                <h3 className="mb-2 text-xs font-semibold text-ink">
                  Preset gradasi
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g.name}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          gradientFrom: g.from,
                          gradientTo: g.to,
                          gradientAngle: g.angle,
                        })
                      }
                      className="flex items-center gap-2 rounded-studio border border-line bg-canvas p-2 text-left text-xs text-ink hover:border-accent"
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-studio border border-line"
                        style={{
                          background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`,
                        }}
                      />
                      <span className="truncate">{g.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {settings.backgroundMode === "bokeh" && (
              <section className="border-t border-line pt-4">
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-muted">Tingkat blur latar</span>
                  <span className="font-mono text-ink">{settings.bokehBlur} px</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={48}
                  value={settings.bokehBlur}
                  onChange={(e) =>
                    onUpdateSettings({ bokehBlur: Number(e.target.value) })
                  }
                  className="studio-slider"
                />
              </section>
            )}

            <section className="border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold text-ink">
                Ganti dengan foto sendiri
              </h3>
              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleBgUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => bgFileRef.current?.click()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-studio border border-line bg-canvas py-2 text-xs font-medium text-ink transition-colors hover:border-accent"
              >
                <ImagePlus className="h-4 w-4 text-accent" />
                Pilih foto latar dari galeri
              </button>
            </section>
          </>
        )}

        {activeTab === "efek" && (
          <>
            <section>
              <label className="mb-2 flex cursor-pointer items-center justify-between text-xs font-semibold text-ink">
                <span>Garis tepi stiker</span>
                <input
                  type="checkbox"
                  checked={settings.strokeEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ strokeEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#9E1C28]"
                />
              </label>
              {settings.strokeEnabled && (
                <div className="space-y-3 pt-1">
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-muted">Ketebalan</span>
                      <span className="font-mono text-ink">
                        {settings.strokeWidth} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={28}
                      value={settings.strokeWidth}
                      onChange={(e) =>
                        onUpdateSettings({ strokeWidth: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {STROKE_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onUpdateSettings({ strokeColor: c })}
                        className={`h-6 w-6 rounded-studio border ${
                          settings.strokeColor === c
                            ? "border-accent ring-2 ring-accent/40"
                            : "border-line"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="border-t border-line pt-4">
              <label className="mb-2 flex cursor-pointer items-center justify-between text-xs font-semibold text-ink">
                <span>Bayangan lembut</span>
                <input
                  type="checkbox"
                  checked={settings.shadowEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ shadowEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#9E1C28]"
                />
              </label>
              {settings.shadowEnabled && (
                <div className="space-y-3 pt-1">
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-muted">Blur</span>
                      <span className="font-mono text-ink">
                        {settings.shadowBlur} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={settings.shadowBlur}
                      onChange={(e) =>
                        onUpdateSettings({ shadowBlur: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-muted">Opasitas</span>
                      <span className="font-mono text-ink">
                        {settings.shadowOpacity}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={90}
                      value={settings.shadowOpacity}
                      onChange={(e) =>
                        onUpdateSettings({ shadowOpacity: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>
              )}
            </section>

            <section className="border-t border-line pt-4">
              <h3 className="mb-3 text-xs font-semibold text-ink">
                Koreksi subjek
              </h3>
              <div className="space-y-3">
                {[
                  { key: "brightness", label: "Kecerahan", value: settings.brightness },
                  { key: "contrast", label: "Kontras", value: settings.contrast },
                  { key: "saturation", label: "Saturasi", value: settings.saturation },
                ].map((sl) => (
                  <div key={sl.key}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted">{sl.label}</span>
                      <span className="font-mono text-ink">
                        {sl.value > 0 ? `+${sl.value}` : sl.value}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      value={sl.value}
                      onChange={(e) =>
                        onUpdateSettings({
                          [sl.key]: Number(e.target.value),
                        } as Partial<EditorSettings>)
                      }
                      className="studio-slider"
                    />
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === "export" && (
          <>
            <section>
              <h3 className="mb-2 text-xs font-semibold text-ink">
                Rasio kanvas
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {RATIO_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ canvasRatio: r.id as CanvasRatio })
                    }
                    className={`rounded-studio border py-1.5 text-xs font-medium transition-colors ${
                      settings.canvasRatio === r.id
                        ? "border-accent bg-elevated text-ink"
                        : "border-line bg-canvas text-muted hover:text-ink"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold text-ink">
                Format file
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {(["png", "jpeg", "webp"] as ExportFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onUpdateSettings({ exportFormat: fmt })}
                    className={`rounded-studio border py-2 text-xs font-medium uppercase transition-colors ${
                      settings.exportFormat === fmt
                        ? "border-accent bg-elevated text-ink"
                        : "border-line bg-canvas text-muted hover:text-ink"
                    }`}
                  >
                    {fmt === "jpeg" ? "JPG" : fmt.toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted">
                Metadata lokasi dan kamera (EXIF) otomatis dihapus saat file diunduh.
              </p>
            </section>

            <section className="border-t border-line pt-4">
              <label className="mb-2 flex cursor-pointer items-center justify-between text-xs font-semibold text-ink">
                <span>Watermark opsional</span>
                <input
                  type="checkbox"
                  checked={settings.watermarkEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ watermarkEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#9E1C28]"
                />
              </label>
              <p className="text-[11px] text-muted">
                Mati secara bawaan. Aktifkan hanya kalau kamu ingin menyematkan teks nama sendiri di sudut foto.
              </p>

              {settings.watermarkEnabled && (
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={settings.watermarkText}
                    onChange={(e) =>
                      onUpdateSettings({ watermarkText: e.target.value })
                    }
                    placeholder="Tulis teks watermark..."
                    className="w-full rounded-studio border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "bottom-right", label: "Kanan bawah" },
                      { id: "bottom-left", label: "Kiri bawah" },
                      { id: "top-right", label: "Kanan atas" },
                      { id: "top-left", label: "Kiri atas" },
                    ].map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            watermarkPosition:
                              pos.id as EditorSettings["watermarkPosition"],
                          })
                        }
                        className={`rounded-studio border py-1.5 text-[11px] font-medium ${
                          settings.watermarkPosition === pos.id
                            ? "border-accent bg-elevated text-ink"
                            : "border-line bg-canvas text-muted hover:text-ink"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted">Transparansi teks</span>
                      <span className="font-mono text-ink">
                        {settings.watermarkOpacity}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={settings.watermarkOpacity}
                      onChange={(e) =>
                        onUpdateSettings({
                          watermarkOpacity: Number(e.target.value),
                        })
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Anchored Download Footer */}
      <div className="border-t border-line bg-surface p-4 space-y-2">
        {batchDoneCount > 1 && (
          <button
            type="button"
            disabled={isExporting}
            onClick={onDownloadZip}
            className="inline-flex w-full items-center justify-center gap-2 rounded-studio border border-line bg-canvas py-2 text-xs font-medium text-ink transition-colors hover:border-muted disabled:opacity-50"
          >
            <FolderArchive className="h-4 w-4" />
            Unduh semua ({batchDoneCount} foto .zip)
          </button>
        )}
        <button
          type="button"
          disabled={isExporting}
          onClick={onDownloadCurrent}
          className="inline-flex w-full items-center justify-center gap-2 rounded-studio bg-accent py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {isExporting
            ? "Menyiapkan file..."
            : `Unduh hasil ${settings.exportFormat === "jpeg" ? "JPG" : settings.exportFormat.toUpperCase()}`}
        </button>
      </div>
    </aside>
  );
}
