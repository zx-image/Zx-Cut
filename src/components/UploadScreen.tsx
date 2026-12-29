"use client";

import { useRef, useState } from "react";
import { Upload, UserSquare2, Sticker, Scissors } from "lucide-react";
import type { ModelPreset } from "@/lib/types";
import { MODEL_OPTIONS } from "@/lib/types";

export type QuickPreset = "none" | "pasfoto" | "sticker" | "transparent";

interface UploadScreenProps {
  selectedModel: ModelPreset;
  onSelectModel: (m: ModelPreset) => void;
  onFilesSelected: (files: File[], quickPreset: QuickPreset) => void;
}

export function UploadScreen({
  selectedModel,
  onSelectModel,
  onFilesSelected,
}: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<QuickPreset>("none");

  const handleFiles = (fileList: FileList | null, preset: QuickPreset) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 5);
    if (valid.length > 0) {
      onFilesSelected(valid, preset);
    }
  };

  const triggerWithPreset = (preset: QuickPreset) => {
    setPendingPreset(preset);
    inputRef.current?.click();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-10">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files, pendingPreset);
          e.target.value = "";
        }}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Main Dropzone Column */}
        <div className="flex flex-col gap-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files, "none");
            }}
            onClick={() => triggerWithPreset("none")}
            className={`dropzone-grid relative flex min-h-[280px] sm:min-h-[340px] cursor-pointer flex-col items-center justify-center rounded-studio border border-dashed bg-surface px-6 py-10 text-center transition-colors ${
              isDragging
                ? "border-accent bg-elevated"
                : "border-line hover:border-muted"
            }`}
          >
            {/* Subtle corner crop marks */}
            <span className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l border-t border-muted/50" />
            <span className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r border-t border-muted/50" />
            <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l border-muted/50" />
            <span className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b border-r border-muted/50" />

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-studio border border-line bg-elevated text-ink">
              <Upload className="h-5 w-5" strokeWidth={1.75} />
            </div>

            <h1 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              Tarik atau pilih foto untuk diproses
            </h1>
            <p className="mt-1.5 max-w-md text-xs text-muted sm:text-sm">
              JPG, PNG, atau WebP. Bisa pilih 1 sampai 5 foto sekaligus. Foto tetap di perangkatmu dan tidak diunggah ke server.
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerWithPreset("none");
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-studio bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-surface"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              Pilih foto dari perangkat
            </button>
          </div>

          {/* Quick-Start Presets */}
          <div>
            <p className="mb-2.5 text-xs font-medium text-muted">
              Mulai cepat
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => triggerWithPreset("pasfoto")}
                className="flex items-start gap-3 rounded-studio border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent"
              >
                <UserSquare2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.6} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Pas Foto 3×4</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Langsung latar merah & garis panduan wajah
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerWithPreset("sticker")}
                className="flex items-start gap-3 rounded-studio border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent"
              >
                <Sticker className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.6} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Stiker Outline</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Garis tepi putih siap jadi stiker WA / thumbnail
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerWithPreset("transparent")}
                className="flex items-start gap-3 rounded-studio border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent"
              >
                <Scissors className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.6} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Hapus BG Polos</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Potongan transparan resolusi asli (PNG)
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Plain-language Quality Selector */}
        <aside className="flex flex-col justify-between rounded-studio border border-line bg-surface p-4 sm:p-5">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Kualitas potongan
            </h2>
            <p className="mt-1 text-xs text-muted">
              Pilih sesuai kebutuhan. File cuma diunduh sekali, lalu tersimpan otomatis di browser.
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              {MODEL_OPTIONS.map((opt) => {
                const active = selectedModel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectModel(opt.id)}
                    className={`flex flex-col rounded-studio border p-3 text-left transition-colors ${
                      active
                        ? "border-accent bg-elevated"
                        : "border-line bg-canvas hover:border-muted"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full border ${
                            active
                              ? "border-accent bg-accent"
                              : "border-muted bg-transparent"
                          }`}
                        />
                        <span className="text-sm font-medium text-ink">
                          {opt.label}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-muted">
                        {opt.sizeLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 pl-4 text-xs leading-relaxed text-muted">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
            Hasil bersih tanpa watermark bawaan. Data lokasi kamera (EXIF) otomatis dihapus saat kamu mengunduh hasil.
          </div>
        </aside>
      </div>
    </div>
  );
}
