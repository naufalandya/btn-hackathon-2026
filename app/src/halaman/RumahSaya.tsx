/**
 * Rumah Saya — ruang kerja penghuni.
 *
 * Dua tampilan, satu halaman:
 *
 *   Dasbor     — apa yang terjadi di rumah saya. Dokumen lebar, dibaca dari
 *                atas ke bawah: status, angka, bahaya, pemakaian, alat,
 *                kamera. Ini tampilan default karena inilah yang dibuka orang
 *                setiap hari.
 *   Jelajah 3D — di mana letaknya. Kanvas + panel kontrol.
 *
 * Halaman ini sengaja miskin istilah teknis. Rasio MCB, KHA, dan rentang
 * segmen ada di halaman Twin, dan itu bukan halaman penghuni.
 */
import { useState } from 'react';
import { Kanvas3D } from '../Kanvas3D.tsx';
import { PanelChat } from '../Chat.tsx';
import { DasborRumah } from '../panel/DasborRumah.tsx';
import {
  PanelColokan, PanelKamera, PanelModeRumah, PanelPintu, PanelTemuanAktif,
} from '../panel/PanelHuni.tsx';
import { Ikon } from '../ui/Ikon.tsx';
import { Kartu, Segmen } from '../ui/Primitif.tsx';
import { useTwin } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';

type Tampilan = 'dasbor' | 'jelajah';
type Tab = 'tindakan' | 'kontrol' | 'tanya';

const TAB: readonly { id: Tab; label: string }[] = [
  { id: 'tindakan', label: 'Tindakan' },
  { id: 'kontrol', label: 'Kontrol' },
  { id: 'tanya', label: 'Tanya' },
];

export function HalRumahSaya() {
  const t = useTwin();
  const ui = useUi();
  const [tampilan, setTampilan] = useState<Tampilan>('dasbor');
  const [tab, setTab] = useState<Tab>('tindakan');

  const pemilih = (
    <Segmen<Tampilan>
      nilai={tampilan}
      ubah={setTampilan}
      opsi={[
        { nilai: 'dasbor', label: 'Dasbor', ikon: 'grafik', judul: 'Kondisi rumah hari ini' },
        { nilai: 'jelajah', label: 'Jelajah 3D', ikon: 'kubus', judul: 'Lihat dan kendalikan di denah' },
      ]}
    />
  );

  if (tampilan === 'dasbor') {
    return (
      <div className="hal-dok gulir">
        <div className="dok-isi lebar">
          <header className="dok-kepala">
            <div>
              <h1>Kondisi rumah</h1>
              <p>
                Apa yang sedang menyala, berapa yang terpakai, dan apakah ada yang
                perlu ditangani — dalam bahasa sehari-hari.
              </p>
            </div>
            {pemilih}
          </header>

          <DasborRumah />
        </div>
      </div>
    );
  }

  return (
    <div className="hal-kerja">
      <Kanvas3D hud="penuh" tambahan={<div className="kanvas-pemilih">{pemilih}</div>} />

      <aside className="panel-sisi" aria-label="Panel rumah saya">
        <div className="tab-sisi" role="group" aria-label="Kelompok panel">
          {TAB.map((x) => (
            <button
              key={x.id}
              aria-pressed={tab === x.id}
              className={tab === x.id ? 'aktif' : ''}
              onClick={() => setTab(x.id)}
            >
              {x.label}
              {x.id === 'tindakan' && t.temuan.length > 0 && (
                <span className="pil bahaya" style={{ padding: '0 6px', marginLeft: 4 }}>{t.temuan.length}</span>
              )}
            </button>
          ))}
        </div>

        <div className="panel-sisi-isi gulir">
          {tab === 'tindakan' && (
            <>
              <PanelTemuanAktif />
              <Kartu
                judul="Latihan darurat kebocoran gas"
                ikon="api"
                kode="F038"
                ket="Lima menit, tanpa alarm sungguhan dikirim ke luar."
                anak={
                  <>
                    <p style={{ fontSize: 12.5, color: 'var(--tinta-2)', lineHeight: 1.6 }}>
                      Latihan mengukur berapa detik penghuni butuh untuk keluar, dan
                      mencatat satu kesalahan yang paling sering terjadi: menyalakan
                      sakelar saat ruangan sudah penuh gas.
                    </p>
                    <button
                      className="btn-penuh"
                      style={{ marginTop: 'var(--s3)' }}
                      onClick={() => ui.mulaiLatihan(t.unit.unitId)}
                      disabled={ui.sesiLatihan !== null}
                    >
                      {ui.sesiLatihan ? 'Latihan sedang berjalan' : 'Mulai latihan'}
                    </button>
                  </>
                }
              />
            </>
          )}

          {tab === 'kontrol' && (
            <>
              <PanelModeRumah />
              <PanelPintu />
              <PanelColokan />
              <PanelKamera />
            </>
          )}

          {tab === 'tanya' && (
            <>
              <PanelChat />
              <Kartu
                judul="Kenapa asisten ini jalan tanpa internet"
                ikon="info"
                kode="F101"
                anak={
                  <p style={{ fontSize: 12.5, color: 'var(--tinta-2)', lineHeight: 1.6 }}>
                    Delapan perintah terpenting dicocokkan langsung di perangkat, bukan
                    dikirim ke server. Di perumahan subsidi yang sinyalnya tipis, perintah
                    “matikan listrik dapur” tidak boleh menunggu koneksi.
                  </p>
                }
              />
            </>
          )}
        </div>

        <div className="panel-sisi-kaki">
          <p className="catatan" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Ikon nama="info" ukuran={13} />
            Butuh detail jalur kabel dan pipa? Buka halaman <b>Twin</b>.
          </p>
        </div>
      </aside>
    </div>
  );
}
