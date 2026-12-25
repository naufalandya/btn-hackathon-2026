/**
 * F125 - Feed Kamera (render 3D dari sudut pandang kamera 1:1 simulasi).
 *
 * KEJUJURAN YANG MENENTUKAN DESAIN: tidak ada ESP32-CAM yang dibeli (R01).
 * "Feed" ini bukan rekaman video palsu, melainkan render 1:1 dari digital twin
 * pada koordinat dan orientasi kamera nyata — lengkap dengan perabotan, bukaan,
 * terrain halaman/carport, pencahayaan alami, dan layer keselamatan.
 *
 * OPTIMISASI PERFORMA TINGGI (Zero-Lag Dashboard):
 * 1. Intersection Observer: WebGL Canvas hanya aktif saat tampak di viewport (in-view).
 * 2. On-Demand Render Loop (frameloop="demand"): 0% GPU load saat idle/diam.
 * 3. Render invalidation terkontrol: animasi halus 1.4 detik hanya saat pintu dibuka/tutup.
 * 4. Isolasi Jam Live (JamCctv): interval 1 detik tidak memicu re-render canvas Three.js.
 * 5. Pencahayaan Ringan Tanpa Shadow-Map 2048: memangkas draw-calls & GPU bandwidth drastis.
 * 6. Pemangkasan Mesh per Kamera: kamera indoor tidak me-render terrain luar rumah.
 * 7. DPR Cap [1, 1.25]: menjaga render super cepat di layar Retina / 4K / DPI scaling tinggi.
 */
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import type { GeometriUnit, KameraKeamanan, UnitRumah } from '@sigap/shared';
import { Bangunan } from './Bangunan.tsx';
import { OverlayBukaan } from './Bukaan.tsx';
import { Terrain } from './Terrain.tsx';
import { PerabotRumah } from './Perabot.tsx';
import { LayerKeselamatan } from './Keselamatan.tsx';
import { arahKeVektor, keThree } from './util3d.ts';
import { useTwin } from './store.ts';
import { useUi } from './KonteksUi.tsx';

const TILT_DERAJAT = 14;

/** Hook pengamat viewport untuk menghemat resource GPU saat elemen belum/tidak di-scroll */
function useElemenInView(margin = '180px') {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: margin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [margin]);

  return [ref, inView] as const;
}

/** Komponen jam live terisolasi: render 1 detik tidak menyentuh komponen 3D */
function JamCctv() {
  const [jam, setJam] = useState(() => new Date().toLocaleTimeString('id-ID'));

  useEffect(() => {
    const id = window.setInterval(() => {
      setJam(new Date().toLocaleTimeString('id-ID'));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return <span className="feed-kamera-jam">{jam} WIB</span>;
}

/** Kamera perspektif tervalidasi: orientasi dihitung sekali tanpa updateProjectionMatrix di tiap frame */
function SudutPandang({ k }: { k: KameraKeamanan }) {
  const pos = useMemo(() => keThree(k.posisi), [k.posisi]);
  const arah = useMemo(() => arahKeVektor(k.arahDerajat, TILT_DERAJAT), [k.arahDerajat]);
  const target = useMemo<[number, number, number]>(
    () => [pos[0] + arah.x * 5, pos[1] + arah.y * 5, pos[2] + arah.z * 5],
    [pos, arah],
  );
  const camRef = useRef<THREE.PerspectiveCamera>(null);

  useEffect(() => {
    if (camRef.current) {
      camRef.current.position.set(...pos);
      camRef.current.lookAt(...target);
      camRef.current.updateProjectionMatrix();
    }
  }, [pos, target]);

  return (
    <PerspectiveCamera
      ref={camRef}
      makeDefault
      position={pos}
      fov={k.fovDerajat}
      near={0.05}
      far={120}
    />
  );
}

/**
 * Controller frame on-demand: memicu render 60 FPS hanya selama 1.4 detik saat ada aksi
 * (misal pintu dibuka/tutup), lalu kembali tidur (0% GPU).
 */
function PengaturFrameDemand({ pemicu }: { pemicu: unknown }) {
  const { invalidate } = useThree();

  useEffect(() => {
    let frameId: number;
    const start = performance.now();
    const tick = (now: number) => {
      invalidate();
      if (now - start < 1400) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [pemicu, invalidate]);

  return null;
}

/** Pencahayaan CCTV teroptimasi tanpa shadow map berat */
function PencahayaanCctv({ jenis }: { jenis: 'luar' | 'dalam' }) {
  return (
    <>
      <color attach="background" args={['#070b12']} />
      <hemisphereLight args={['#e2e8f0', '#334155', jenis === 'dalam' ? 1.45 : 1.15]} />
      <directionalLight position={[10, 16, 8]} intensity={1.3} />
      {jenis === 'dalam' && (
        <pointLight position={[1.5, 2.5, 2.0]} intensity={2.0} distance={8} decay={1.5} color="#fff8ee" />
      )}
    </>
  );
}

function FeedKameraKomponen({ kamera, geo, unit }: {
  kamera: KameraKeamanan; geo: GeometriUnit; unit: UnitRumah;
}) {
  const t = useTwin();
  const ui = useUi();
  const [wadahRef, isVisible] = useElemenInView('200px');

  // Evaluasi pembukaan pintu terhubung (smart lock/servo atau manual)
  const pintuTerbuka = useMemo(() => {
    return (b: (typeof unit.bukaan)[number]): boolean => {
      if (!b.kontrolSlotId) return t.pintuSimulasi[b.id] ?? false;
      const r = t.perangkat.find((p) => p.slotId === b.kontrolSlotId);
      return typeof r?.reported.set_servo === 'number' && r.reported.set_servo >= 45;
    };
  }, [t.pintuSimulasi, t.perangkat]);

  const pintuUtama = useMemo(
    () => unit.bukaan.find((b) => b.id === 'b-pintu-depan') ?? unit.bukaan.find((b) => b.tipe === 'pintu'),
    [unit.bukaan],
  );
  const utamaTerbuka = pintuUtama ? pintuTerbuka(pintuUtama) : false;

  // Status anomali / keselamatan ruangan yang diawasi kamera ini
  const bahayaRuangan = kamera.ruangan === 'luar'
    ? t.statusRuangan.get('luar')
    : t.statusRuangan.get(kamera.ruangan);
  const adaPeringatan = Boolean(bahayaRuangan && bahayaRuangan !== 'normal');

  const namaRuangan = unit.ruangan.find((r) => r.id === kamera.ruangan)?.nama
    ?? (kamera.jenis === 'luar' ? 'Halaman & Teras Depan' : kamera.ruangan);

  return (
    <div className="feed-kamera" ref={wadahRef}>
      <div className="feed-kamera-kanvas">
        {isVisible ? (
          <Canvas
            shadows={false}
            frameloop="demand"
            dpr={[1, 1.25]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
              depth: true,
              stencil: false,
            }}
            camera={{ fov: kamera.fovDerajat, near: 0.05, far: 120 }}
          >
            <PencahayaanCctv jenis={kamera.jenis} />
            <PengaturFrameDemand pemicu={utamaTerbuka} />
            <Suspense fallback={null}>
              <Bangunan
                unit={unit}
                geo={geo}
                tampilkanPlafon={true}
                tembusPandang={false}
              />
              <OverlayBukaan
                unit={unit}
                geo={geo}
                pintuTerbuka={pintuTerbuka}
                togglePintu={(id) => {
                  const r = t.togglePintu(id);
                  if (r.alasan) ui.beriToast(r.alasan);
                }}
              />
              {/* Kamera dalam tidak memerlukan terrain luar (hemat puluhan draw calls) */}
              {kamera.jenis === 'luar' && (
                <Terrain
                  unit={unit}
                  geo={geo}
                  tataKawasan={t.tataKawasan}
                  tembusPandang={false}
                />
              )}
              <PerabotRumah daftarPerabot={t.perabotInstances} />
              <LayerKeselamatan ruangan={unit.ruangan} status={t.statusRuangan} />
            </Suspense>
            <SudutPandang k={kamera} />
          </Canvas>
        ) : (
          /* Placeholder hemat daya saat kamera di luar layar */
          <div className="feed-kamera-standby">
            <span>● SIAGA (STANDBY)</span>
          </div>
        )}

        {/* Viewfinder crosshair overlay */}
        <div className="feed-kamera-viewfinder" aria-hidden="true">
          <div className="feed-kamera-crosshair" />
          <div className="feed-kamera-corner feed-kamera-c-tl" />
          <div className="feed-kamera-corner feed-kamera-c-tr" />
          <div className="feed-kamera-corner feed-kamera-c-bl" />
          <div className="feed-kamera-corner feed-kamera-c-br" />
        </div>

        {/* HUD Atas CCTV */}
        <div className="feed-kamera-hud feed-kamera-hud-atas">
          <div className="feed-kamera-hud-kelompok">
            <span className="feed-kamera-rec">
              <span className="feed-kamera-dot" /> LIVE
            </span>
            <span className="feed-kamera-tag">
              {kamera.jenis === 'luar' ? 'CH-01 · OUTDOOR' : 'CH-02 · INDOOR'} · {kamera.id}
            </span>
          </div>
          <div className="feed-kamera-hud-kelompok">
            <JamCctv />
            <span className="feed-kamera-res">1080P HD · 1:1 TWIN</span>
          </div>
        </div>

        {/* Banner Peringatan Bahaya Ruangan */}
        {adaPeringatan && bahayaRuangan && (
          <div className="feed-kamera-banner-bahaya">
            ⚠️ PERINGATAN KESELAMATAN AKTIF: STATUS RUANGAN {bahayaRuangan.toUpperCase()}
          </div>
        )}

        {/* HUD Bawah CCTV dengan Kontrol Interaktif Bukaan Pintu */}
        <div className="feed-kamera-hud feed-kamera-hud-bawah">
          <span className="feed-kamera-lokasi">
            Lokasi: {namaRuangan}
          </span>
          {pintuUtama && (
            <button
              type="button"
              className="feed-kamera-btn-pintu"
              onClick={() => {
                const r = t.togglePintu(pintuUtama.id);
                if (r.alasan) ui.beriToast(r.alasan);
              }}
              title="Uji simulasi 1:1 buka/tutup pintu depan"
            >
              🚪 Pintu Depan: {utamaTerbuka ? 'Terbuka' : 'Tertutup'} (Klik untuk {utamaTerbuka ? 'Tutup' : 'Buka'})
            </button>
          )}
        </div>
      </div>
      <p className="catatan">
        Render 3D dari posisi kamera (sumber: simulasi) — belum ada kamera fisik terpasang.
        Ruangan: {namaRuangan}.
      </p>
    </div>
  );
}

export const FeedKamera = React.memo(FeedKameraKomponen);
