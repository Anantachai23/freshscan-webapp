/** Photo quality measures. They describe the photograph, never the freshness of the food. */

export interface QualityMeasures {
  /** Laplacian variance of the sharpest areas. Low means the whole photo is soft. */
  focus: number;
  /** Share of pixels that are fully white, where surface detail is lost. */
  glare: number;
}

export const MIN_FOCUS = 40;
export const MAX_GLARE = 0.1;
const TILES = 8;
const SAMPLE_PX = 512;

export function measureQuality(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): QualityMeasures {
  const gray = new Float32Array(width * height);
  let clipped = 0;
  for (let p = 0; p < gray.length; p++) {
    const r = rgba[p * 4];
    const g = rgba[p * 4 + 1];
    const b = rgba[p * 4 + 2];
    gray[p] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (r >= 250 && g >= 250 && b >= 250) clipped++;
  }

  // Judge focus by tile, so a sharp subject on a soft background still passes.
  const n = new Float64Array(TILES * TILES);
  const sum = new Float64Array(TILES * TILES);
  const squares = new Float64Array(TILES * TILES);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      const lap = 4 * gray[p] - gray[p - 1] - gray[p + 1] - gray[p - width] - gray[p + width];
      const t = Math.floor((y * TILES) / height) * TILES + Math.floor((x * TILES) / width);
      n[t] += 1;
      sum[t] += lap;
      squares[t] += lap * lap;
    }
  }
  const variances = Array.from(n, (count, t) =>
    count ? squares[t] / count - (sum[t] / count) ** 2 : 0,
  ).sort((a, b) => a - b);

  return {
    focus: variances[Math.floor(variances.length * 0.9)],
    glare: gray.length ? clipped / gray.length : 0,
  };
}

export async function measurePhotoQuality(src: string): Promise<QualityMeasures> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
  const scale = Math.min(1, SAMPLE_PX / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(img, 0, 0, width, height);
  return measureQuality(ctx.getImageData(0, 0, width, height).data, width, height);
}
