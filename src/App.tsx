import React, { useState } from 'react';
import { Header } from './components/Header';
import { CameraScanner } from './components/CameraScanner';
import { CornerCropModal } from './components/CornerCropModal';
import { ImageEnhancer } from './components/ImageEnhancer';
import { PageManager } from './components/PageManager';
import { PdfExportModal } from './components/PdfExportModal';
import { HelpModal } from './components/HelpModal';
import { ScannedPage, DocSide, QuadPoints } from './types';
import { getDefaultCorners } from './utils/imageProcessing';

export function App() {
  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [activeStep, setActiveStep] = useState<'scan' | 'crop' | 'enhance' | 'review' | 'export'>('scan');
  const [currentSideToScan, setCurrentSideToScan] = useState<DocSide>('front');
  const [pendingCaptureUrl, setPendingCaptureUrl] = useState<string | null>(null);
  const [activePageIndex, setActivePageIndex] = useState<number | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);

  // 1. Photo Captured or Uploaded
  const handlePhotoCaptured = (imageDataUrl: string) => {
    setPendingCaptureUrl(imageDataUrl);
    setActiveStep('crop');
  };

  // 2. Corner Crop Completed
  const handleCropComplete = (croppedDataUrl: string, corners: QuadPoints) => {
    if (!pendingCaptureUrl) return;

    if (activePageIndex !== null && activePageIndex < pages.length) {
      // Updating an existing page
      const updatedPages = [...pages];
      updatedPages[activePageIndex] = {
        ...updatedPages[activePageIndex],
        originalDataUrl: pendingCaptureUrl,
        croppedDataUrl,
        processedDataUrl: croppedDataUrl,
        corners
      };
      setPages(updatedPages);
      setActiveStep('enhance');
    } else {
      // Creating a new scanned page
      const title =
        currentSideToScan === 'front'
          ? 'Front Side'
          : currentSideToScan === 'back'
          ? 'Back Side'
          : `Page ${pages.length + 1}`;

      const newPage: ScannedPage = {
        id: `page_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        side: currentSideToScan,
        title,
        originalDataUrl: pendingCaptureUrl,
        croppedDataUrl,
        processedDataUrl: croppedDataUrl,
        corners,
        rotation: 0,
        brightness: 0,
        contrast: 0,
        filter: 'magic'
      };

      const newPagesList = [...pages, newPage];
      setPages(newPagesList);
      setActivePageIndex(newPagesList.length - 1);
      setActiveStep('enhance');
    }
  };

  // 3. Enhancement Filters Saved
  const handleSaveEnhancement = (updatedFields: Partial<ScannedPage>) => {
    if (activePageIndex === null || activePageIndex >= pages.length) return;

    const updatedPages = [...pages];
    updatedPages[activePageIndex] = {
      ...updatedPages[activePageIndex],
      ...updatedFields
    };
    setPages(updatedPages);

    // Flow control: If we just finished Front side and don't have Back side, automatically prompt to scan Back side!
    if (currentSideToScan === 'front' && !pages.some((p) => p.side === 'back')) {
      setCurrentSideToScan('back');
      setActivePageIndex(null);
      setPendingCaptureUrl(null);
      setActiveStep('scan');
    } else {
      setActiveStep('review');
    }
  };

  // Page Gallery Management Handlers
  const handleAddPage = (side: 'back' | 'extra') => {
    setCurrentSideToScan(side);
    setActivePageIndex(null);
    setPendingCaptureUrl(null);
    setActiveStep('scan');
  };

  const handleEditPage = (index: number) => {
    setActivePageIndex(index);
    setPendingCaptureUrl(pages[index].originalDataUrl);
    setActiveStep('enhance');
  };

  const handleDeletePage = (index: number) => {
    const updated = pages.filter((_, i) => i !== index);
    setPages(updated);
    if (updated.length === 0) {
      setCurrentSideToScan('front');
      setActiveStep('scan');
    }
  };

  const handleMovePage = (index: number, direction: 'left' | 'right') => {
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= pages.length) return;

    const updated = [...pages];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setPages(updated);
  };

  const handleResetSession = () => {
    if (window.confirm('Start a new document scanning session? Current scans will be cleared.')) {
      setPages([]);
      setCurrentSideToScan('front');
      setActivePageIndex(null);
      setPendingCaptureUrl(null);
      setActiveStep('scan');
      setShowExportModal(false);
    }
  };

  return (
    <div className="app-container">
      <Header
        currentStep={activeStep}
        currentSide={currentSideToScan}
        pageCount={pages.length}
        onOpenHelp={() => setShowHelpModal(true)}
        onReset={handleResetSession}
      />

      <main style={{ flex: 1, paddingBottom: '2.5rem' }}>
        {activeStep === 'scan' && (
          <CameraScanner
            sideToScan={currentSideToScan}
            onCapture={handlePhotoCaptured}
            pageCount={pages.length}
          />
        )}

        {activeStep === 'crop' && pendingCaptureUrl && (
          <CornerCropModal
            imageDataUrl={pendingCaptureUrl}
            onCropComplete={handleCropComplete}
            onCancel={() => setActiveStep('scan')}
          />
        )}

        {activeStep === 'enhance' && activePageIndex !== null && pages[activePageIndex] && (
          <ImageEnhancer
            page={pages[activePageIndex]}
            onSaveEnhancement={handleSaveEnhancement}
            onBack={() => setActiveStep('crop')}
          />
        )}

        {activeStep === 'review' && (
          <PageManager
            pages={pages}
            onAddPage={handleAddPage}
            onEditPage={handleEditPage}
            onRetakePage={(idx) => handleAddPage(pages[idx].side === 'back' ? 'back' : 'extra')}
            onDeletePage={handleDeletePage}
            onMovePage={handleMovePage}
            onProceedToExport={() => setShowExportModal(true)}
          />
        )}
      </main>

      {showExportModal && (
        <PdfExportModal pages={pages} onClose={() => setShowExportModal(false)} />
      )}

      {showHelpModal && (
        <HelpModal onClose={() => setShowHelpModal(false)} />
      )}
    </div>
  );
}
