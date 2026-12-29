import type { ModelPreset } from "./types";
import { MODEL_OPTIONS } from "./types";

const MODEL_ID = "briaai/RMBG-1.4";

// Simpan model & processor yang sudah dimuat agar batch foto berikutnya instan
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cachedModels: Record<string, any> = {};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedProcessor: any = null;

async function hasWebGPU(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("gpu" in navigator)) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adapter = await (navigator as any).gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

export async function processRemoveBackground(
  file: File | Blob,
  preset: ModelPreset,
  onProgress?: (progress: number, label: string) => void
): Promise<Blob> {
  const option = MODEL_OPTIONS.find((m) => m.id === preset) ?? MODEL_OPTIONS[1];
  onProgress?.(5, "Menyiapkan mesin pemotong...");

  const { AutoModel, AutoProcessor, RawImage, env } = await import(
    "@huggingface/transformers"
  );
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const useGpu = await hasWebGPU();
  const device = useGpu ? "webgpu" : "wasm";
  const cacheKey = `${option.dtype}-${device}`;

  if (!cachedProcessor) {
    cachedProcessor = await AutoProcessor.from_pretrained(MODEL_ID);
  }

  if (!cachedModels[cacheKey]) {
    cachedModels[cacheKey] = await AutoModel.from_pretrained(MODEL_ID, {
      dtype: option.dtype,
      device,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      progress_callback: (info: any) => {
        if (info?.status === "progress" && typeof info.progress === "number") {
          const pct = Math.round(info.progress);
          onProgress?.(
            Math.max(8, Math.min(68, Math.round(8 + (pct / 100) * 60))),
            `Mengunduh model (${pct}%)`
          );
        }
      },
    });
  }

  onProgress?.(72, "Menganalisis & memisahkan latar...");

  const fileUrl = URL.createObjectURL(file);
  try {
    const rawImg = await RawImage.fromURL(fileUrl);
    const { pixel_values } = await cachedProcessor(rawImg);
    const { output } = await cachedModels[cacheKey]({ input: pixel_values });

    onProgress?.(90, "Menyusun hasil resolusi asli...");

    const mask = await RawImage.fromTensor(
      output[0].mul(255).to("uint8")
    ).resize(rawImg.width, rawImg.height);

    // Tempelkan mask alpha ke foto asli tanpa menurunkan resolusi
    const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = fileUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = imgEl.width;
    canvas.height = imgEl.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia di browser.");

    ctx.drawImage(imgEl, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rgba = imgData.data;
    const alphaData = mask.data;

    for (let i = 0; i < alphaData.length; i++) {
      rgba[i * 4 + 3] = alphaData[i];
    }

    ctx.putImageData(imgData, 0, 0);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Gagal membuat PNG."))),
        "image/png"
      );
    });

    onProgress?.(100, "Selesai");
    return outBlob;
  } finally {
    URL.revokeObjectURL(fileUrl);
  }
}
