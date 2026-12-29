import type { ModelPreset } from "./types";
import { MODEL_OPTIONS } from "./types";

export async function processRemoveBackground(
  file: File | Blob,
  preset: ModelPreset,
  onProgress?: (progress: number, label: string) => void
): Promise<Blob> {
  const option = MODEL_OPTIONS.find((m) => m.id === preset) ?? MODEL_OPTIONS[1];
  onProgress?.(5, "Menyiapkan proses pemotongan...");

  const { removeBackground } = await import("@imgly/background-removal");

  const result = await removeBackground(file, {
    model: option.modelName,
    output: {
      format: "image/png",
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      const ratio = total > 0 ? Math.min(1, current / total) : 0;
      const pct = Math.round(ratio * 100);
      if (key.includes("fetch")) {
        onProgress?.(Math.max(5, Math.min(60, Math.round(5 + ratio * 55))), `Mengunduh data (${pct}%)`);
      } else if (key.includes("compute")) {
        onProgress?.(Math.max(60, Math.min(98, Math.round(60 + ratio * 38))), `Memisahkan latar (${pct}%)`);
      }
    },
  });

  onProgress?.(100, "Selesai");
  return result;
}
