import React, { useRef, useState, useEffect } from 'react';
import { Camera, SwitchCamera, Upload, ShieldAlert, Maximize2, Minimize2, ZoomIn, Focus } from 'lucide-react';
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
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [objectFitMode, setObjectFitMode] = useState<'contain' | 'cover'>('contain');
  const [aspectPreset, setAspectPreset] = useState<'id' | 'doc'>('id');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isHttpInsecure, setIsHttpInsecure] = useState<boolean>(false);

  // Zoom & Focus capabilities
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number; step: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(1);

  // Enumerate all available camera devices
  const loadDevices = async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
      setDevices(videoInputs);
    } catch (err) {
      console.warn('Enumerate devices error:', err);
    }
  };

  useEffect(() => {
    loadDevices();
  }, [cameraActive]);

  // Start camera with exact device ID or facing mode constraints
  const startCamera = async () => {
    stopCamera();
    setCameraError(null);

    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      setIsHttpInsecure(true);
      setCameraError('Mobile browsers block live camera on HTTP. Open HTTPS URL or tap "Take Photo with Phone Camera" below.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API (getUserMedia) is disabled or not supported by this browser.');
      return;
    }

    const videoConstraints: MediaTrackConstraints = selectedDeviceId
      ? { deviceId: { exact: selectedDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      : { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } };

    const constraintOptions: MediaStreamConstraints[] = [
      { video: videoConstraints, audio: false },
      { video: selectedDeviceId ? { deviceId: selectedDeviceId } : { facingMode }, audio: false },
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
        } catch (e) {}
      }
      setStream(mediaStream);
      setCameraActive(true);

      // Check zoom and focus capabilities
      const track = mediaStream.getVideoTracks()[0];
      if (track) {
        const caps = (track.getCapabilities ? track.getCapabilities() : {}) as any;
        if (caps.zoom) {
          setZoomRange({ min: caps.zoom.min || 1, max: caps.zoom.max || 5, step: caps.zoom.step || 0.1 });
          const settings = (track.getSettings ? track.getSettings() : {}) as any;
          if (settings.zoom) setCurrentZoom(settings.zoom);
        } else {
          setZoomRange(null);
        }

        // Apply continuous focus if available
        if (caps.focusMode && caps.focusMode.includes('continuous')) {
          try {
            await (track as any).applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
          } catch (e) {}
        }
      }
    } else {
      setCameraError(
        lastError?.name === 'NotAllowedError'
          ? 'Camera permission denied in browser settings.'
          : 'Unable to start camera stream. Use the Phone Camera button below.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [facingMode, selectedDeviceId]);

  // Apply zoom changes
  const handleZoomChange = (newZoom: number) => {
    setCurrentZoom(newZoom);
    if (stream) {
      const track = stream.getVideoTracks()[0];
      if (track && (track as any).applyConstraints) {
        (track as any).applyConstraints({ advanced: [{ zoom: newZoom }] }).catch(() => {});
      }
    }
  };

  // Cycle through available camera hardware
  const handleCycleCamera = () => {
    if (devices.length > 1) {
      const currIdx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextIdx = (currIdx + 1) % devices.length;
      setSelectedDeviceId(devices[nextIdx].deviceId);
    } else {
      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    }
  };

  // Snap photo frame
  const handleShutter = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL('image/jpeg', 0.95));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (evt.target?.result) onCapture(evt.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const sideBadgeText = sideToScan === 'front' ? 'FRONT SIDE' : sideToScan === 'back' ? 'BACK SIDE' : 'PAGE ' + (pageCount + 1);

  return (
    <div className="glass-card" style={{ maxWidth: '850px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ textAlign: 'left' }}>
          <span style={{ background: sideToScan === 'front' ? '#10b981' : '#6366f1', color: 'white', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
            STEP 1: {sideBadgeText}
          </span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '0.4rem', fontWeight: 700 }}>
            {sideToScan === 'front' ? 'Capture Front Side' : sideToScan === 'back' ? 'Capture Back Side' : 'Capture Additional Page'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button onClick={() => setAspectPreset('id')} className={`btn ${aspectPreset === 'id' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
            ID / License
          </button>
          <button onClick={() => setAspectPreset('doc')} className={`btn ${aspectPreset === 'doc' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
            A4 / Document
          </button>
        </div>
      </div>

      {/* Camera Viewport Container */}
      <div style={{ position: 'relative', width: '100%', height: '420px', background: '#04070d', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-bright)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <video
          ref={videoRef}
          playsInline
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: objectFitMode,
            display: cameraActive ? 'block' : 'none'
          }}
        />

        {!cameraActive && (
          <div style={{ padding: '2rem', color: 'var(--text-muted)', maxWidth: '500px' }}>
            <ShieldAlert size={48} style={{ color: '#f59e0b', marginBottom: '1rem' }} />
            <p style={{ fontSize: '0.95rem', color: '#f8fafc' }}>{cameraError || 'Initializing camera...'}</p>
          </div>
        )}

        {/* Target Guide Box */}
        {cameraActive && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.35)' }}>
            <div style={{ width: aspectPreset === 'id' ? '82%' : '70%', height: aspectPreset === 'id' ? '55%' : '82%', maxWidth: '560px', border: '2px dashed var(--accent-emerald)', borderRadius: '12px', boxShadow: '0 0 0 9999px rgba(0,0,0,0.45), 0 0 20px rgba(16,185,129,0.4)' }} />
          </div>
        )}

        {/* Viewport Control Badges Overlay */}
        {cameraActive && (
          <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem' }}>
            {/* Toggle Full Frame (Contain) vs Fill Screen (Cover) */}
            <button
              onClick={() => setObjectFitMode((prev) => (prev === 'contain' ? 'cover' : 'contain'))}
              className="btn btn-secondary"
              style={{ borderRadius: '20px', padding: '0.4rem 0.8rem', fontSize: '0.75rem', backdropFilter: 'blur(8px)', background: 'rgba(15,23,42,0.8)' }}
              title="Toggle Full Frame vs Crop Fill"
            >
              {objectFitMode === 'contain' ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              <span>{objectFitMode === 'contain' ? 'Full Sensor' : 'Screen Fill'}</span>
            </button>

            {/* Switch Lens Button */}
            <button
              onClick={handleCycleCamera}
              className="btn btn-secondary"
              style={{ borderRadius: '50%', width: '38px', height: '38px', padding: 0, backdropFilter: 'blur(8px)', background: 'rgba(15,23,42,0.8)' }}
              title="Switch Lens / Camera"
            >
              <SwitchCamera size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Camera Selection Dropdown & Zoom Slider Bar */}
      {cameraActive && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginTop: '0.8rem', padding: '0.6rem 1rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
          {/* Hardware Lens Selector */}
          {devices.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Camera Lens:</span>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                style={{ background: '#04070d', color: 'white', border: '1px solid var(--border-bright)', padding: '0.35rem 0.6rem', borderRadius: '6px', fontSize: '0.8rem' }}
              >
                {devices.map((d, idx) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Zoom Slider */}
          {zoomRange && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
              <ZoomIn size={14} style={{ color: 'var(--accent-emerald)' }} />
              <span>Zoom ({currentZoom.toFixed(1)}x):</span>
              <input
                type="range"
                min={zoomRange.min}
                max={zoomRange.max}
                step={zoomRange.step}
                value={currentZoom}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                style={{ width: '100px', accentColor: 'var(--accent-emerald)' }}
              />
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
        {cameraActive && (
          <button onClick={handleShutter} className="btn btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
            <Camera size={20} />
            <span>Snap {sideToScan === 'front' ? 'Front Side' : sideToScan === 'back' ? 'Back Side' : 'Page'}</span>
          </button>
        )}

        <button onClick={() => cameraInputRef.current?.click()} className="btn btn-primary" style={{ padding: '0.85rem 1.5rem', background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
          <Camera size={18} />
          <span>Phone Camera App</span>
        </button>
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleFileUpload} />

        <button onClick={() => fileInputRef.current?.click()} className="btn btn-secondary" style={{ padding: '0.85rem 1.25rem' }}>
          <Upload size={18} />
          <span>Upload Image</span>
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
      </div>
    </div>
  );
};
