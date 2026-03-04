/**
 * Frontend-only image slot detection. No backend calls.
 * Gray peak detection → binary masks → connected components → Moore contour → RDP → output in inches.
 */

export type Slot = {
  id: string;
  type: "polygon";
  x: number;
  y: number;
  width: number;
  height: number;
  points: { x: number; y: number }[];
  rotation?: number;
  locked?: boolean;
  opacity?: number;
  imageZoom?: number;
  imageOffsetX?: number;
  imageOffsetY?: number;
};

type PixelData = {
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

/** Load image and return RGBA pixel data. */
function loadImagePixels(imageUrl: string): Promise<PixelData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2d not available"));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, width, height);
      resolve({ data: imageData.data, width, height });
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = imageUrl;
  });
}

/** Neutral pixel: max(|r-g|,|r-b|,|g-b|) ≤ 30 and 40 ≤ avg ≤ 240. */
function isNeutral(r: number, g: number, b: number): boolean {
  const avg = (r + g + b) / 3;
  if (avg < 40 || avg > 240) return false;
  const d1 = Math.abs(r - g);
  const d2 = Math.abs(r - b);
  const d3 = Math.abs(g - b);
  return Math.max(d1, d2, d3) <= 30;
}

/** Gray peak detection. Returns sorted peak intensities (descending by count), at least 20 apart. */
function grayPeakDetection(data: Uint8ClampedArray, width: number, height: number): number[] {
  const hist = new Array(256).fill(0);
  const len = width * height;
  const threshold = (width * height / 4) * 0.001;

  for (let i = 0; i < len; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    if (!isNeutral(r, g, b)) continue;
    const avg = Math.round((r + g + b) / 3);
    hist[avg]++;
  }

  const peaks: number[] = [];
  for (let intensity = 0; intensity < 256; intensity++) {
    if (hist[intensity] < threshold) continue;
    const tooClose = peaks.some((p) => Math.abs(p - intensity) < 20);
    if (!tooClose) peaks.push(intensity);
  }
  peaks.sort((a, b) => hist[b] - hist[a]);

  if (peaks.length === 0) return [132, 163];
  return peaks;
}

/** Binary mask for one target: pixel = 1 if maxDiff ≤ 20 and |avg - target| < 15. */
function binaryMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  target: number
): Uint8Array {
  const mask = new Uint8Array(width * height);
  const len = width * height;
  for (let i = 0; i < len; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const avg = (r + g + b) / 3;
    const maxDiff = Math.max(
      Math.abs(r - g),
      Math.abs(r - b),
      Math.abs(g - b)
    );
    if (maxDiff <= 20 && Math.abs(avg - target) < 15) mask[i] = 1;
  }
  return mask;
}

type Blob = { minX: number; minY: number; maxX: number; maxY: number; count: number };

/** 4-connected flood-fill from (sx,sy); updates bbox, count, visited, and optionally blobMask (1 for this blob). */
function floodFill(
  mask: Uint8Array,
  visited: Uint8Array,
  width: number,
  height: number,
  sx: number,
  sy: number,
  blobMask?: Uint8Array
): Blob | null {
  const stack: [number, number][] = [[sx, sy]];
  let minX = sx,
    minY = sy,
    maxX = sx,
    maxY = sy,
    count = 0;
  const idx = (x: number, y: number) => y * width + x;

  if (blobMask) blobMask.fill(0);
  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    const i = idx(x, y);
    if (x < 0 || x >= width || y < 0 || y >= height || mask[i] !== 1 || visited[i] === 1) continue;
    visited[i] = 1;
    if (blobMask) blobMask[i] = 1;
    count++;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return count > 0 ? { minX, minY, maxX, maxY, count } : null;
}

type BlobWithMask = { blob: Blob; mask: Uint8Array };

/** Connected components: step 4 grid, keep blobs > 0.5% area, return list with per-blob mask for contour. */
function connectedComponents(
  mask: Uint8Array,
  visited: Uint8Array,
  width: number,
  height: number
): BlobWithMask[] {
  const result: BlobWithMask[] = [];
  const minArea = width * height * 0.005;
  const step = 4;
  const blobMask = new Uint8Array(width * height);

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = y * width + x;
      if (mask[i] !== 1 || visited[i] === 1) continue;
      const blob = floodFill(mask, visited, width, height, x, y, blobMask);
      if (blob && blob.count > minArea) result.push({ blob, mask: blobMask.slice(0) });
    }
  }
  return result;
}

/** Moore-neighbor: 8-neighbor clockwise from backdrop. Return closed contour in pixel coords. */
const MOORE_DX = [0, -1, -1, -1, 0, 1, 1, 1];
const MOORE_DY = [-1, -1, 0, 1, 1, 1, 0, -1];

function mooreNeighborContour(
  mask: Uint8Array,
  width: number,
  height: number,
  blob: Blob
): { x: number; y: number }[] {
  const { minX, minY, maxX, maxY } = blob;
  const idx = (x: number, y: number) => y * width + x;
  const get = (x: number, y: number) => (x >= 0 && x < width && y >= 0 && y < height ? mask[idx(x, y)] : 0);

  let startX = -1,
    startY = -1;
  for (let y = minY; y <= maxY && startX < 0; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (get(x, y) === 1) {
        startX = x;
        startY = y;
        break;
      }
    }
  }
  if (startX < 0) return [];

  const contour: { x: number; y: number }[] = [];
  let px = startX,
    py = startY;
  let bx = startX,
    by = startY - 1;
  const maxSteps = (maxX - minX + 1) * (maxY - minY + 1) * 2;
  let steps = 0;

  do {
    contour.push({ x: px, y: py });
    const bIdx = MOORE_DX.findIndex((dx, i) => bx === px + dx && by === py + MOORE_DY[i]);
    const startDir = (bIdx + 1) % 8;
    let nextPx = -1,
      nextPy = -1;
    for (let k = 0; k < 8; k++) {
      const d = (startDir + k) % 8;
      const nx = px + MOORE_DX[d];
      const ny = py + MOORE_DY[d];
      if (get(nx, ny) === 1) {
        nextPx = nx;
        nextPy = ny;
        break;
      }
      bx = nx;
      by = ny;
    }
    if (nextPx < 0) break;
    bx = px;
    by = py;
    px = nextPx;
    py = nextPy;
    steps++;
  } while ((px !== startX || py !== startY) && steps < maxSteps);

  return contour;
}

/** Ramer-Douglas-Peucker simplification. */
function perpendicularDistance(
  p: { x: number; y: number },
  lineStart: { x: number; y: number },
  lineEnd: { x: number; y: number }
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const mag = Math.hypot(dx, dy) || 1e-10;
  const u = ((p.x - lineStart.x) * dx + (p.y - lineStart.y) * dy) / (mag * mag);
  let x: number, y: number;
  if (u < 0) {
    x = lineStart.x;
    y = lineStart.y;
  } else if (u > 1) {
    x = lineEnd.x;
    y = lineEnd.y;
  } else {
    x = lineStart.x + u * dx;
    y = lineStart.y + u * dy;
  }
  return Math.hypot(p.x - x, p.y - y);
}

function rdp(
  points: { x: number; y: number }[],
  tolerance: number
): { x: number; y: number }[] {
  if (points.length <= 2) return points.slice();
  let maxDist = 0;
  let maxIdx = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpendicularDistance(points[i], points[0], points[end]);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }
  if (maxDist <= tolerance) return [points[0], points[end]];
  const left = rdp(points.slice(0, maxIdx + 1), tolerance);
  const right = rdp(points.slice(maxIdx), tolerance);
  return left.slice(0, -1).concat(right);
}

function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Detect image slots from a template image (frontend-only). No server calls.
 * @param imageUrl - URL or data URL of the template image
 * @param dpi - DPI (e.g. 300) for pixel → inch conversion
 * @returns slots with polygon points and bbox in inches
 */
export async function detectRectangles(
  imageUrl: string,
  dpi: number
): Promise<{ slots: Slot[] }> {
  const { data, width, height } = await loadImagePixels(imageUrl);
  const pixelsPerInch = dpi;
  const toInches = (px: number) => px / pixelsPerInch;

  const peaks = grayPeakDetection(data, width, height);
  const visited = new Uint8Array(width * height);
  const allBlobs: BlobWithMask[] = [];

  for (const target of peaks) {
    const mask = binaryMask(data, width, height, target);
    const list = connectedComponents(mask, visited, width, height);
    allBlobs.push(...list);
  }

  const slots: Slot[] = [];
  for (const { blob, mask: blobMask } of allBlobs) {
    const contour = mooreNeighborContour(blobMask, width, height, blob);

    if (contour.length < 3) {
      const x = toInches(blob.minX);
      const y = toInches(blob.minY);
      const w = toInches(blob.maxX - blob.minX + 1);
      const h = toInches(blob.maxY - blob.minY + 1);
      slots.push({
        id: uuid(),
        type: "polygon",
        x,
        y,
        width: w,
        height: h,
        points: [
          { x, y },
          { x: x + w, y },
          { x: x + w, y: y + h },
          { x, y: y + h },
        ],
        rotation: 0,
        locked: false,
        opacity: 1,
        imageZoom: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
      });
      continue;
    }

    const simplified = rdp(contour, 2.0);
    const pointsInches = simplified.map((p) => ({ x: toInches(p.x), y: toInches(p.y) }));
    const x = toInches(blob.minX);
    const y = toInches(blob.minY);
    const widthInches = toInches(blob.maxX - blob.minX + 1);
    const heightInches = toInches(blob.maxY - blob.minY + 1);

    slots.push({
      id: uuid(),
      type: "polygon",
      x,
      y,
      width: widthInches,
      height: heightInches,
      points: pointsInches,
      rotation: 0,
      locked: false,
      opacity: 1,
      imageZoom: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
    });
  }

  return { slots, widthPx: width, heightPx: height };
}

/** SlotFrame format used by TemplatePreviewWithSlots (percent of image). */
export type SlotFrame = {
  slot_id: string;
  x_pct: number;
  y_pct: number;
  w_pct: number;
  h_pct: number;
  z_index?: number;
  instructions?: { text?: string };
};

/** Convert detected slots (inches) to percent-based frames for the UI. */
export function slotsToPercentFrames(
  slots: Slot[],
  widthPx: number,
  heightPx: number,
  dpi: number
): SlotFrame[] {
  const widthIn = widthPx / dpi;
  const heightIn = heightPx / dpi;
  return slots.map((s, i) => ({
    slot_id: s.id,
    x_pct: (100 * s.x) / widthIn,
    y_pct: (100 * s.y) / heightIn,
    w_pct: (100 * s.width) / widthIn,
    h_pct: (100 * s.height) / heightIn,
    z_index: i,
    instructions: { text: "" },
  }));
}
