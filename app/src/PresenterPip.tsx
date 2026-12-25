import { useEffect, useRef, useState } from 'react';

interface PresenterPipProps {
  aktif: boolean;
  onTutup: () => void;
}

export function PresenterPip({ aktif, onTutup }: PresenterPipProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streamAktif, setStreamAktif] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [posisi, setPosisi] = useState<{ x: number; y: number }>({ x: 24, y: 24 });
  const [sedangDrag, setSedangDrag] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (!aktif) {
      if (videoRef.current && videoRef.current.srcObject) {
        const s = videoRef.current.srcObject as MediaStream;
        s.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
      setStreamAktif(false);
      setPesanError(null);
      return;
    }

    navigator.mediaDevices?.getUserMedia?.({ video: { width: { ideal: 320 }, height: { ideal: 240 } } })
      .then((s) => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
        setStreamAktif(true);
        setPesanError(null);
      })
      .catch((err) => {
        // Fallback anggun jika kamera tidak diizinkan atau tidak ada hardware webcam
        setPesanError(err?.message ? `Webcam offline (${err.message})` : 'Webcam tidak terhubung');
        setStreamAktif(false);
      });

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [aktif]);

  if (!aktif) return null;

  const onPointerDown = (e: React.PointerEvent) => {
    setSedangDrag(true);
    dragOffsetRef.current = {
      x: e.clientX - posisi.x,
      y: e.clientY - posisi.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!sedangDrag) return;
    setPosisi({
      x: Math.max(10, Math.min(window.innerWidth - 300, e.clientX - dragOffsetRef.current.x)),
      y: Math.max(10, Math.min(window.innerHeight - 240, e.clientY - dragOffsetRef.current.y)),
    });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    setSedangDrag(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="presenter-pip-container"
      style={{
        position: 'fixed',
        left: `${posisi.x}px`,
        bottom: `${posisi.y}px`,
        width: '280px',
        height: '210px',
        zIndex: 9999,
        background: 'var(--kartu)',
        borderRadius: '12px',
        border: '2px solid var(--info)',
        boxShadow: '0 12px 36px rgba(0,0,0,0.7)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header Bar */}
      <div
        className="presenter-pip-header"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        style={{
          cursor: sedangDrag ? 'grabbing' : 'grab',
          background: 'var(--kartu)',
          padding: '6px 10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--navy-garis)',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: 'var(--bahaya)', animation: 'pulse 1.5s infinite', fontSize: '10px' }}>●</span>
          <b style={{ fontSize: '11px', color: 'var(--tinta)', letterSpacing: '0.04em' }}>PRESENTER PiP (F124)</b>
        </div>
        <button
          onClick={onTutup}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--tinta-3)',
            cursor: 'pointer',
            fontSize: '12px',
            padding: '2px 4px',
            lineHeight: 1,
          }}
          title="Tutup PiP"
        >
          ✕
        </button>
      </div>

      {/* Video Content */}
      <div style={{ position: 'relative', flex: 1, background: 'var(--kartu)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {streamAktif ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '12px', color: 'var(--tinta-3)' }}>
            <div style={{ fontSize: '28px', marginBottom: '4px' }}>🎙️</div>
            <div style={{ fontSize: '11px', color: 'var(--tinta)', fontWeight: 600 }}>Presenter Mode: Online Pitching</div>
            <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '2px' }}>
              {pesanError ?? 'Menghubungkan kamera...'}
            </div>
            <div style={{ fontSize: '9px', color: 'var(--info)', marginTop: '6px' }}>
              Bank BTN Hackathon 2026
            </div>
          </div>
        )}

        {/* Lower Banner Overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: '4px',
            left: '6px',
            right: '6px',
            background: 'var(--kartu-3)',
            backdropFilter: 'blur(4px)',
            borderRadius: '6px',
            padding: '3px 6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '9px',
            border: '1px solid var(--garis)',
          }}
        >
          <span style={{ color: 'var(--garis)', fontWeight: 600 }}>SIGAP Digital Twin</span>
          <span style={{ color: 'var(--info)' }}>Demo Pitch</span>
        </div>
      </div>
    </div>
  );
}
