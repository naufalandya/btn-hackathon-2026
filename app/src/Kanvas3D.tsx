/**
 * Kanvas 3D bersama.
 *
 * Satu komponen dipakai tiga halaman (Rumah Saya, Twin, Studio) supaya tidak
 * ada dua versi twin yang bisa berbeda jawaban. Yang berbeda antar-halaman
 * hanyalah HUD-nya, dan itu dikontrol lewat prop `hud`.
 *
 * Aturan HUD (pelajaran dari layar lama yang penuh kartu bertumpuk):
 *   - Hanya TIGA zona: kiri-atas, kanan-atas, dan pita bawah.
 *   - Zona tidak pernah saling menimpa; `grid-template-rows: auto 1fr auto`
 *     yang menjaminnya, bukan tebak-tebakan `top: 120px`.
 *   - Apa pun yang butuh dibaca lama (legenda, tabel, rekomendasi) TIDAK
 *     diletakkan di atas kanvas — tempatnya di panel samping.
 */
import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Ambience } from './Ambience.tsx';
import { Bangunan } from './Bangunan.tsx';
import { AtapRumah } from './Atap.tsx';
import { OverlayBukaan } from './Bukaan.tsx';
import { Terrain } from './Terrain.tsx';
import { PerabotRumah } from './Perabot.tsx';
import { OverlayKabel } from './Kabel.tsx';
import { LayerKeselamatan } from './Keselamatan.tsx';
import { LayerTermal } from './Termal.tsx';
import { OverlayPipa } from './Pipa.tsx';
import { LapisanPerangkat } from './Perangkat.tsx';
import { LapisanKamera } from './KameraCctv.tsx';
import { KontrolKamera } from './Kamera.tsx';
import { LayerModeBangun3D } from './ModeBangun.tsx';
import { TooltipInspeksiHover } from './InspeksiMep.tsx';
import { pramuatSemuaModel } from './ModelAsset.tsx';
import { Ikon } from './ui/Ikon.tsx';
import { useTwin } from './store.ts';
import { useUi } from './KonteksUi.tsx';
import { periksaPagar } from '@sigap/shared';

export type ModeHud = 'penuh' | 'ringkas' | 'sunyi';

export function Kanvas3D({
  hud = 'penuh',
  bangun = false,
  mepInteraktif = true,
  tambahan,
}: {
  hud?: ModeHud;
  bangun?: boolean;
  mepInteraktif?: boolean;
  /** Elemen tambahan di dalam area kanvas (mis. pita alat Studio). */
  tambahan?: React.ReactNode;
}) {
  const t = useTwin();
  const ui = useUi();
  const bolehLihatKamera = periksaPagar(t.peran, 'lihat_feed_kamera').diizinkan;

  // Pramuat aset 3D katalog ke memori peramban secara latar belakang
  useEffect(() => {
    pramuatSemuaModel();
  }, []);

  // Satu putaran telemetri tiap 2 detik, hidup selama kanvas terpasang.
  useEffect(() => {
    t.segarkanPerangkat();
    const id = window.setInterval(() => t.segarkanPerangkat(), 2000);
    return () => window.clearInterval(id);
  }, [t.unit.unitId]);

  const pintuTerbuka = (b: (typeof t.unit.bukaan)[number]): boolean => {
    if (!b.kontrolSlotId) return t.pintuSimulasi[b.id] ?? false;
    const r = t.perangkat.find((p) => p.slotId === b.kontrolSlotId);
    return typeof r?.reported.set_servo === 'number' && r.reported.set_servo >= 45;
  };

  const onHover = mepInteraktif ? ui.setItemHover : () => {};
  const onPilih = mepInteraktif ? ui.setItemInspeksi : () => {};

  return (
    <div className={`kanvas${ui.layarPenuh ? ' layar-penuh' : ''}`}>
      <Canvas
        shadows
        gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
        dpr={[1, 1.75]}
        camera={{ fov: 60, near: 0.1, far: 600 }}
      >
        <Ambience />
        <Suspense fallback={null}>
          <Bangunan
            unit={t.unit}
            geo={t.geometri}
            tampilkanPlafon={t.mode === 'first-person'}
            tembusPandang={t.modeVisual === 'jalur'}
            onKlikRuangan={(ruanganId) => {
              if (bangun) {
                t.pilihItem(ruanganId, 'ruangan');
              } else if (t.mode === 'dollhouse') {
                t.teleport(ruanganId);
              }
            }}
          />
          <OverlayBukaan
            unit={t.unit}
            geo={t.geometri}
            pintuTerbuka={pintuTerbuka}
            togglePintu={(id) => { const r = t.togglePintu(id); if (r.alasan) ui.beriToast(r.alasan); }}
          />
          <Terrain
            unit={t.unit}
            geo={t.geometri}
            tataKawasan={t.tataKawasan}
            tembusPandang={t.modeVisual === 'jalur' || t.layerAktif.has('air')}
          />

          {t.tampilkanAtap && <AtapRumah tembusPandang={t.modeVisual === 'jalur'} />}
          {bangun ? <LayerModeBangun3D /> : <PerabotRumah daftarPerabot={t.perabotInstances} />}

          {(t.layerAktif.has('kelistrikan') || t.layerAktif.has('beban')) && (
            <OverlayKabel
              sirkuit={t.unit.sirkuitListrik}
              posisiPanel={t.unit.panel?.posisi}
              sirkuitTersorot={ui.sirkuitTersorot}
              segmenTersangka={t.diagnosa?.segmenTersorot ?? []}
              modeHeatmap={t.layerAktif.has('beban')}
              onHoverItem={onHover}
              onPilihItem={onPilih}
            />
          )}
          {t.layerAktif.has('keselamatan') && (
            <LayerKeselamatan ruangan={t.unit.ruangan} status={t.statusRuangan} />
          )}
          {t.layerAktif.has('termal') && t.termal && (
            <LayerTermal ruangan={t.unit.ruangan} status={t.termal.ruangan} />
          )}
          <OverlayPipa
            pipa={t.layerAktif.has('air') || t.modeVisual === 'jalur' ? t.unit.jalurPipa : []}
            septicTank={t.unit.septicTank}
            sumberAir={t.unit.sumberAir}
            tandonAir={t.unit.tandonAir ?? null}
            onHoverItem={onHover}
            onPilihItem={onPilih}
          />
          {t.layerAktif.has('perangkat') && (
            <LapisanPerangkat
              slot={t.unit.slotPerangkat}
              perangkat={t.perangkat}
              slotDipilih={t.slotDipilih}
              pilihSlot={t.pilihSlot}
            />
          )}
          {t.layerAktif.has('keamanan') && t.unit.kamera.length > 0 && (
            <LapisanKamera
              kamera={t.unit.kamera}
              kameraDipilih={t.kameraDipilih}
              pilihKamera={t.pilihKamera}
              bolehLihat={bolehLihatKamera}
            />
          )}

          <KontrolKamera
            unit={t.unit}
            geo={t.geometri}
            mode={t.mode}
            tujuanRuangan={t.tujuanRuangan}
            selesaiTeleport={() => t.teleport(null)}
            kontrolVirtual={ui.kontrolVirtual}
            sudutDollhouse={ui.sudutDollhouse}
            onRuanganGanti={ui.setRuanganTerdeteksi}
          />
        </Suspense>
      </Canvas>

      {mepInteraktif && <TooltipInspeksiHover item={ui.itemHover} />}
      {tambahan}
      {hud !== 'sunyi' && <HudKanvas ringkas={hud === 'ringkas'} />}
    </div>
  );
}

/* ------------------------------------------------------------------------ */

function HudKanvas({ ringkas }: { ringkas: boolean }) {
  const t = useTwin();
  const ui = useUi();
  const jalanKaki = t.mode === 'first-person';

  return (
    <div className="kanvas-hud">
      {/* --- baris atas: lokasi (kiri) + sudut pandang (kanan) ------------ */}
      <div className="hud-baris">
        <div className="kartu-hud pad">
          <span className="titik-lokasi"><Ikon nama={jalanKaki ? 'orang' : 'kubus'} ukuran={14} /></span>
          <b>{jalanKaki ? (ui.ruanganTerdeteksi?.nama ?? 'Di dalam rumah') : 'Denah isometrik'}</b>
        </div>

        <div className="kartu-hud">
          <div className="hud-segmen" role="group" aria-label="Cara melihat rumah">
            <button
              className={!jalanKaki ? 'aktif' : ''}
              onClick={() => t.setMode('dollhouse')}
              title="Lihat seluruh denah dari atas (H)"
            >
              <Ikon nama="kubus" ukuran={14} /> Denah
            </button>
            <button
              className={jalanKaki ? 'aktif' : ''}
              onClick={() => t.setMode('first-person')}
              title="Masuk dan berjalan di dalam rumah (H)"
            >
              <Ikon nama="orang" ukuran={14} /> Masuk
            </button>
            <button
              className={t.tampilkanAtap ? 'aktif' : ''}
              onClick={t.toggleAtap}
              title="Tampilkan / sembunyikan atap pelana 3D rumah"
            >
              <Ikon nama="rumah" ukuran={14} /> Atap
            </button>
            <button
              className={ui.layarPenuh ? 'aktif' : ''}
              onClick={ui.toggleLayarPenuh}
              title={ui.layarPenuh ? 'Keluar mode layar penuh (Esc / F)' : 'Mode layar penuh 3D perumahan (F)'}
            >
              <Ikon nama={ui.layarPenuh ? 'perkecil' : 'perbesar'} ukuran={14} />
              {ui.layarPenuh ? 'Keluar' : 'Layar Penuh'}
            </button>
          </div>
          {!jalanKaki && (!ringkas || ui.layarPenuh) && (
            <>
              <span style={{ width: 1, height: 20, flex: '0 0 auto', background: 'var(--garis)' }} />
              <div className="hud-segmen" role="group" aria-label="Sudut pandang">
                <button onClick={() => ui.pakaiSudut('isometrik')} title="Sudut isometrik">Iso</button>
                <button onClick={() => ui.pakaiSudut('atas')} title="Tampak atas">Atas</button>
                <button onClick={() => ui.pakaiSudut('depan')} title="Tampak depan">Depan</button>
                <button onClick={() => ui.pakaiSudut('putar_kiri')} title="Putar sudut pandang ke kiri 45°">⟲</button>
                <button onClick={() => ui.pakaiSudut('putar_kanan')} title="Putar sudut pandang ke kanan 45°">⟳</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="hud-tengah" />

      {/* --- baris bawah: navigasi (kiri) + hint kontrol (kanan) ---------- */}
      <div className="hud-baris bawah">
        {jalanKaki ? <DpadJalan /> : <div />}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)', alignItems: 'flex-end' }}>
          {!ringkas && (
            <div className="kartu-hud pad strip-ruangan">
              <span>Pindah</span>
              {t.unit.ruangan.map((r) => (
                <button
                  key={r.id}
                  className={ui.ruanganTerdeteksi?.id === r.id ? 'aktif' : ''}
                  onClick={() => t.teleport(r.id)}
                >
                  {r.nama}
                </button>
              ))}
            </div>
          )}
          <div className="kartu-hud pad hud-hint">
            {ui.layarPenuh && <span><b>Esc / F</b> Keluar Layar Penuh</span>}
            {jalanKaki ? (
              <>
                <span><b>WASD</b> jalan</span><span><b>Q/E</b> putar</span><span><b>Shift</b> lari</span>
              </>
            ) : (
              <>
                {t.modeBangunAktif ? (
                  <>
                    <span><b>Klik & Geser</b> Pindah perabot</span>
                    <span><b>Klik Kanan</b> Putar kamera</span>
                    <span><b>Scroll / 2-Jari</b> Zoom</span>
                    <span><b>Q / E</b> Putar 45°</span>
                  </>
                ) : (
                  <>
                    <span><b>Seret</b> putar</span><span><b>Scroll</b> zoom</span><span><b>Seret kanan</b> geser</span>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DpadJalan() {
  const ui = useUi();
  const tekan = (k: Parameters<typeof ui.setKontrol>[0]) => ({
    onPointerDown: () => ui.setKontrol(k, true),
    onPointerUp: () => ui.setKontrol(k, false),
    onPointerLeave: () => ui.setKontrol(k, false),
  });
  return (
    <div className="kartu-hud">
      <div className="dpad">
        <button {...tekan('putarKiri')} title="Putar kiri (Q)" aria-label="Putar kiri">Q</button>
        <button {...tekan('maju')} title="Maju (W)" aria-label="Maju"><Ikon nama="panahAtas" ukuran={15} /></button>
        <button {...tekan('putarKanan')} title="Putar kanan (E)" aria-label="Putar kanan">E</button>
        <button {...tekan('kiri')} title="Geser kiri (A)" aria-label="Geser kiri"><Ikon nama="panahKiri" ukuran={15} /></button>
        <button {...tekan('mundur')} title="Mundur (S)" aria-label="Mundur"><Ikon nama="panahBawah" ukuran={15} /></button>
        <button {...tekan('kanan')} title="Geser kanan (D)" aria-label="Geser kanan"><Ikon nama="panahKanan" ukuran={15} /></button>
        <button
          className={`dpad-lari${ui.kontrolVirtual.lari ? ' aktif' : ''}`}
          onClick={() => ui.setKontrol('lari', !ui.kontrolVirtual.lari)}
          title="Lari (Shift)"
        >
          Lari {ui.kontrolVirtual.lari ? 'nyala' : 'mati'}
        </button>
      </div>
    </div>
  );
}
