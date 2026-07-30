import React, { useState, useEffect } from 'react';
import { Download, Printer, FileText, Settings, X, CheckCircle } from 'lucide-react';
import { ScannedPage, PdfLayoutMode, PdfPageSize } from '../types';
import { generateDocumentPdf, PdfExportOptions } from '../utils/pdfGenerator';

interface PdfExportModalProps {
  pages: ScannedPage[];
  onClose: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({ pages, onClose }) => {
  const [fileName, setFileName] = useState<string>(`Scanned_Document_${new Date().toISOString().slice(0, 10)}`);
  const [pageSize, setPageSize] = useState<PdfPageSize>('a4');
  const [layoutMode, setLayoutMode] = useState<PdfLayoutMode>(pages.length === 2 ? 'single-page-dual' : 'multi-page');
  const [marginMm, setMarginMm] = useState<number>(10);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const handleBuildPdf = async () => {
    setIsGenerating(true);
    try {
      const options: PdfExportOptions = {
        fileName,
        pageSize,
        layoutMode,
        marginMm
      };
      const blob = await generateDocumentPdf(pages, options);
      setPdfBlob(blob);

      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
      const url = URL.createObjectURL(blob);
      setPdfPreviewUrl(url);
    } catch (err) {
      console.error('PDF Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    handleBuildPdf();
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pageSize, layoutMode, marginMm]);

  const handleDownload = () => {
    if (!pdfBlob) return;
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName.replace(/\.pdf$/i, '')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!pdfPreviewUrl) return;
    const printWin = window.open(pdfPreviewUrl, '_blank');
    if (printWin) {
      printWin.focus();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '900px', height: '85vh' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileText className="text-emerald" size={24} style={{ color: 'var(--accent-emerald)' }} />
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Export PDF Document</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Customize layout & download clean PDF scan</p>
            </div>
          </div>

          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem', padding: '1.25rem' }}>
          {/* Settings Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                PDF FILE NAME
              </label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  background: '#04070d',
                  border: '1px solid var(--border-bright)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'white',
                  fontFamily: 'inherit',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                LAYOUT MODE
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {pages.length >= 2 && (
                  <button
                    onClick={() => setLayoutMode('single-page-dual')}
                    className={`btn ${layoutMode === 'single-page-dual' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '0.82rem', justifyContent: 'flex-start', textAlign: 'left' }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>Single-Page Dual Side (2-in-1)</div>
                      <div style={{ fontSize: '0.72rem', opacity: 0.8 }}>Stack Front & Back on 1 sheet (ID cards)</div>
                    </div>
                  </button>
                )}

                <button
                  onClick={() => setLayoutMode('multi-page')}
                  className={`btn ${layoutMode === 'multi-page' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.82rem', justifyContent: 'flex-start', textAlign: 'left' }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>Multi-Page PDF</div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.8 }}>1 scanned side per page</div>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                PAGE FORMAT
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                <button
                  onClick={() => setPageSize('a4')}
                  className={`btn ${pageSize === 'a4' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  A4
                </button>
                <button
                  onClick={() => setPageSize('letter')}
                  className={`btn ${pageSize === 'letter' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  Letter
                </button>
                <button
                  onClick={() => setPageSize('auto')}
                  className={`btn ${pageSize === 'auto' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  Auto Fit
                </button>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                PAGE MARGINS
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                <button
                  onClick={() => setMarginMm(10)}
                  className={`btn ${marginMm === 10 ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  Standard
                </button>
                <button
                  onClick={() => setMarginMm(5)}
                  className={`btn ${marginMm === 5 ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  Compact
                </button>
                <button
                  onClick={() => setMarginMm(0)}
                  className={`btn ${marginMm === 0 ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem' }}
                >
                  Zero
                </button>
              </div>
            </div>
          </div>

          {/* PDF Preview Window */}
          <div
            style={{
              background: '#04070d',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-bright)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {isGenerating ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Generating PDF Preview...
              </div>
            ) : pdfPreviewUrl ? (
              <iframe
                src={pdfPreviewUrl}
                title="PDF Document Preview"
                style={{ width: '100%', height: '100%', border: 'none', background: '#525659' }}
              />
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No preview available
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={handlePrint} className="btn btn-secondary" disabled={!pdfBlob}>
            <Printer size={18} />
            <span>Print PDF</span>
          </button>

          <button onClick={handleDownload} className="btn btn-primary" style={{ padding: '0.75rem 1.8rem' }} disabled={!pdfBlob}>
            <Download size={18} />
            <span>Download PDF File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
