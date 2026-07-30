import { QuadPoints, Point, FilterMode } from '../types';

/**
 * Provides initial corner estimates inset from image dimensions
 */
export function getDefaultCorners(width: number, height: number): QuadPoints {
  const insetX = width * 0.04;
  const insetY = height * 0.04;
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
 * Warps source quadrilateral image section into clean rectangular destination canvas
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

  // Split quad into two affine triangles for hardware-accelerated canvas warp
  const { topLeft, topRight, bottomRight, bottomLeft } = corners;

  // Triangle 1: (TL, TR, BL) -> (0,0, targetWidth,0, 0,targetHeight)
  drawWarpedTriangle(
    ctx, img,
    topLeft, topRight, bottomLeft,
    { x: 0, y: 0 }, { x: targetWidth, y: 0 }, { x: 0, y: targetHeight }
  );

  // Triangle 2: (TR, BR, BL) -> (targetWidth,0, targetWidth,targetHeight, 0,targetHeight)
  drawWarpedTriangle(
    ctx, img,
    topRight, bottomRight, bottomLeft,
    { x: targetWidth, y: 0 }, { x: targetWidth, y: targetHeight }, { x: 0, y: targetHeight }
  );

  return canvas;
}

/**
 * Affine transformation helper for half-quad triangle warping
 */
function drawWarpedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  s0: Point, s1: Point, s2: Point,
  d0: Point, d1: Point, d2: Point
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(d0.x, d0.y);
  ctx.lineTo(d1.x, d1.y);
  ctx.lineTo(d2.x, d2.y);
  ctx.closePath();
  ctx.clip();

  // Affine matrix calculation from destination to source
  const denom = (d0.x * (d1.y - d2.y) + d1.x * (d2.y - d0.y) + d2.x * (d0.y - d1.y));
  if (Math.abs(denom) < 1e-5) {
    ctx.restore();
    return;
  }

  const a = (s0.x * (d1.y - d2.y) + s1.x * (d2.y - d0.y) + s2.x * (d0.y - d1.y)) / denom;
  const b = (s0.y * (d1.y - d2.y) + s1.y * (d2.y - d0.y) + s2.y * (d0.y - d1.y)) / denom;
  const c = (s0.x * (d2.x - d1.x) + s1.x * (d0.x - d2.x) + s2.x * (d1.x - d0.x)) / denom;
  const d = (s0.y * (d2.x - d1.x) + s1.y * (d0.x - d2.x) + s2.y * (d1.x - d0.x)) / denom;
  const e = (s0.x * (d1.x * d2.y - d2.x * d1.y) + s1.x * (d2.x * d0.y - d0.x * d2.y) + s2.x * (d0.x * d1.y - d1.x * d0.y)) / denom;
  const f = (s0.y * (d1.x * d2.y - d2.x * d1.y) + s1.y * (d2.x * d0.y - d0.x * d2.y) + s2.y * (d0.x * d1.y - d1.x * d0.y)) / denom;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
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
        // Brighten light background to pure white
        data[i] = Math.min(255, r * 1.15 + 15);
        data[i + 1] = Math.min(255, g * 1.15 + 15);
        data[i + 2] = Math.min(255, b * 1.15 + 15);
      } else {
        // Darken text for high legibility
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
