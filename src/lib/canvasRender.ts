import type { EditorSettings } from "./types";
import { RATIO_OPTIONS } from "./types";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function getTrimBounds(img: HTMLImageElement): { x: number; y: number; w: number; h: number } {
  const maxCheck = 600;
  const scale = Math.min(1, maxCheck / Math.max(img.width, img.height));
  const sw = Math.max(1, Math.round(img.width * scale));
  const sh = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement("canvas");
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext("2d");
  if (!ctx) return { x: 0, y: 0, w: img.width, h: img.height };
  ctx.drawImage(img, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;
  let minX = sw,
    minY = sh,
    maxX = 0,
    maxY = 0;
  let found = false;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const a = data[(y * sw + x) * 4 + 3];
      if (a > 12) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return { x: 0, y: 0, w: img.width, h: img.height };
  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(sw - 1, maxX + pad);
  maxY = Math.min(sh - 1, maxY + pad);
  return {
    x: Math.round(minX / scale),
    y: Math.round(minY / scale),
    w: Math.max(1, Math.round((maxX - minX + 1) / scale)),
    h: Math.max(1, Math.round((maxY - minY + 1) / scale)),
  };
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const ir = img.width / img.height;
  const tr = targetW / targetH;
  let dw = targetW,
    dh = targetH,
    dx = 0,
    dy = 0;
  if (ir > tr) {
    dw = targetH * ir;
    dx = (targetW - dw) / 2;
  } else {
    dh = targetW / ir;
    dy = (targetH - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

export async function renderComposition(
  originalUrl: string,
  cutoutCanvasOrUrl: HTMLCanvasElement | string,
  settings: EditorSettings,
  includeWatermark = true
): Promise<HTMLCanvasElement> {
  const originalImg = await loadImage(originalUrl);
  let subjectSource: HTMLCanvasElement | HTMLImageElement;
  let srcW = 0;
  let srcH = 0;

  if (typeof cutoutCanvasOrUrl === "string") {
    const img = await loadImage(cutoutCanvasOrUrl);
    subjectSource = img;
    srcW = img.width;
    srcH = img.height;
  } else {
    subjectSource = cutoutCanvasOrUrl;
    srcW = cutoutCanvasOrUrl.width;
    srcH = cutoutCanvasOrUrl.height;
  }

  // Optional auto-crop transparent margins
  let crop = { x: 0, y: 0, w: srcW, h: srcH };
  if (settings.autoCrop) {
    if (subjectSource instanceof HTMLImageElement) {
      crop = getTrimBounds(subjectSource);
    } else {
      const tmp = await loadImage(subjectSource.toDataURL("image/png"));
      crop = getTrimBounds(tmp);
    }
  }

  // Compute output canvas size based on ratio
  let outW = crop.w;
  let outH = crop.h;
  const ratioOpt = RATIO_OPTIONS.find((r) => r.id === settings.canvasRatio);
  if (ratioOpt && ratioOpt.w && ratioOpt.h) {
    const targetRatio = ratioOpt.w / ratioOpt.h;
    const baseSide = Math.max(crop.w, crop.h);
    if (targetRatio >= 1) {
      outW = baseSide;
      outH = Math.round(baseSide / targetRatio);
    } else {
      outH = baseSide;
      outW = Math.round(baseSide * targetRatio);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // 1. Draw Background Layer
  if (settings.backgroundMode === "solid") {
    ctx.fillStyle = settings.solidColor;
    ctx.fillRect(0, 0, outW, outH);
  } else if (settings.backgroundMode === "gradient") {
    const rad = (settings.gradientAngle * Math.PI) / 180;
    const cx = outW / 2;
    const cy = outH / 2;
    const len = Math.sqrt(outW * outW + outH * outH) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    );
    grad.addColorStop(0, settings.gradientFrom);
    grad.addColorStop(1, settings.gradientTo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
  } else if (settings.backgroundMode === "bokeh") {
    ctx.save();
    ctx.filter = `blur(${Math.max(0, settings.bokehBlur)}px)`;
    drawCover(ctx, originalImg, outW, outH);
    ctx.restore();
  } else if (settings.backgroundMode === "image" && settings.customBgUrl) {
    try {
      const bgImg = await loadImage(settings.customBgUrl);
      drawCover(ctx, bgImg, outW, outH);
    } catch {
      // leave transparent if custom bg fails
    }
  } else if (settings.exportFormat === "jpeg") {
    // JPEG does not support alpha transparency
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, outW, outH);
  }

  // Fit subject inside output canvas (preserving aspect ratio)
  const margin = settings.strokeEnabled ? Math.min(outW, outH) * 0.03 : 0;
  const fitW = outW - margin * 2;
  const fitH = outH - margin * 2;
  const scale = Math.min(fitW / crop.w, fitH / crop.h);
  const drawW = Math.round(crop.w * scale);
  const drawH = Math.round(crop.h * scale);
  const drawX = Math.round((outW - drawW) / 2);
  const drawY = settings.canvasRatio === "3:4" || settings.canvasRatio === "4:6" || settings.canvasRatio === "2:3"
    ? Math.round(outH - drawH)
    : Math.round((outH - drawH) / 2);

  // 2. Prepare filtered subject offscreen canvas
  const subjCanvas = document.createElement("canvas");
  subjCanvas.width = drawW;
  subjCanvas.height = drawH;
  const sCtx = subjCanvas.getContext("2d");
  if (sCtx) {
    const b = 100 + settings.brightness;
    const c = 100 + settings.contrast;
    const s = 100 + settings.saturation;
    sCtx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
    sCtx.drawImage(subjectSource, crop.x, crop.y, crop.w, crop.h, 0, 0, drawW, drawH);
  }

  // 3. Optional Sticker Stroke (Outline)
  if (settings.strokeEnabled && settings.strokeWidth > 0) {
    const strokePx = Math.max(1, Math.round((settings.strokeWidth / 400) * Math.min(outW, outH)));
    const silhouette = document.createElement("canvas");
    silhouette.width = drawW;
    silhouette.height = drawH;
    const silCtx = silhouette.getContext("2d");
    if (silCtx) {
      silCtx.drawImage(subjCanvas, 0, 0);
      silCtx.globalCompositeOperation = "source-in";
      silCtx.fillStyle = settings.strokeColor;
      silCtx.fillRect(0, 0, drawW, drawH);
    }
    const steps = 16;
    ctx.save();
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      ctx.drawImage(
        silhouette,
        drawX + Math.cos(ang) * strokePx,
        drawY + Math.sin(ang) * strokePx
      );
    }
    ctx.restore();
  }

  // 4. Optional Soft Drop Shadow + Draw Subject
  ctx.save();
  if (settings.shadowEnabled && settings.shadowOpacity > 0) {
    const alpha = Math.max(0, Math.min(1, settings.shadowOpacity / 100));
    const blurScaled = Math.round((settings.shadowBlur / 400) * Math.min(outW, outH));
    ctx.shadowColor = `rgba(0, 0, 0, ${alpha})`;
    ctx.shadowBlur = blurScaled;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(blurScaled * 0.35);
  }
  ctx.drawImage(subjCanvas, drawX, drawY);
  ctx.restore();

  // 5. Optional User Watermark (OFF by default!)
  if (includeWatermark && settings.watermarkEnabled && settings.watermarkText.trim()) {
    ctx.save();
    const fontSize = Math.max(14, Math.round(Math.min(outW, outH) * 0.032));
    ctx.font = `600 ${fontSize}px sans-serif`;
    const pad = Math.round(Math.min(outW, outH) * 0.035);
    const text = settings.watermarkText.trim();
    const alpha = Math.max(0.05, Math.min(1, settings.watermarkOpacity / 100));
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.shadowColor = `rgba(0, 0, 0, ${alpha * 0.7})`;
    ctx.shadowBlur = 4;

    let tx = outW - pad;
    let ty = outH - pad;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";

    if (settings.watermarkPosition === "bottom-left") {
      tx = pad;
      ty = outH - pad;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
    } else if (settings.watermarkPosition === "top-right") {
      tx = outW - pad;
      ty = pad;
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
    } else if (settings.watermarkPosition === "top-left") {
      tx = pad;
      ty = pad;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    }

    ctx.fillText(text, tx, ty);
    ctx.restore();
  }

  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg" | "webp",
  quality: number
): Promise<Blob> {
  const mime =
    format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat file gambar."));
      },
      mime,
      format === "png" ? undefined : quality
    );
  });
}
