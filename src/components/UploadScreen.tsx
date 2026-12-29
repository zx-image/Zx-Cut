"use client";

import { useRef, useState } from "react";
import {
  Upload,
  UserSquare2,
  Sticker,
  Scissors,
  MoveHorizontal,
  ShieldCheck,
} from "lucide-react";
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
  const demoRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<QuickPreset>("none");
  const [demoPos, setDemoPos] = useState(50);
  const [isDemoSliding, setIsDemoSliding] = useState(false);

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

  const updateDemoPos = (clientX: number) => {
    const el = demoRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    const pct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    setDemoPos(pct);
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

      {/* Top Grid: Dropzone + Quality Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left Main Column */}
        <div className="flex flex-col gap-5">
          {/* Modernized Dropzone */}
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
            className={`dropzone-grid group relative flex min-h-[260px] sm:min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-surface px-6 py-9 text-center transition-all ${
              isDragging
                ? "border-accent bg-accent/10"
                : "border-line hover:border-accent/60 hover:bg-elevated/40"
            }`}
          >
            {/* Subtle corner marks */}
            <span className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 border-l border-t border-muted/40 transition-colors group-hover:border-accent" />
            <span className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 border-r border-t border-muted/40 transition-colors group-hover:border-accent" />
            <span className="pointer-events-none absolute bottom-3.5 left-3.5 h-4 w-4 border-b border-l border-muted/40 transition-colors group-hover:border-accent" />
            <span className="pointer-events-none absolute bottom-3.5 right-3.5 h-4 w-4 border-b border-r border-muted/40 transition-colors group-hover:border-accent" />

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent transition-transform group-hover:scale-105">
              <Upload className="h-5 w-5" strokeWidth={1.8} />
            </div>

            <h1 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              Tarik atau pilih foto untuk diproses
            </h1>
            <p className="mt-1.5 max-w-md text-xs text-muted sm:text-sm">
              Mendukung JPG, PNG, WebP. Bisa pilih sampai 5 foto sekaligus.
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerWithPreset("none");
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg transition-all hover:bg-accent-hover active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-surface"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              Pilih foto dari perangkat
            </button>

            <p className="mt-3 text-[11px] text-muted">
              Atau tekan <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink">Ctrl+V</span> di PC untuk tempel foto
            </p>
          </div>

          {/* Quick-Start Presets */}
          <div>
            <p className="mb-2.5 text-xs font-medium text-muted">Mulai cepat</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => triggerWithPreset("pasfoto")}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 hover:bg-elevated/60 active:scale-[0.99]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <UserSquare2 className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Pas Foto 3×4</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Latar merah & panduan wajah
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerWithPreset("sticker")}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 hover:bg-elevated/60 active:scale-[0.99]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Sticker className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Stiker Outline</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Garis tepi putih untuk WA & thumbnail
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerWithPreset("transparent")}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 hover:bg-elevated/60 active:scale-[0.99]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Scissors className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Hapus BG Polos</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Potongan transparan resolusi asli
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Interactive Mini Before/After Preview */}
          <div>
            <p className="mb-2.5 text-xs font-medium text-muted">
              Coba geser contoh perbandingan
            </p>
            <div
              ref={demoRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsDemoSliding(true);
                updateDemoPos(e.clientX);
              }}
              onPointerMove={(e) => {
                if (isDemoSliding) updateDemoPos(e.clientX);
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setIsDemoSliding(false);
              }}
              style={{ touchAction: "none" }}
              className="checker-dark relative h-44 sm:h-48 w-full cursor-ew-resize overflow-hidden rounded-xl border border-line select-none"
            >
              {/* After Layer: Clean cutout silhouette on checkerboard */}
              <div className="flex h-full w-full items-end justify-center">
                <svg viewBox="0 0 240 160" className="h-full w-auto" aria-hidden="true">
                  <circle cx="120" cy="58" r="28" fill="#EDEDEF" opacity="0.92" />
                  <path
                    d="M62 160 C62 114, 178 114, 178 160 Z"
                    fill="#EDEDEF"
                    opacity="0.92"
                  />
                  <path
                    d="M104 106 L120 128 L136 106"
                    fill="none"
                    stroke="#9E1C28"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* Before Layer: Clipped with simulated outdoor blurred backdrop */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - demoPos}% 0 0)` }}
              >
                <div
                  className="flex h-full w-full items-end justify-center"
                  style={{
                    background:
                      "linear-gradient(135deg, #273c2c 0%, #445e3e 45%, #232d27 100%)",
                  }}
                >
                  <svg viewBox="0 0 240 160" className="h-full w-auto" aria-hidden="true">
                    <circle cx="120" cy="58" r="28" fill="#EDEDEF" opacity="0.92" />
                    <path
                      d="M62 160 C62 114, 178 114, 178 160 Z"
                      fill="#EDEDEF"
                      opacity="0.92"
                    />
                    <path
                      d="M104 106 L120 128 L136 106"
                      fill="none"
                      stroke="#9E1C28"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Labels */}
              <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                Sebelum
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                Setelah
              </span>

              {/* Handle */}
              <div
                className="pointer-events-none absolute bottom-0 top-0 w-[1.5px] bg-white/90"
                style={{ left: `${demoPos}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-ink">
                  <MoveHorizontal className="h-4 w-4" strokeWidth={1.75} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Plain-language Quality Selector */}
        <aside className="flex flex-col justify-between rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Kualitas potongan
            </h2>
            <p className="mt-1 text-xs text-muted">
              File cuma diunduh sekali, lalu tersimpan otomatis di browser.
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              {MODEL_OPTIONS.map((opt) => {
                const active = selectedModel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectModel(opt.id)}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                      active
                        ? "border-accent bg-accent/10"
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

          <div className="mt-5 flex items-start gap-2 rounded-lg bg-elevated/70 p-3 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>
              Foto tetap di perangkatmu. Tidak ada watermark bawaan, dan data lokasi kamera (EXIF) otomatis dibersihkan saat unduh.
            </span>
          </div>
        </aside>
      </div>

      {/* Lower Section: Use-Case Examples */}
      <section className="mt-12 border-t border-line pt-8">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink">Contoh hasil</h2>
          <p className="mt-0.5 text-xs text-muted">
            Beberapa kebutuhan yang paling sering dikerjakan di ZX Cut.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Card 1: Pas Foto */}
          <button
            type="button"
            onClick={() => triggerWithPreset("pasfoto")}
            className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm font-medium text-ink">Pas Foto 3×4</span>
              <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
                Formal & Kerja
              </span>
            </div>
            <div className="relative flex h-36 items-end justify-center overflow-hidden rounded-lg bg-[#9E1C28]">
              <svg viewBox="0 0 180 140" className="h-full w-auto" aria-hidden="true">
                <rect x="42" y="10" width="96" height="120" fill="none" stroke="rgba(255,255,255,0.3)" strokeDasharray="4 3" />
                <circle cx="90" cy="54" r="22" fill="#F4F4F5" />
                <path d="M44 140 C44 98, 136 98, 136 140 Z" fill="#18181B" />
                <path d="M77 95 L90 116 L103 95" fill="#F4F4F5" />
              </svg>
            </div>
            <p className="mt-2.5 text-xs text-muted">
              Latar merah/biru standar dengan panduan wajah siap cetak.
            </p>
          </button>

          {/* Card 2: Stiker WA */}
          <button
            type="button"
            onClick={() => triggerWithPreset("sticker")}
            className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm font-medium text-ink">Stiker & Thumbnail</span>
              <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
                Outline
              </span>
            </div>
            <div className="checker-dark relative flex h-36 items-end justify-center overflow-hidden rounded-lg">
              <svg viewBox="0 0 180 140" className="h-full w-auto" aria-hidden="true">
                <circle cx="90" cy="54" r="26" fill="#FFFFFF" />
                <path d="M40 140 C40 94, 140 94, 140 140 Z" fill="#FFFFFF" />
                <circle cx="90" cy="54" r="21" fill="#27272A" />
                <path d="M46 140 C46 100, 134 100, 134 140 Z" fill="#27272A" />
              </svg>
            </div>
            <p className="mt-2.5 text-xs text-muted">
              Garis tepi putih dan bayangan lembut buat stiker WA atau YouTube.
            </p>
          </button>

          {/* Card 3: Foto Produk */}
          <button
            type="button"
            onClick={() => triggerWithPreset("transparent")}
            className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-accent/60 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm font-medium text-ink">Foto Produk</span>
              <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
                Transparan
              </span>
            </div>
            <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-lg bg-[#E4E4E7]">
              <svg viewBox="0 0 180 120" className="h-28 w-auto" aria-hidden="true">
                <ellipse cx="90" cy="96" rx="46" ry="8" fill="rgba(0,0,0,0.18)" />
                <rect x="48" y="30" width="84" height="62" rx="10" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2" />
                <path d="M74 30 V22 C74 18, 106 18, 106 22 V30" fill="none" stroke="#52525B" strokeWidth="4" />
                <rect x="64" y="48" width="52" height="24" rx="4" fill="#F4F4F5" stroke="#E4E4E7" />
              </svg>
            </div>
            <p className="mt-2.5 text-xs text-muted">
              Potongan bersih buat katalog toko online atau materi desain.
            </p>
          </button>
        </div>
      </section>

      {/* 3-Step Guide */}
      <section className="mt-10">
        <h2 className="mb-3 text-base font-semibold text-ink">
          Cara pakai 3 langkah
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Pilih foto",
              desc: "Ambil 1 sampai 5 foto dari perangkat atau tempel pakai Ctrl+V.",
            },
            {
              step: "2",
              title: "Rapikan & atur latar",
              desc: "Pakai kuas perapian, ganti warna solid/pas foto, atau tambah garis stiker.",
            },
            {
              step: "3",
              title: "Unduh tanpa watermark",
              desc: "Simpan sebagai PNG, JPG, WebP, atau .zip dengan EXIF bersih.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-fg">
                {item.step}
              </span>
              <div>
                <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs text-muted">
        <span>
          <strong className="font-medium text-ink">ZX Cut</strong> · Diproses langsung di perangkatmu · EXIF dibersihkan otomatis
        </span>
        <span className="font-mono text-[11px]">
          Tekan <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-ink">D</span> untuk ganti tema
        </span>
      </footer>
    </div>
  );
}
