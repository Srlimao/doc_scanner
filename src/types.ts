export type DocSide = 'front' | 'back' | 'extra';

export type FilterMode = 'magic' | 'bw' | 'grayscale' | 'original';

export type PdfLayoutMode = 'multi-page' | 'single-page-dual' | 'fit-page';

export type PdfPageSize = 'a4' | 'letter' | 'auto';

export interface Point {
  x: number;
  y: number;
}

export interface QuadPoints {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

export interface ScannedPage {
  id: string;
  side: DocSide;
  title: string;
  originalDataUrl: string;
  croppedDataUrl: string;
  processedDataUrl: string;
  corners: QuadPoints;
  rotation: number; // 0, 90, 180, 270
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  filter: FilterMode;
}

export interface DocumentScannerState {
  pages: ScannedPage[];
  activeStep: 'scan' | 'crop' | 'enhance' | 'review' | 'export';
  currentSideToScan: DocSide;
  activePageIndex: number;
}
