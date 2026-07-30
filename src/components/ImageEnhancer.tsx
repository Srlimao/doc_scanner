import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Sun, Contrast, RotateCw, Check, Undo } from 'lucide-react';
import { FilterMode, ScannedPage } from '../types';
import { applyImageFilters } from '../utils/imageProcessing';

interface ImageEnhancerProps {
  page: ScannedPage;
  onSaveEnhancement: (updatedPage: Partial<ScannedPage>) => void;
  onBack: () => void;
}

export const ImageEnhancer: React.FC<ImageEnhancerProps> = ({
  page,
  onSaveEnhancement,
  onBack
}) => {
  const [filter, setFilter] = useState<FilterMode>(page.filter || 'magic');
  const [rotation, setRotation] = useState<number>(page.rotation || 0);
  const [brightness, setBrightness] = useState<number>(page.brightness || 0);
  const [contrast, setContrast] = useState<number>(page.contrast || 0);
  const [previewUrl, setPreviewUrl] = useState<string>(page.croppedDataUrl);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  // Load cropped image into memory canvas for filter processing
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      sourceImageRef.current = img;
      renderProcessedImage(img, filter, rotation, brightness, contrast);
    };
    img.src = page.croppedDataUrl;
  }, [page.croppedDataUrl]);

  const renderProcessedImage = (
    img: HTMLImageElement,
    f: FilterMode,
    rot: number,
    b: number,
    c: number
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const resultDataUrl = applyImageFilters(canvas, f, rot, b, c);
    setPreviewUrl(resultDataUrl);
  };

  const updateFilters = (newFilter?: FilterMode, newRot?: number, newB?: number, newC?: number) => {
    const f = newFilter !== undefined ? newFilter : filter;
    const rot = newRot !== undefined ? newRot : rotation;
    const b = newB !== undefined ? newB : brightness;
    const c = newC !== undefined ? newC : contrast;

    if (newFilter !== undefined) setFilter(newFilter);
    if (newRot !== undefined) setRotation(newRot);
    if (newB !== undefined) setBrightness(newB);
    if (newC !== undefined) setContrast(newC);

    if (sourceImageRef.current) {
      renderProcessedImage(sourceImageRef.current, f, rot, b, c);
    }
  };

  const handleRotateRight = () => {
    const nextRot = (rotation + 90) % 360;
    updateFilters(undefined, nextRot);
  };

  const handleConfirmSave = () => {
    onSaveEnhancement({
      filter,
      rotation,
      brightness,
      contrast,
      processedDataUrl: previewUrl
    });
  };

  return (
    <div className="glass-card" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <span style={{ background: '#6366f1', color: 'white', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
            STEP 3: ENHANCE SCAN
          </span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '0.4rem', fontWeight: 700 }}>
            Enhance & Adjust ({page.title})
          </h2>
        </div>

        <button onClick={handleRotateRight} className="btn btn-secondary">
          <RotateCw size={18} />
          <span>Rotate 90°</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem', alignItems: 'start' }}>
        {/* Preview Image Container */}
        <div
          style={{
            background: '#04070d',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
            border: '1px solid var(--border-bright)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '380px'
          }}
        >
          <img
            src={previewUrl}
            alt="Processed Scan Preview"
            style={{
              maxWidth: '100%',
              maxHeight: '440px',
              borderRadius: '6px',
              boxShadow: '0 8px 25px rgba(0,0,0,0.5)'
            }}
          />
        </div>

        {/* Filter Controls Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
              DOCUMENT FILTERS
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button
                onClick={() => updateFilters('magic')}
                className={`btn ${filter === 'magic' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.82rem', padding: '0.5rem 0.6rem' }}
              >
                <Sparkles size={14} /> Magic Color
              </button>

              <button
                onClick={() => updateFilters('bw')}
                className={`btn ${filter === 'bw' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.82rem', padding: '0.5rem 0.6rem' }}
              >
                B&W Document
              </button>

              <button
                onClick={() => updateFilters('grayscale')}
                className={`btn ${filter === 'grayscale' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.82rem', padding: '0.5rem 0.6rem' }}
              >
                Grayscale
              </button>

              <button
                onClick={() => updateFilters('original')}
                className={`btn ${filter === 'original' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.82rem', padding: '0.5rem 0.6rem' }}
              >
                Original
              </button>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Sun size={14} /> Brightness
                </span>
                <span>{brightness}</span>
              </div>
              <input
                type="range"
                min="-60"
                max="60"
                value={brightness}
                onChange={(e) => updateFilters(undefined, undefined, parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-emerald)' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Contrast size={14} /> Contrast
                </span>
                <span>{contrast}</span>
              </div>
              <input
                type="range"
                min="-60"
                max="60"
                value={contrast}
                onChange={(e) => updateFilters(undefined, undefined, undefined, parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-emerald)' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: 'auto' }}>
            <button onClick={handleConfirmSave} className="btn btn-primary" style={{ padding: '0.8rem' }}>
              <Check size={18} />
              <span>Save & Continue</span>
            </button>
            <button onClick={onBack} className="btn btn-secondary" style={{ fontSize: '0.85rem' }}>
              <Undo size={14} /> Back to Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
