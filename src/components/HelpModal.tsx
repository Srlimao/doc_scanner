import React from 'react';
import { X, Camera, Crop, Sparkles, FileText, CheckCircle2 } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '650px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileText size={22} style={{ color: 'var(--accent-emerald)' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>How to Scan Documents & ID Cards</h3>
          </div>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '0.6rem', borderRadius: '50%', color: '#10b981' }}>
              <Camera size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.2rem' }}>1. Capture Front & Back Sides</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Place your document on a flat surface with high contrast background (e.g. dark table for white cards). Use camera shutter or upload photo file.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '0.6rem', borderRadius: '50%', color: '#6366f1' }}>
              <Crop size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.2rem' }}>2. Drag Corner Crop Handles</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Drag the 4 corner handles to align with the physical document corners. The hardware-accelerated warp will flatten angled or skewed shots into clean rectangles.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ background: 'rgba(245, 158, 11, 0.15)', padding: '0.6rem', borderRadius: '50%', color: '#f59e0b' }}>
              <Sparkles size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.2rem' }}>3. Apply Filters & Enhancements</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Select <strong>Magic Color</strong> to sharpen text & whiten background, or <strong>B&W Document</strong> for high-contrast crisp text scan.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '0.6rem', borderRadius: '50%', color: '#10b981' }}>
              <FileText size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.2rem' }}>4. Download PDF (Multi-Page or 2-in-1 Dual Layout)</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Choose <strong>Single-Page Dual Side (2-in-1)</strong> to stack both Front and Back sides on a single page, or export as multi-page PDF.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn btn-primary" style={{ padding: '0.65rem 1.5rem' }}>
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
};
