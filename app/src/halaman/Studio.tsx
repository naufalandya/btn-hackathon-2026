/**
 * Studio Rancang — ruang kerja pengembang.
 *
 * Inilah "mode Sims" yang diminta berdiri sendiri. Tata letaknya grid tiga
 * kolom, bukan tumpukan overlay:
 *
 *   [ pita alat                                               ]
 *   [ katalog ][          kanvas denah          ][ inspektor  ]
 *
 * Kanvas tidak pernah tertutup kartu. Katalog tidak pernah menutupi tombol.
 * Semua yang dulu melayang kini punya kolomnya sendiri.
 */
import { useEffect, useState } from 'react';
import { Kanvas3D } from '../Kanvas3D.tsx';
import {
  InspektorStudio, KatalogStudio, RingkasanStudio, useHotkeyStudio,
} from '../ModeBangun.tsx';
import { useTwin } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { Ikon } from '../ui/Ikon.tsx';
import { Modal } from '../ui/Primitif.tsx';

export function HalStudio() {
  const t = useTwin();
  const ui = useUi();
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);

  // Halaman ini IS mode bangun. Tidak ada lagi tombol "masuk mode bangun"
  // yang bisa membuat orang berada di mode yang tidak ia sadari.
  useEffect(() => {
    if (!t.modeBangunAktif) t.toggleModeBangun();
    t.setMode('dollhouse');
    return () => { if (useTwin.getState().modeBangunAktif) useTwin.getState().toggleModeBangun(); };
  }, []);

  useHotkeyStudio(ui.beriToast);

  return (
    <div className="hal-studio">
      <div className="studio-pita">
        <div className="studio-pita-kiri">
          <span className="pil navy"><Ikon nama="penggaris" ukuran={12} /> Mode rancang</span>
          <span className="studio-pita-info">
            {t.unit.templateId} · grid 10 cm · {t.perabotInstances.length} perabot · {t.unit.bukaan.length} bukaan · {t.unit.ruangan.length} ruangan
          </span>
        </div>

        <div className="studio-pita-hotkey">
          <span><kbd>Q</kbd><kbd>E</kbd> putar</span>
          <span><kbd>Del</kbd> hapus</span>
          <span><kbd>Ctrl</kbd>+<kbd>D</kbd> duplikat</span>
          <span><kbd>↑↓←→</kbd> geser 10 cm</span>
          <span><kbd>Esc</kbd> batal</span>
        </div>

        <div className="tombol-baris">
          <button
            className="btn-utama"
            onClick={() => { t.sinkronkanKeDb(); ui.beriToast('Denah tersimpan 1:1 ke basis data BIM'); }}
            title="Simpan denah, ruangan, bukaan, MEP, dan perabot apa adanya ke basis data"
          >
            <Ikon nama="simpan" ukuran={14} /> Simpan
          </button>
          <button onClick={() => { t.unduhDatabaseJson(); ui.beriToast('Berkas JSON diunduh'); }} title="Unduh seluruh data sebagai JSON">
            <Ikon nama="unduh" ukuran={14} /> JSON
          </button>
          <label
            className="btn-arsitektur"
            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title="Impor basis data BIM lengkap (JSON) 1:1"
          >
            <Ikon nama="panahAtas" ukuran={14} /> Impor
            <input
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const content = ev.target?.result as string;
                  if (content) {
                    const ok = t.imporDatabaseJson(content);
                    if (ok) {
                      ui.beriToast('Basis data BIM 1:1 berhasil dimuat');
                    } else {
                      ui.beriToast('Gagal memuat berkas JSON');
                    }
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </label>
          <button onClick={() => { t.unduhDatabaseSql(); ui.beriToast('Skrip SQL diunduh'); }} title="Unduh skema relasional SQL">
            <Ikon nama="dokumen" ukuran={14} /> SQL
          </button>
          <button
            className={t.tampilkanAtap ? 'aktif' : ''}
            onClick={t.toggleAtap}
            title="Tampilkan / sembunyikan atap pelana 3D"
          >
            <Ikon nama="rumah" ukuran={14} /> Atap
          </button>
          <button
            className={ui.layarPenuh ? 'aktif' : ''}
            onClick={ui.toggleLayarPenuh}
            title="Mode layar penuh 3D perumahan & rumah (F)"
          >
            <Ikon nama={ui.layarPenuh ? 'perkecil' : 'perbesar'} ukuran={14} /> Layar Penuh
          </button>
          <button onClick={() => setKonfirmasiReset(true)} title="Kembalikan ke susunan template FLPP">
            <Ikon nama="putar" ukuran={14} /> Reset
          </button>
        </div>
      </div>

      <KatalogStudio beriToast={ui.beriToast} />

      <Kanvas3D hud="ringkas" bangun mepInteraktif={false} />

      <aside className="panel-sisi" aria-label="Inspektor dan ringkasan biaya">
        <div className="panel-sisi-kepala">
          <span className="label-seksi">Objek terpilih</span>
        </div>
        <div className="panel-sisi-isi gulir">
          <InspektorStudio />
          <hr style={{ border: 0, borderTop: '1px solid var(--garis-tipis)', margin: 0 }} />
          <RingkasanStudio />
        </div>
      </aside>

      {konfirmasiReset && (
        <Modal
          judul="Kembalikan ke template FLPP?"
          ikon="putar"
          tutup={() => setKonfirmasiReset(false)}
          kaki={
            <>
              <button onClick={() => setKonfirmasiReset(false)}>Batal</button>
              <button
                className="btn-bahaya"
                onClick={() => {
                  t.resetKeTemplate();
                  setKonfirmasiReset(false);
                  ui.beriToast('Tata letak dikembalikan ke standar FLPP');
                }}
              >
                Ya, kembalikan
              </button>
            </>
          }
          anak={
            <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--tinta-2)' }}>
              Semua perabot yang Anda tambahkan dan geser akan dibuang, lalu denah
              dikembalikan ke susunan bawaan template FLPP. Tindakan ini tidak bisa
              dibatalkan — simpan dulu kalau rancangan ini masih dibutuhkan.
            </p>
          }
        />
      )}
    </div>
  );
}
