import React, { useRef, useState, useEffect } from 'react';
import { RotateCcw, Check, Maximize } from 'lucide-react';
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
    if (!activeCorner || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const scaleX = imgDimensions.width / rect.width;
    const scaleY = imgDimensions.height / rect.height;

    const x = Math.max(0, Math.min(imgDimensions.width, (clientX - rect.left) * scaleX));
    const y = Math.max(0, Math.min(imgDimensions.height, (clientY - rect.top) * scaleY));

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
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [activeCorner, imgDimensions]);

  // Apply Crop & Warp
  const handleApplyCrop = () => {
    if (!imageRef.current || imgDimensions.width === 0) return;
    const targetSize = calculateTargetSize(corners);
    const warpedCanvas = perspectiveWarp(imageRef.current, corners, targetSize.width, targetSize.height);
    const croppedDataUrl = warpedCanvas.toDataURL('image/jpeg', 0.95);
    onCropComplete(croppedDataUrl, corners);
  };

  // Convert points to 0..1000 scale for SVG viewBox
  const getSvgCoord = (pt: Point) => ({
    x: imgDimensions.width ? (pt.x / imgDimensions.width) * 1000 : 0,
    y: imgDimensions.height ? (pt.y / imgDimensions.height) * 1000 : 0
  });

  const getPct = (pt: Point) => ({
    x: imgDimensions.width ? (pt.x / imgDimensions.width) * 100 : 0,
    y: imgDimensions.height ? (pt.y / imgDimensions.height) * 100 : 0
  });

  const tlSvg = getSvgCoord(corners.topLeft);
  const trSvg = getSvgCoord(corners.topRight);
  const brSvg = getSvgCoord(corners.bottomRight);
  const blSvg = getSvgCoord(corners.bottomLeft);

  const tlPct = getPct(corners.topLeft);
  const trPct = getPct(corners.topRight);
  const brPct = getPct(corners.bottomRight);
  const blPct = getPct(corners.bottomLeft);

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
            <Maximize size={14} /> Full Frame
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
          border: '1px solid var(--border-bright)',
          touchAction: 'none'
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
            userSelect: 'none',
            WebkitUserSelect: 'none'
          }}
        />

        {imageLoaded && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none'
            }}
          >
            {/* Darkened mask outside crop polygon */}
            <path
              d={`M 0,0 L 1000,0 L 1000,1000 L 0,1000 Z M ${tlSvg.x},${tlSvg.y} L ${trSvg.x},${trSvg.y} L ${brSvg.x},${brSvg.y} L ${blSvg.x},${blSvg.y} Z`}
              fillRule="evenodd"
              fill="rgba(0, 0, 0, 0.55)"
            />

            {/* Bright green crop polygon outline */}
            <polygon
              points={`${tlSvg.x},${tlSvg.y} ${trSvg.x},${trSvg.y} ${brSvg.x},${brSvg.y} ${blSvg.x},${blSvg.y}`}
              fill="rgba(16, 185, 129, 0.12)"
              stroke="#10b981"
              strokeWidth="4"
              strokeDasharray="8 4"
            />
          </svg>
        )}

        {/* 4 Interactive Corner Handles */}
        {imageLoaded &&
          [
            { key: 'topLeft', pt: tlPct, label: 'TL' },
            { key: 'topRight', pt: trPct, label: 'TR' },
            { key: 'bottomRight', pt: brPct, label: 'BR' },
            { key: 'bottomLeft', pt: blPct, label: 'BL' }
          ].map(({ key, pt, label }) => (
            <div
              key={key}
              onMouseDown={(e) => {
                e.preventDefault();
                setActiveCorner(key as CornerKey);
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                setActiveCorner(key as CornerKey);
              }}
              style={{
                position: 'absolute',
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                transform: 'translate(-50%, -50%)',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#10b981',
                border: '3px solid #ffffff',
                boxShadow: '0 0 12px rgba(0, 0, 0, 0.6), 0 0 20px rgba(16, 185, 129, 0.9)',
                cursor: 'grab',
                zIndex: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '0.7rem',
                fontWeight: 800,
                userSelect: 'none'
              }}
            >
              {label}
            </div>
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
