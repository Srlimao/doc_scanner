import React, { useRef, useState, useEffect } from 'react';
import { Crop, RotateCcw, Check, ZoomIn } from 'lucide-react';
import { QuadPoints, Point } from '../types';
import { getDefaultCorners, calculateTargetSize, perspectiveWarp } from '../utils/imageProcessing';

interface CornerCropModalProps {
  imageDataUrl: string;
  onCropComplete: (croppedDataUrl: string, corners: QuadPoints) => void;
  onCancel: () => void;
}

type CornerKey = 'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft';

export const CornerCropModal: React.FC<CornerCropModalProps> = ({
  imageDataUrl,
  onCropComplete,
  onCancel
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const [imgDimensions, setImgDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [corners, setCorners] = useState<QuadPoints>({
    topLeft: { x: 0, y: 0 },
    topRight: { x: 0, y: 0 },
    bottomRight: { x: 0, y: 0 },
    bottomLeft: { x: 0, y: 0 }
  });
  const [activeCorner, setActiveCorner] = useState<CornerKey | null>(null);

  // Initialize corners when image loads
  const handleImageLoad = () => {
    if (!imageRef.current) return;
    const w = imageRef.current.naturalWidth;
    const h = imageRef.current.naturalHeight;
    setImgDimensions({ width: w, height: h });
    setCorners(getDefaultCorners(w, h));
    setImageLoaded(true);
  };

  const handleResetCorners = () => {
    if (imgDimensions.width > 0) {
      setCorners(getDefaultCorners(imgDimensions.width, imgDimensions.height));
    }
  };

  const handleFullImage = () => {
    if (imgDimensions.width > 0) {
      setCorners({
        topLeft: { x: 0, y: 0 },
        topRight: { x: imgDimensions.width, y: 0 },
        bottomRight: { x: imgDimensions.width, y: imgDimensions.height },
        bottomLeft: { x: 0, y: imgDimensions.height }
      });
    }
  };

  // Convert container mouse/touch position to natural image coordinates
  const updateCornerPos = (clientX: number, clientY: number) => {
    if (!activeCorner || !imageRef.current || !containerRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const scaleX = imgDimensions.width / rect.width;
    const scaleY = imgDimensions.height / rect.height;

    let x = Math.max(0, Math.min(imgDimensions.width, (clientX - rect.left) * scaleX));
    let y = Math.max(0, Math.min(imgDimensions.height, (clientY - rect.top) * scaleY));

    setCorners((prev) => ({
      ...prev,
      [activeCorner]: { x, y }
    }));
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (activeCorner) updateCornerPos(e.clientX, e.clientY);
    };
    const handleMouseUp = () => setActiveCorner(null);

    const handleTouchMove = (e: TouchEvent) => {
      if (activeCorner && e.touches[0]) {
        updateCornerPos(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    if (activeCorner) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [activeCorner]);

  // Apply Crop & Warp
  const handleApplyCrop = () => {
    if (!imageRef.current || imgDimensions.width === 0) return;
    const targetSize = calculateTargetSize(corners);
    const warpedCanvas = perspectiveWarp(imageRef.current, corners, targetSize.width, targetSize.height);
    const croppedDataUrl = warpedCanvas.toDataURL('image/jpeg', 0.95);
    onCropComplete(croppedDataUrl, corners);
  };

  // Get percentage coordinates for SVG overlay rendering
  const getPct = (pt: Point) => ({
    x: imgDimensions.width ? (pt.x / imgDimensions.width) * 100 : 0,
    y: imgDimensions.height ? (pt.y / imgDimensions.height) * 100 : 0
  });

  const tl = getPct(corners.topLeft);
  const tr = getPct(corners.topRight);
  const br = getPct(corners.bottomRight);
  const bl = getPct(corners.bottomLeft);

  return (
    <div className="glass-card" style={{ maxWidth: '850px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ textAlign: 'left' }}>
          <span style={{ background: '#10b981', color: 'white', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
            STEP 2: CORNER CROP
          </span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '0.4rem', fontWeight: 700 }}>
            Adjust Document Corners to Flatten
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Drag the 4 corner handles to align with the edges of your physical document.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button onClick={handleResetCorners} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
            <RotateCcw size={14} /> Auto Inset
          </button>
          <button onClick={handleFullImage} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
            Full Frame
          </button>
        </div>
      </div>

      {/* Image & Interactive SVG Overlay */}
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          display: 'inline-block',
          maxWidth: '100%',
          maxHeight: '500px',
          background: '#04070d',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          border: '1px solid var(--border-bright)'
        }}
      >
        <img
          ref={imageRef}
          src={imageDataUrl}
          alt="Original Capture"
          onLoad={handleImageLoad}
          style={{
            maxWidth: '100%',
            maxHeight: '480px',
            display: 'block',
            userSelect: 'none'
          }}
        />

        {imageLoaded && (
          <svg
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none'
            }}
          >
            {/* Darkened mask outside crop area */}
            <polygon
              points={`0,0 100,0 100,100 0,100`}
              fill="rgba(0, 0, 0, 0.45)"
            />
            {/* Clear crop polygon */}
            <polygon
              points={`${tl.x}%,${tl.y}% ${tr.x}%,${tr.y}% ${br.x}%,${br.y}% ${bl.x}%,${bl.y}%`}
              fill="rgba(16, 185, 129, 0.15)"
              stroke="#10b981"
              strokeWidth="2.5"
            />
          </svg>
        )}

        {/* 4 Interactive Corner Handles */}
        {imageLoaded &&
          [
            { key: 'topLeft', pt: tl, label: 'TL' },
            { key: 'topRight', pt: tr, label: 'TR' },
            { key: 'bottomRight', pt: br, label: 'BR' },
            { key: 'bottomLeft', pt: bl, label: 'BL' }
          ].map(({ key, pt, label }) => (
            <div
              key={key}
              onMouseDown={() => setActiveCorner(key as CornerKey)}
              onTouchStart={() => setActiveCorner(key as CornerKey)}
              style={{
                position: 'absolute',
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                transform: 'translate(-50%, -50%)',
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: '#10b981',
                border: '3px solid #ffffff',
                boxShadow: '0 0 10px rgba(0, 0, 0, 0.5), 0 0 15px rgba(16, 185, 129, 0.8)',
                cursor: 'grab',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '0.65rem',
                fontWeight: 800
              }}
            />
          ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
        <button onClick={onCancel} className="btn btn-secondary">
          Retake Photo
        </button>
        <button onClick={handleApplyCrop} className="btn btn-primary" style={{ padding: '0.8rem 1.8rem' }}>
          <Check size={18} />
          <span>Confirm Crop & Flatten</span>
        </button>
      </div>
    </div>
  );
};
