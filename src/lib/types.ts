export type ModelPreset = "fast" | "balanced" | "detail";

export type ToolMode = "compare" | "erase" | "restore";

export type InspectorTab = "potong" | "latar" | "efek" | "export";

export type CheckerMode = "dark" | "gray" | "light";

export type CanvasRatio = "original" | "1:1" | "4:5" | "9:16" | "16:9" | "3:4" | "4:6" | "2:3";

export type BackgroundMode = "transparent" | "solid" | "gradient" | "bokeh" | "image";

export type ExportFormat = "png" | "jpeg" | "webp";

export interface EditorSettings {
  backgroundMode: BackgroundMode;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  bokehBlur: number;
  customBgUrl: string | null;
  canvasRatio: CanvasRatio;
  autoCrop: boolean;
  showPasFotoGuide: boolean;
  strokeEnabled: boolean;
  strokeWidth: number;
  strokeColor: string;
  shadowEnabled: boolean;
  shadowBlur: number;
  shadowOpacity: number;
  brightness: number;
  contrast: number;
  saturation: number;
  exportFormat: ExportFormat;
  exportQuality: number;
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkPosition: "bottom-right" | "bottom-left" | "top-right" | "top-left";
}

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  width: number;
  height: number;
  originalUrl: string;
  cutoutUrl: string | null;
  status: "pending" | "processing" | "done" | "error";
  progress: number;
  progressLabel: string;
  error?: string;
}

export const DEFAULT_SETTINGS: EditorSettings = {
  backgroundMode: "transparent",
  solidColor: "#D01920",
  gradientFrom: "#18181B",
  gradientTo: "#7F1D1D",
  gradientAngle: 135,
  bokehBlur: 18,
  customBgUrl: null,
  canvasRatio: "original",
  autoCrop: false,
  showPasFotoGuide: false,
  strokeEnabled: false,
  strokeWidth: 8,
  strokeColor: "#FFFFFF",
  shadowEnabled: false,
  shadowBlur: 16,
  shadowOpacity: 35,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exportFormat: "png",
  exportQuality: 0.92,
  watermarkEnabled: false,
  watermarkText: "ZX Cut",
  watermarkOpacity: 40,
  watermarkPosition: "bottom-right",
};

export const MODEL_OPTIONS: Array<{
  id: ModelPreset;
  label: string;
  sizeLabel: string;
  modelName: "isnet_quint8" | "isnet_fp16" | "isnet";
  desc: string;
}> = [
  {
    id: "fast",
    label: "Cepat",
    sizeLabel: "~40 MB",
    modelName: "isnet_quint8",
    desc: "Paling ringan & hemat kuota. Cocok buat HP spek biasa atau foto dengan latar polos.",
  },
  {
    id: "balanced",
    label: "Seimbang",
    sizeLabel: "~80 MB",
    modelName: "isnet_fp16",
    desc: "Paling pas buat kebanyakan foto & pas foto kerja/sekolah. Tepi baju dan rambut lebih rapi.",
  },
  {
    id: "detail",
    label: "Detail",
    sizeLabel: "~180 MB",
    modelName: "isnet",
    desc: "Paling rapi buat rambut halus, hijab, atau objek rumit. Proses lebih lama & butuh RAM lebih besar.",
  },
];

export const GRADIENT_PRESETS = [
  { name: "Arang Merah", from: "#18181B", to: "#7F1D1D", angle: 135 },
  { name: "Biru Studio", from: "#0F172A", to: "#1D4ED8", angle: 135 },
  { name: "Abu Lembut", from: "#E4E4E7", to: "#A1A1AA", angle: 180 },
  { name: "Senja Kalem", from: "#3F1D2B", to: "#9E472A", angle: 135 },
];

export const RATIO_OPTIONS: Array<{ id: CanvasRatio; label: string; isPasFoto?: boolean; w?: number; h?: number }> = [
  { id: "original", label: "Asli" },
  { id: "1:1", label: "1:1", w: 1, h: 1 },
  { id: "4:5", label: "4:5", w: 4, h: 5 },
  { id: "9:16", label: "9:16", w: 9, h: 16 },
  { id: "16:9", label: "16:9", w: 16, h: 9 },
  { id: "3:4", label: "3×4", isPasFoto: true, w: 3, h: 4 },
  { id: "4:6", label: "4×6", isPasFoto: true, w: 4, h: 6 },
  { id: "2:3", label: "2×3", isPasFoto: true, w: 2, h: 3 },
];
