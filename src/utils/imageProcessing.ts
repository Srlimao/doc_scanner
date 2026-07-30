import { QuadPoints, Point, FilterMode } from '../types';

/**
 * Provides initial corner estimates inset from image dimensions
 */
export function getDefaultCorners(width: number, height: number): QuadPoints {
  const insetX = width * 0.05;
  const insetY = height * 0.05;
  return {
    topLeft: { x: insetX, y: insetY },
    topRight: { x: width - insetX, y: insetY },
    bottomRight: { x: width - insetX, y: height - insetY },
    bottomLeft: { x: insetX, y: height - insetY }
  };
}

/**
 * Calculates output dimensions after corner perspective correction
 */
export function calculateTargetSize(corners: QuadPoints): { width: number; height: number } {
  const topW = Math.hypot(corners.topRight.x - corners.topLeft.x, corners.topRight.y - corners.topLeft.y);
  const botW = Math.hypot(corners.bottomRight.x - corners.bottomLeft.x, corners.bottomRight.y - corners.bottomLeft.y);
  const leftH = Math.hypot(corners.bottomLeft.x - corners.topLeft.x, corners.bottomLeft.y - corners.topLeft.y);
  const rightH = Math.hypot(corners.bottomRight.x - corners.topRight.x, corners.bottomRight.y - corners.topRight.y);

  const width = Math.round(Math.max(topW, botW));
  const height = Math.round(Math.max(leftH, rightH));

  return { width: Math.max(100, width), height: Math.max(100, height) };
}

/**
 * Bilinear point interpolation on 4-point quadrilateral
 */
function getQuadPoint(corners: QuadPoints, u: number, v: number): Point {
  const { topLeft: tl, topRight: tr, bottomRight: br, bottomLeft: bl } = corners;
  const x = (1 - u) * (1 - v) * tl.x + u * (1 - v) * tr.x + u * v * br.x + (1 - u) * v * bl.x;
  const y = (1 - u) * (1 - v) * tl.y + u * (1 - v) * tr.y + u * v * br.y + (1 - u) * v * bl.y;
  return { x, y };
}

/**
 * Draws a single source triangle (s0, s1, s2) onto destination canvas triangle (d0, d1, d2)
 */
function drawSubTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  s0: Point, s1: Point, s2: Point,
  d0: Point, d1: Point, d2: Point
) {
  const det = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
  if (Math.abs(det) < 1e-6) return;

  // Exact 2D Affine Transformation Matrix mapping source (s) -> destination (d)
  const a = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / det;
  const c = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / det;
  const e = (d0.x * (s1.x * s2.y - s2.x * s1.y) + d1.x * (s2.x * s0.y - s0.x * s2.y) + d2.x * (s0.x * s1.y - s1.x * s0.y)) / det;

  const b = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / det;
  const d = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / det;
  const f = (d0.y * (s1.x * s2.y - s2.x * s1.y) + d1.y * (s2.x * s0.y - s0.x * s2.y) + d2.y * (s0.x * s1.y - s1.x * s0.y)) / det;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(d0.x, d0.y);
  ctx.lineTo(d1.x, d1.y);
  ctx.lineTo(d2.x, d2.y);
  ctx.closePath();
  ctx.clip();

  // Apply matrix to canvas context
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * High-precision bilinear mesh perspective warp
 */
export function perspectiveWarp(
  img: HTMLImageElement | HTMLCanvasElement,
  corners: QuadPoints,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const GRID_SIZE = 16; // 16x16 grid mesh for smooth perspective distortion mapping

  for (let gy = 0; gy < GRID_SIZE; gy++) {
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      const u0 = gx / GRID_SIZE;
      const v0 = gy / GRID_SIZE;
      const u1 = (gx + 1) / GRID_SIZE;
      const v1 = (gy + 1) / GRID_SIZE;

      // Source quadrilateral sub-cell coordinates
      const s00 = getQuadPoint(corners, u0, v0);
      const s10 = getQuadPoint(corners, u1, v0);
      const s01 = getQuadPoint(corners, u0, v1);
      const s11 = getQuadPoint(corners, u1, v1);

      // Destination rectangular sub-cell coordinates
      const d00 = { x: u0 * targetWidth, y: v0 * targetHeight };
      const d10 = { x: u1 * targetWidth, y: v0 * targetHeight };
      const d01 = { x: u0 * targetWidth, y: v1 * targetHeight };
      const d11 = { x: u1 * targetWidth, y: v1 * targetHeight };

      // Triangle 1 (top-left, top-right, bottom-left)
      drawSubTriangle(ctx, img, s00, s10, s01, d00, d10, d01);

      // Triangle 2 (top-right, bottom-right, bottom-left)
      drawSubTriangle(ctx, img, s10, s11, s01, d10, d11, d01);
    }
  }

  return canvas;
}

/**
 * Applies color filters, rotation, brightness, and contrast adjustments to an image
 */
export function applyImageFilters(
  sourceCanvas: HTMLCanvasElement,
  filter: FilterMode,
  rotation: number,
  brightness: number,
  contrast: number
): string {
  const canvas = document.createElement('canvas');
  const isRotated90or270 = rotation === 90 || rotation === 270;
  canvas.width = isRotated90or270 ? sourceCanvas.height : sourceCanvas.width;
  canvas.height = isRotated90or270 ? sourceCanvas.width : sourceCanvas.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceCanvas.toDataURL('image/jpeg', 0.9);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(
    sourceCanvas,
    -sourceCanvas.width / 2,
    -sourceCanvas.height / 2
  );
  ctx.restore();

  // Pixel adjustments
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Brightness & Contrast adjustment
    r = Math.min(255, Math.max(0, factor * (r - 128) + 128 + brightness));
    g = Math.min(255, Math.max(0, factor * (g - 128) + 128 + brightness));
    b = Math.min(255, Math.max(0, factor * (b - 128) + 128 + brightness));

    if (filter === 'grayscale') {
      const avg = 0.299 * r + 0.587 * g + 0.114 * b;
      data[i] = avg;
      data[i + 1] = avg;
      data[i + 2] = avg;
    } else if (filter === 'bw') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // High contrast document threshold
      const bwVal = lum > 138 ? 255 : 0;
      data[i] = bwVal;
      data[i + 1] = bwVal;
      data[i + 2] = bwVal;
    } else if (filter === 'magic') {
      // Auto-enhance background whitening and text sharpening
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum > 180) {
        data[i] = Math.min(255, r * 1.15 + 15);
        data[i + 1] = Math.min(255, g * 1.15 + 15);
        data[i + 2] = Math.min(255, b * 1.15 + 15);
      } else {
        data[i] = Math.max(0, r * 0.85);
        data[i + 1] = Math.max(0, g * 0.85);
        data[i + 2] = Math.max(0, b * 0.85);
      }
    } else {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}
