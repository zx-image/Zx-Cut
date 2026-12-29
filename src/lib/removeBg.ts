import type { ModelPreset } from "./types";
import { MODEL_OPTIONS } from "./types";

async function sharpenAlphaMask(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return blob;

    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    const low = 25;
    const high = 185;
    for (let i = 3; i < data.length; i += 4) {
      const a = data[i];
      if (a <= low) {
        data[i] = 0;
      } else if (a >= high) {
        data[i] = 255;
      } else {
        data[i] = Math.round(((a - low) / (high - low)) * 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((out) => resolve(out ?? blob), "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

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
        onProgress?.(
          Math.max(5, Math.min(60, Math.round(5 + ratio * 55))),
          `Mengunduh data (${pct}%)`
        );
      } else if (key.includes("compute")) {
        onProgress?.(
          Math.max(60, Math.min(95, Math.round(60 + ratio * 35))),
          `Memisahkan latar (${pct}%)`
        );
      }
    },
  });

  onProgress?.(97, "Merapikan tepi objek...");
  const cleaned = await sharpenAlphaMask(result);
  onProgress?.(100, "Selesai");
  return cleaned;
}
