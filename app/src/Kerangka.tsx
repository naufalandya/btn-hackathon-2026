/**
 * Kerangka aplikasi: rel navigasi, bar konteks, dan pemilih halaman.
 *
 * Perubahan besar dari versi lama: TIDAK ADA lagi satu layar yang memuat
 * semua fitur. Satu halaman = satu tahap siklus hidup rumah, dan peran
 * menentukan halaman mana yang jadi rumah seseorang.
 *
 *   Rancang  -> Studio      (developer)
 *   Huni     -> Rumah Saya  (penghuni)
 *   Rawat    -> Twin        (tukang, admin)
 *   Kelola   -> Kompleks    (pengelola)
 *   Biayai   -> Agunan      (bank)
 */
import { useEffect } from 'react';
import { aksiUntukKode, type Peran } from '@sigap/shared';
import { PUSTAKA_SKENARIO } from '@sigap/fixtures';
import { useTwin } from './store.ts';
import { PenyediaUi, useUi } from './KonteksUi.tsx';
import { RUTE, RUTE_PERAN, defRute, keRute, useRute, type IdRute } from './rute.ts';
import { Ikon } from './ui/Ikon.tsx';
import { Modal, Toast } from './ui/Primitif.tsx';
import { PopupInspeksi } from './InspeksiMep.tsx';
import { BannerLatihanDarurat } from './ModulFase4.tsx';

import { HalBeranda } from './halaman/Beranda.tsx';
import { HalRumahSaya } from './halaman/RumahSaya.tsx';
import { HalStudio } from './halaman/Studio.tsx';
import { HalTwin } from './halaman/Twin.tsx';
import { HalKompleks } from './halaman/Kompleks.tsx';
import { HalBank } from './halaman/Bank.tsx';
import { HalPanggung } from './halaman/Panggung.tsx';

const PERAN_LABEL: Record<Peran, string> = {
  penghuni: 'Penghuni',
  tukang: 'Teknisi lapangan',
  pengelola: 'Pengelola kawasan',
  developer: 'Pengembang',
  bank: 'Bank / BTN',
  admin: 'Admin sistem',
};

export function Aplikasi() {
  return (
    <PenyediaUi>
      <Kerangka />
    </PenyediaUi>
  );
}

function Kerangka() {
  const t = useTwin();
  const ui = useUi();
  const { id, param } = useRute();
  const def = defRute(id);

  // Unit dari URL -> state. Membuat tautan "#/twin?unit=..." bisa dibagikan.
  const unitUrl = param.get('unit');
  useEffect(() => {
    if (unitUrl && unitUrl !== t.unit.unitId && t.daftarUnitId.includes(unitUrl)) {
      t.muatUnit(unitUrl);
    }
  }, [unitUrl]);

  // Hotkey global. Tetap ada supaya demo cepat, tapi sekarang hotkey
  // halaman (1..6) ikut memindahkan halaman, bukan menumpuk panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      switch (aksiUntukKode(e.code)) {
        case 'toggle_dollhouse': t.setMode(t.mode === 'dollhouse' ? 'first-person' : 'dollhouse'); return;
        case 'preset_keselamatan': t.pakaiPreset('keselamatan'); return;
        case 'preset_kelistrikan': t.pakaiPreset('kelistrikan'); return;
        case 'preset_kelayakhunian': t.pakaiPreset('kelayakhunian'); return;
        case 'skenario_korsleting': t.mulaiSkenario('korsleting-cabang-kamar'); return;
        case 'portofolio': keRute('kompleks'); return;
        case 'isi_riwayat': ui.beriToast(t.isiRiwayat()); return;
        case 'mode_pameran': t.toggleModePameran(); return;
        case 'reset_demo': t.resetDemo(); ui.beriToast('Demo direset ke keadaan awal'); return;
        case 'toggle_mode_jalur': t.toggleModeVisual(); return;
        default: break;
      }
      const s = PUSTAKA_SKENARIO.find((x) => x.hotkey === e.code);
      if (s) { t.mulaiSkenario(s.skenarioId); ui.beriToast(`Skenario: ${s.nama}`); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [t, ui]);

  const gantiPeran = (p: Peran) => {
    t.setPeran(p);
    keRute(RUTE_PERAN[p], { unit: t.unit.unitId });
  };

  return (
    <div className={`app${t.modePameran ? ' pameran' : ''}${ui.modeTeknis ? ' teknis' : ''}`}>
      <RelNavigasi aktif={id} />

      <div className="utama">
        <header className="bar">
          <div className="bar-judul">
            <h2>{def.judul}</h2>
            <span>{def.sub}</span>
          </div>

          <div className="bar-sela" />

          <div className="bar-alat">
            {id !== 'beranda' && id !== 'kompleks' && (
              <label className="pilih-unit">
                <span>Unit</span>
                <select
                  value={t.unit.unitId}
                  onChange={(e) => t.muatUnit(e.target.value)}
                  aria-label="Pilih unit rumah"
                >
                  {t.daftarUnitId.slice(0, 120).map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </label>
            )}

            <label className="pilih-unit">
              <span>Peran</span>
              <select
                value={t.peran}
                onChange={(e) => gantiPeran(e.target.value as Peran)}
                aria-label="Lihat sebagai peran"
                style={{ minWidth: 150 }}
              >
                {(Object.keys(PERAN_LABEL) as Peran[]).map((p) => (
                  <option key={p} value={p}>{PERAN_LABEL[p]}</option>
                ))}
              </select>
            </label>

            <button
              className={ui.modeTeknis ? 'aktif' : ''}
              onClick={() => ui.setModeTeknis(!ui.modeTeknis)}
              title="Tampilkan kode fitur, istilah PUIL/SNI, dan panel ahli"
            >
              <Ikon nama={ui.modeTeknis ? 'mata' : 'mataTutup'} ukuran={15} />
              Mode teknis
            </button>
          </div>
        </header>

        <main className="isi">
          {id === 'beranda' && <HalBeranda keHalaman={gantiPeran} />}
          {id === 'rumah' && <HalRumahSaya />}
          {id === 'studio' && <HalStudio />}
          {id === 'twin' && <HalTwin />}
          {id === 'kompleks' && <HalKompleks />}
          {id === 'bank' && <HalBank />}
          {id === 'panggung' && <HalPanggung />}
        </main>
      </div>

      {/* F038: pita latihan darurat hidup lintas halaman. */}
      {ui.sesiLatihan && (
        <BannerLatihanDarurat
          sesi={ui.sesiLatihan}
          onAksi={ui.aksiLatihan}
          onSelesai={ui.selesaiLatihan}
        />
      )}

      {ui.peringatanFatal && (
        <Modal
          judul="Kesalahan fatal dalam latihan"
          ikon="peringatan"
          kode="F038"
          tutup={ui.tutupPeringatanFatal}
          kaki={<button className="btn-bahaya" onClick={ui.tutupPeringatanFatal}>Saya mengerti</button>}
          anak={
            <>
              <div className="banner bahaya">
                <Ikon nama="peringatan" ukuran={16} />
                <div>{ui.peringatanFatal}</div>
              </div>
              <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--tinta-2)' }}>
                Saat terjadi kebocoran gas LPG, sakelar listrik apa pun dilarang
                dinyalakan maupun dimatikan. Percikan kontak relay di dalam sakelar
                cukup untuk menyulut uap gas.
              </p>
            </>
          }
        />
      )}

      {/* Satu lapis modal untuk seluruh aplikasi. */}
      <PopupInspeksi
        item={ui.itemInspeksi}
        onTutup={() => ui.setItemInspeksi(null)}
        onSorotSirkuit={(sid) => ui.setSirkuitTersorot(sid === ui.sirkuitTersorot ? null : sid)}
      />
      <Toast pesan={ui.toast} />
    </div>
  );
}

/* ------------------------------------------------------------------------ */

function RelNavigasi({ aktif }: { aktif: IdRute }) {
  const t = useTwin();
  const utama = RUTE.filter((r) => r.id !== 'panggung');
  const panggung = defRute('panggung');

  return (
    <nav className="rel" aria-label="Navigasi utama">
      <button className="rel-merek" onClick={() => keRute('beranda')} title="Beranda GRID36">
        <Ikon nama="rumah" ukuran={24} tebal={1.9} />
        <b>GRID36</b>
      </button>

      {utama.map((r) => (
        <button
          key={r.id}
          className={`rel-tautan${aktif === r.id ? ' aktif' : ''}`}
          onClick={() => keRute(r.id, r.id === 'beranda' || r.id === 'kompleks' ? undefined : { unit: t.unit.unitId })}
          aria-current={aktif === r.id ? 'page' : undefined}
          title={`${r.judul} — ${r.sub}`}
        >
          <Ikon nama={r.ikon} ukuran={19} />
          {r.label}
        </button>
      ))}

      <div className="rel-sela" />

      <div className="rel-bawah">
        <button
          className={`rel-tautan${aktif === 'panggung' ? ' aktif' : ''}`}
          onClick={() => keRute('panggung')}
          title="Panggung demo: skenario, percepatan waktu, mode pameran"
        >
          <Ikon nama={panggung.ikon} ukuran={19} />
          {panggung.label}
        </button>
      </div>
    </nav>
  );
}
