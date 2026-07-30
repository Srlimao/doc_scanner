import React from 'react';
import { Scan, FileText, Sparkles, Download, HelpCircle, RefreshCw } from 'lucide-react';
import { DocSide } from '../types';

interface HeaderProps {
  currentStep: 'scan' | 'crop' | 'enhance' | 'review' | 'export';
  currentSide: DocSide;
  pageCount: number;
  onOpenHelp: () => void;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentStep,
  currentSide,
  pageCount,
  onOpenHelp,
  onReset
}) => {
  const getStepClass = (stepKey: string) => {
    const stepsOrder = ['scan', 'crop', 'enhance', 'review', 'export'];
    const currentIndex = stepsOrder.indexOf(currentStep);
    const targetIndex = stepsOrder.indexOf(stepKey);

    if (currentIndex === targetIndex) return 'step-item active';
    if (currentIndex > targetIndex) return 'step-item completed';
    return 'step-item';
  };

  return (
    <header className="app-header">
      <div className="logo-badge">
        <div className="logo-icon">
          <Scan size={24} />
        </div>
        <div className="logo-text">
          <h1>DocScan Pro</h1>
          <p>Dual-Side Scanner & PDF Builder</p>
        </div>
      </div>

      <nav className="step-wizard">
        <div className={getStepClass('scan')}>
          <div className="step-number">1</div>
          <span className="step-text">
            {currentSide === 'front' ? 'Scan Front' : currentSide === 'back' ? 'Scan Back' : 'Capture'}
          </span>
        </div>

        <div className={getStepClass('crop')}>
          <div className="step-number">2</div>
          <span className="step-text">Crop & Flatten</span>
        </div>

        <div className={getStepClass('enhance')}>
          <div className="step-number">3</div>
          <span className="step-text">Filter & Adjust</span>
        </div>

        <div className={getStepClass('export')}>
          <div className="step-number">4</div>
          <span className="step-text">Export PDF</span>
        </div>
      </nav>

      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <button
          onClick={onOpenHelp}
          className="btn btn-secondary"
          title="Scanner Guide"
          style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem' }}
        >
          <HelpCircle size={16} />
          <span>Guide</span>
        </button>

        {pageCount > 0 && (
          <button
            onClick={onReset}
            className="btn btn-secondary"
            title="Start New Document"
            style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem' }}
          >
            <RefreshCw size={16} />
            <span>New Scan</span>
          </button>
        )}
      </div>
    </header>
  );
};
