import React from 'react';
import { ScannedPage } from '../types';
import { Plus, Trash2, Edit3, ArrowLeft, ArrowRight, FileCheck, Download } from 'lucide-react';

interface PageManagerProps {
  pages: ScannedPage[];
  onAddPage: (side: 'back' | 'extra') => void;
  onEditPage: (index: number) => void;
  onRetakePage: (index: number) => void;
  onDeletePage: (index: number) => void;
  onMovePage: (index: number, direction: 'left' | 'right') => void;
  onProceedToExport: () => void;
}

export const PageManager: React.FC<PageManagerProps> = ({
  pages,
  onAddPage,
  onEditPage,
  onRetakePage,
  onDeletePage,
  onMovePage,
  onProceedToExport
}) => {
  const hasFront = pages.some((p) => p.side === 'front');
  const hasBack = pages.some((p) => p.side === 'back');

  return (
    <div className="glass-card" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span style={{ background: '#10b981', color: 'white', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
            REVIEW & MANAGE ({pages.length} {pages.length === 1 ? 'PAGE' : 'PAGES'})
          </span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '0.4rem', fontWeight: 700 }}>
            Document Pages Gallery
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Verify your scanned Front & Back sides before generating the PDF document.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem' }}>
          {!hasBack && (
            <button onClick={() => onAddPage('back')} className="btn btn-indigo">
              <Plus size={16} /> Scan Back Side
            </button>
          )}
          <button onClick={() => onAddPage('extra')} className="btn btn-secondary">
            <Plus size={16} /> Add Page
          </button>
        </div>
      </div>

      {/* Grid of Scanned Pages */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem'
        }}
      >
        {pages.map((page, idx) => (
          <div
            key={page.id}
            style={{
              background: '#04070d',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-bright)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 4px 15px rgba(0,0,0,0.4)',
              position: 'relative'
            }}
          >
            {/* Side Label Badge */}
            <div
              style={{
                padding: '0.5rem 0.75rem',
                background: page.side === 'front' ? 'rgba(16, 185, 129, 0.2)' : page.side === 'back' ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255,255,255,0.08)',
                color: page.side === 'front' ? '#a7f3d0' : page.side === 'back' ? '#c7d2fe' : 'white',
                fontSize: '0.75rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border-subtle)'
              }}
            >
              <span>{page.title.toUpperCase()}</span>
              <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>#{idx + 1}</span>
            </div>

            {/* Thumbnail Preview */}
            <div
              style={{
                padding: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '200px',
                background: '#0a0f1d'
              }}
            >
              <img
                src={page.processedDataUrl}
                alt={page.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: '180px',
                  objectFit: 'contain',
                  borderRadius: '4px'
                }}
              />
            </div>

            {/* Action Bar */}
            <div
              style={{
                padding: '0.6rem 0.75rem',
                background: 'rgba(255,255,255,0.03)',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  disabled={idx === 0}
                  onClick={() => onMovePage(idx, 'left')}
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.5rem', opacity: idx === 0 ? 0.3 : 1 }}
                  title="Move Left"
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  disabled={idx === pages.length - 1}
                  onClick={() => onMovePage(idx, 'right')}
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.5rem', opacity: idx === pages.length - 1 ? 0.3 : 1 }}
                  title="Move Right"
                >
                  <ArrowRight size={14} />
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.3rem' }}>
                <button
                  onClick={() => onEditPage(idx)}
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.5rem' }}
                  title="Edit Filters/Crop"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={() => onDeletePage(idx)}
                  className="btn btn-danger"
                  style={{ padding: '0.35rem 0.5rem' }}
                  title="Delete Page"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Export Action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          {!hasBack ? '💡 Tip: Add the Back side for complete 2-sided document scan.' : '✅ Front and Back sides captured cleanly!'}
        </div>

        <button onClick={onProceedToExport} className="btn btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
          <FileCheck size={20} />
          <span>Generate PDF Document</span>
        </button>
      </div>
    </div>
  );
};
