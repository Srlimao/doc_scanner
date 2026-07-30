import React, { useRef, useState, useEffect } from 'react';
import { Camera, SwitchCamera, Upload, ShieldAlert, AlertTriangle } from 'lucide-react';
import { DocSide } from '../types';

interface CameraScannerProps {
  sideToScan: DocSide;
  onCapture: (imageDataUrl: string) => void;
  pageCount: number;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({
  sideToScan,
  onCapture,
  pageCount
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [aspectPreset, setAspectPreset] = useState<'id' | 'doc'>('id');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isHttpInsecure, setIsHttpInsecure] = useState<boolean>(false);

  // Initialize or update camera stream with constraint fallbacks
  const startCamera = async (mode: 'environment' | 'user') => {
    stopCamera();
    setCameraError(null);

    // Check secure context requirement for mobile WebRTC
    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      setIsHttpInsecure(true);
      setCameraError('Mobile browsers block live camera on HTTP. Please open HTTPS URL or tap "Take Photo with Phone Camera" below.');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API (getUserMedia) is disabled or not supported by this browser.');
      return;
    }

    // Try primary constraint set, then fallback
    const constraintOptions: MediaStreamConstraints[] = [
      { video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
      { video: { facingMode: mode }, audio: false },
      { video: true, audio: false }
    ];

    let mediaStream: MediaStream | null = null;
    let lastError: any = null;

    for (const constraints of constraintOptions) {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        if (mediaStream) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (mediaStream) {
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        try {
          await videoRef.current.play();
        } catch (e) {
          console.warn('Video play interrupted:', e);
        }
      }
      setStream(mediaStream);
      setCameraActive(true);
    } else {
      console.warn('Camera stream failed:', lastError);
      setCameraError(
        lastError?.name === 'NotAllowedError'
          ? 'Camera permission denied. Please grant camera access in browser settings.'
          : 'Unable to start camera stream. You can use the Native Phone Camera button below.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [facingMode]);

  // Capture current video frame to image
  const handleShutter = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    onCapture(dataUrl);
  };

  // Handle uploaded or captured image file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        onCapture(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const sideBadgeText = sideToScan === 'front' ? 'FRONT SIDE' : sideToScan === 'back' ? 'BACK SIDE' : 'PAGE ' + (pageCount + 1);
  const httpsUrl = window.location.href.replace(/^http:/, 'https:');

  return (
    <div className="glass-card" style={{ maxWidth: '850px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ textAlign: 'left' }}>
          <span
            style={{
              background: sideToScan === 'front' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
              color: 'white',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.25rem 0.65rem',
              borderRadius: '6px',
              letterSpacing: '0.05em'
            }}
          >
            STEP 1: {sideBadgeText}
          </span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '0.4rem', fontWeight: 700 }}>
            {sideToScan === 'front' ? 'Capture Front Side of Document' : sideToScan === 'back' ? 'Capture Back Side of Document' : 'Capture Additional Page'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Position document inside guide overlay or snap photo using native camera.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            onClick={() => setAspectPreset('id')}
            className={`btn ${aspectPreset === 'id' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          >
            ID / License
          </button>
          <button
            onClick={() => setAspectPreset('doc')}
            className={`btn ${aspectPreset === 'doc' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          >
            A4 / Document
          </button>
        </div>
      </div>

      {/* Camera Viewport Container */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '420px',
          background: '#04070d',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          border: '1px solid var(--border-bright)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: cameraActive ? 'block' : 'none'
          }}
        />

        {!cameraActive && (
          <div style={{ padding: '2rem', color: 'var(--text-muted)', maxWidth: '500px' }}>
            {isHttpInsecure ? (
              <ShieldAlert size={48} style={{ color: '#f59e0b', marginBottom: '1rem' }} />
            ) : (
              <Camera size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
            )}

            <p style={{ fontSize: '0.95rem', lineHeight: 1.5, color: '#f8fafc' }}>
              {cameraError || 'Initializing camera preview...'}
            </p>

            {isHttpInsecure && (
              <div style={{ marginTop: '1rem' }}>
                <a
                  href={httpsUrl}
                  className="btn btn-primary"
                  style={{ textDecoration: 'none', marginBottom: '0.5rem', display: 'inline-flex' }}
                >
                  Switch to HTTPS ({httpsUrl})
                </a>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                  (Accept the self-signed SSL security prompt on phone to enable WebRTC camera)
                </p>
              </div>
            )}

            {!isHttpInsecure && (
              <button
                onClick={() => startCamera(facingMode)}
                className="btn btn-secondary"
                style={{ marginTop: '1rem' }}
              >
                Retry WebRTC Camera
              </button>
            )}
          </div>
        )}

        {/* Target Overlay Guide Box */}
        {cameraActive && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.35)'
            }}
          >
            <div
              style={{
                width: aspectPreset === 'id' ? '82%' : '70%',
                height: aspectPreset === 'id' ? '55%' : '82%',
                maxWidth: '560px',
                border: '2px dashed var(--accent-emerald)',
                borderRadius: '12px',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45), 0 0 20px rgba(16, 185, 129, 0.4)',
                position: 'relative',
                transition: 'all 0.3s ease'
              }}
            >
              {/* Corner brackets */}
              <div style={{ position: 'absolute', top: -3, left: -3, width: 20, height: 20, borderTop: '4px solid #10b981', borderLeft: '4px solid #10b981', borderRadius: '4px 0 0 0' }} />
              <div style={{ position: 'absolute', top: -3, right: -3, width: 20, height: 20, borderTop: '4px solid #10b981', borderRight: '4px solid #10b981', borderRadius: '0 4px 0 0' }} />
              <div style={{ position: 'absolute', bottom: -3, left: -3, width: 20, height: 20, borderBottom: '4px solid #10b981', borderLeft: '4px solid #10b981', borderRadius: '0 0 0 4px' }} />
              <div style={{ position: 'absolute', bottom: -3, right: -3, width: 20, height: 20, borderBottom: '4px solid #10b981', borderRight: '4px solid #10b981', borderRadius: '0 0 4px 0' }} />

              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: 'rgba(15, 23, 42, 0.75)',
                  padding: '0.4rem 0.9rem',
                  borderRadius: '20px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'white',
                  fontSize: '0.8rem',
                  fontWeight: 600
                }}
              >
                Center {sideBadgeText} Here
              </div>
            </div>
          </div>
        )}

        {/* Camera Switcher Button */}
        {cameraActive && (
          <button
            onClick={toggleCameraFacing}
            className="btn btn-secondary"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              borderRadius: '50%',
              width: '42px',
              height: '42px',
              padding: 0,
              backdropFilter: 'blur(8px)',
              background: 'rgba(15, 23, 42, 0.7)'
            }}
            title="Switch Camera"
          >
            <SwitchCamera size={18} />
          </button>
        )}
      </div>

      {/* Control Buttons Footer */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
        {cameraActive && (
          <button onClick={handleShutter} className="btn btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
            <Camera size={20} />
            <span>Snap {sideToScan === 'front' ? 'Front Side' : sideToScan === 'back' ? 'Back Side' : 'Page'}</span>
          </button>
        )}

        {/* Native Mobile Camera Button (capture="environment") */}
        <button
          onClick={() => cameraInputRef.current?.click()}
          className="btn btn-primary"
          style={{
            padding: '0.85rem 1.5rem',
            fontSize: '0.95rem',
            background: 'linear-gradient(135deg, #6366f1, #4f46e5)'
          }}
        >
          <Camera size={18} />
          <span>Take Photo with Phone Camera</span>
        </button>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />

        {/* Generic File Upload Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="btn btn-secondary"
          style={{ padding: '0.85rem 1.25rem', fontSize: '0.95rem' }}
        >
          <Upload size={18} />
          <span>Upload Image File</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />
      </div>
    </div>
  );
};
