/**
 * Twin Teknis — ruang kerja teknisi dan admin.
 *
 * Di sinilah semua istilah teknis boleh muncul utuh: PUIL, SNI, KHA, rasio
 * MCB, rentang jarak segmen. Orang yang membuka halaman ini memang datang
 * untuk itu.
 *
 * Tab memecah 14 blok lama menjadi lima kelompok yang masing-masing muat di
 * satu layar tanpa digulir jauh.
 */
import { useState } from 'react';
import { Kanvas3D } from '../Kanvas3D.tsx';
import {
  PanelAir, PanelDiagnosa, PanelKelistrikan, PanelKepatuhan, PanelLapisan,
  PanelLegendaMep, PanelLinimasa, PanelPerangkatDaftar, PanelRetrofit, PanelTermal,
} from '../panel/PanelTeknis.tsx';
import { PanelTemuanAktif } from '../panel/PanelHuni.tsx';
import { Ikon } from '../ui/Ikon.tsx';
import { Modal, Pil } from '../ui/Primitif.tsx';
import { useTwin } from '../store.ts';

type Tab = 'tampilan' | 'listrik' | 'air' | 'perangkat' | 'riwayat';

const TAB: readonly { id: Tab; label: string }[] = [
  { id: 'tampilan', label: 'Tampilan' },
  { id: 'listrik', label: 'Listrik' },
  { id: 'air', label: 'Air' },
  { id: 'perangkat', label: 'Perangkat' },
  { id: 'riwayat', label: 'Riwayat' },
];

export function HalTwin() {
  const t = useTwin();
  const [tab, setTab] = useState<Tab>('tampilan');
  const [lembar, setLembar] = useState(false);

  const fisik = t.perangkat.filter((p) => p.sumber === 'fisik').length;
  const simulasi = t.perangkat.filter((p) => p.sumber === 'simulasi').length;
  const kosong = t.unit.slotPerangkat.length - t.perangkat.length;

  return (
    <div className="hal-kerja">
      <Kanvas3D hud="penuh" />

      <aside className="panel-sisi" aria-label="Panel twin teknis">
        <div className="panel-sisi-kepala">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Pil nada="aman" titik>{fisik} fisik</Pil>
            <Pil nada="info" titik>{simulasi} simulasi</Pil>
            {kosong > 0 && <Pil titik>{kosong} slot kosong</Pil>}
          </div>
          <p className="catatan" style={{ margin: 0 }}>
            Sumber tiap angka selalu ikut tertulis. Node simulasi tidak pernah
            disamarkan jadi perangkat fisik.
          </p>
        </div>

        <div className="tab-sisi" role="group" aria-label="Kelompok panel">
          {TAB.map((x) => (
            <button
              key={x.id}
              aria-pressed={tab === x.id}
              className={tab === x.id ? 'aktif' : ''}
              onClick={() => setTab(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div className="panel-sisi-isi gulir">
          <PanelTemuanAktif ringkas />

          {tab === 'tampilan' && (
            <>
              <PanelLapisan />
              <PanelLegendaMep />
            </>
          )}

          {tab === 'listrik' && (
            <>
              <PanelKelistrikan />
              <PanelDiagnosa />
              <PanelKepatuhan />
            </>
          )}

          {tab === 'air' && (
            <>
              <PanelAir />
              <PanelTermal />
              <PanelRetrofit />
            </>
          )}

          {tab === 'perangkat' && <PanelPerangkatDaftar />}

          {tab === 'riwayat' && <PanelLinimasa />}
        </div>

        <div className="panel-sisi-kaki">
          <button className="btn-penuh" onClick={() => setLembar(true)}>
            <Ikon nama="dokumen" ukuran={14} />
            Cetak lembar as-built untuk lapangan
          </button>
        </div>
      </aside>

      {lembar && (
        <Modal
          judul="Lembar as-built & panduan instalasi"
          ket="Dibawa ke lapangan dalam bentuk cetak — tidak semua tukang membawa tablet."
          kode="F081"
          ikon="dokumen"
          lebar
          tutup={() => setLembar(false)}
          kaki={
            <>
              <button className="btn-utama" onClick={() => window.print()}>
                <Ikon nama="dokumen" ukuran={14} /> Cetak
              </button>
              <button onClick={() => setLembar(false)}>Tutup</button>
            </>
          }
          anak={<pre className="lembar-tukang-pre">{t.ambilLembarTukang()}</pre>}
        />
      )}
    </div>
  );
}
