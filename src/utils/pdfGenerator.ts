import { jsPDF } from 'jspdf';
import { ScannedPage, PdfLayoutMode, PdfPageSize } from '../types';

export interface PdfExportOptions {
  fileName: string;
  pageSize: PdfPageSize;
  layoutMode: PdfLayoutMode;
  marginMm: number;
}

/**
 * Loads a data URL into an HTMLImageElement
 */
function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

/**
 * Generates a PDF document from scanned pages array using jsPDF
 */
export async function generateDocumentPdf(
  pages: ScannedPage[],
  options: PdfExportOptions
): Promise<Blob> {
  if (pages.length === 0) {
    throw new Error('No pages available to generate PDF');
  }

  const { pageSize, layoutMode, marginMm } = options;

  // Single-Page Dual Layout (Front & Back stacked on 1 page)
  if (layoutMode === 'single-page-dual' && pages.length >= 2) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: pageSize === 'letter' ? 'letter' : 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const usableW = pageWidth - marginMm * 2;
    const usableH = (pageHeight - marginMm * 3) / 2; // Divide height into 2 card slots

    // Render Front Side (Top half)
    const frontImg = await loadImage(pages[0].processedDataUrl);
    const frontFit = calculateFitDimensions(frontImg.width, frontImg.height, usableW, usableH);
    const frontX = marginMm + (usableW - frontFit.w) / 2;
    const frontY = marginMm + (usableH - frontFit.h) / 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`FRONT SIDE: ${pages[0].title}`, marginMm, marginMm - 2 > 4 ? marginMm - 2 : 6);
    doc.addImage(pages[0].processedDataUrl, 'JPEG', frontX, frontY, frontFit.w, frontFit.h);

    // Render Back Side (Bottom half)
    const backImg = await loadImage(pages[1].processedDataUrl);
    const backFit = calculateFitDimensions(backImg.width, backImg.height, usableW, usableH);
    const backX = marginMm + (usableW - backFit.w) / 2;
    const backY = marginMm * 2 + usableH + (usableH - backFit.h) / 2;

    doc.text(`BACK SIDE: ${pages[1].title}`, marginMm, marginMm * 2 + usableH - 2);
    doc.addImage(pages[1].processedDataUrl, 'JPEG', backX, backY, backFit.w, backFit.h);

    return doc.output('blob');
  }

  // Multi-Page Layout (1 side / page per PDF sheet)
  let doc: jsPDF | null = null;

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const img = await loadImage(page.processedDataUrl);

    let orientation: 'portrait' | 'landscape' = img.width > img.height ? 'landscape' : 'portrait';
    let formatParam: any = pageSize === 'letter' ? 'letter' : 'a4';

    if (pageSize === 'auto') {
      // Fit page size to exact image px converted to mm (72 DPI approx)
      formatParam = [img.width * 0.264583, img.height * 0.264583];
      orientation = img.width > img.height ? 'landscape' : 'portrait';
    }

    if (i === 0) {
      doc = new jsPDF({
        orientation,
        unit: 'mm',
        format: formatParam
      });
    } else if (doc) {
      doc.addPage(formatParam, orientation);
    }

    if (!doc) continue;

    const pWidth = doc.internal.pageSize.getWidth();
    const pHeight = doc.internal.pageSize.getHeight();

    if (pageSize === 'auto') {
      doc.addImage(page.processedDataUrl, 'JPEG', 0, 0, pWidth, pHeight);
    } else {
      const availW = pWidth - marginMm * 2;
      const availH = pHeight - marginMm * 2;
      const fit = calculateFitDimensions(img.width, img.height, availW, availH);
      const posX = marginMm + (availW - fit.w) / 2;
      const posY = marginMm + (availH - fit.h) / 2;

      doc.addImage(page.processedDataUrl, 'JPEG', posX, posY, fit.w, fit.h);
    }
  }

  return doc ? doc.output('blob') : new Blob();
}

/**
 * Calculates aspect-ratio preserving dimensions within target bounds
 */
function calculateFitDimensions(
  imgW: number,
  imgH: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const ratio = Math.min(maxW / imgW, maxH / imgH);
  return {
    w: imgW * ratio,
    h: imgH * ratio
  };
}
