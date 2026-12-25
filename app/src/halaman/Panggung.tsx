/**
 * Panggung Demo — halaman khusus presentasi.
 *
 * Alasan halaman ini ada: kontrol demo (skenario, percepatan waktu, mode
 * pameran, reset) dulu berbaur dengan kontrol produk di panel yang sama.
 * Penghuni tidak pernah butuh tombol "percepat waktu 60x", dan juri tidak
 * ingin mencarinya di antara 28 panel.
 *
 * Di sini semuanya terkumpul, berukuran besar, dan bisa ditekan tanpa
 * menunduk ke layar.
 */
import { HOTKEY_DEMO } from '@sigap/shared';
import { PUSTAKA_SKENARIO } from '@sigap/fixtures';
import { useTwin } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { PresenterPip } from '../PresenterPip.tsx';
import { Ikon } from '../ui/Ikon.tsx';
import { Banner, Kartu, Pil, Stat } from '../ui/Primitif.tsx';
import { useState } from 'react';

const FAKTOR = [1, 10, 60, 300];

export function HalPanggung() {
  const t = useTwin();
  const ui = useUi();
  const [pip, setPip] = useState(false);

  return (
    <div className="hal-dok gulir">
      <div className="dok-isi">
        <header className="dok-kepala">
          <div>
            <h1>Panggung demo</h1>
            <p>
              Semua yang dibutuhkan untuk 90 detik di depan juri, dalam satu halaman.
              Hotkey tetap berlaku di seluruh aplikasi — daftarnya ada di bawah supaya
              tidak perlu dihafal.
            </p>
          </div>
          <div className="tombol-baris bungkus">
            <button
              className={t.modePameran ? 'aktif btn-besar' : 'btn-besar'}
              onClick={t.toggleModePameran}
              title="Perbesar seluruh antarmuka untuk layar booth"
            >
              <Ikon nama="mata" ukuran={15} /> Mode pameran
            </button>
            <button
              className={pip ? 'aktif btn-besar' : 'btn-besar'}
              onClick={() => setPip(!pip)}
              title="Tampilkan kamera presenter di sudut layar"
            >
              <Ikon nama="kamera" ukuran={15} /> Kamera presenter
            </button>
            <button className="btn-besar" onClick={() => { t.resetDemo(); ui.beriToast('Demo direset'); }}>
              <Ikon nama="putar" ukuran={15} /> Reset <kbd>R</kbd>
            </button>
          </div>
        </header>

        {(t.modePameran || t.faktorWaktu > 1) && (
          <Banner
            nada="waspada"
            judul="Mode presentasi sedang menyala"
            anak={[
              t.modePameran && 'Antarmuka diperbesar untuk layar booth.',
              t.faktorWaktu > 1 && `Waktu dipercepat ${t.faktorWaktu}×.`,
            ].filter(Boolean).join(' ')}
          />
        )}

        <section className="grid-sisi">
          <Kartu
            judul="Skenario"
            ikon="main"
            kode="F111/F112"
            ket={t.skenarioAktif ? `Berjalan: ${t.skenarioAktif.skenarioId}` : 'Tidak ada yang berjalan'}
            anak={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)' }}>
                {PUSTAKA_SKENARIO.filter((x) => x.utama).map((x) => {
                  const aktif = t.skenarioAktif?.skenarioId === x.skenarioId;
                  return (
                    <button
                      key={x.skenarioId}
                      className={aktif ? 'aktif' : ''}
                      onClick={() => { t.mulaiSkenario(x.skenarioId); ui.beriToast(`Skenario: ${x.nama}`); }}
                      title={x.dasarNyata}
                      style={{ justifyContent: 'space-between', minHeight: 40, textAlign: 'left' }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Ikon nama={aktif ? 'jeda' : 'main'} ukuran={14} />
                        {x.nama}
                      </span>
                      {x.hotkey && <kbd>{x.hotkey.replace('Key', '')}</kbd>}
                    </button>
                  );
                })}
                {t.skenarioAktif && (
                  <p className="catatan">
                    Data skenario bertanda <b>simulasi</b> dan masuk lewat jalur telemetri
                    yang sama dengan perangkat fisik — bukan lewat pintu belakang.
                  </p>
                )}
              </div>
            }
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s4)' }}>
            <Kartu
              judul="Percepatan waktu"
              ikon="jam"
              kode="F113"
              anak={
                <>
                  <div className="segmen penuh">
                    {FAKTOR.map((f) => (
                      <button key={f} className={t.faktorWaktu === f ? 'aktif' : ''} onClick={() => t.setFaktorWaktu(f)}>
                        {f}×
                      </button>
                    ))}
                  </div>
                  <button
                    className="btn-penuh"
                    style={{ marginTop: 'var(--s3)' }}
                    onClick={() => ui.beriToast(t.isiRiwayat())}
                  >
                    <Ikon nama="sinyal" ukuran={14} /> Bangkitkan riwayat 72 jam <kbd>H</kbd>
                  </button>
                  <p className="catatan">
                    Baseline kebiasaan rumah butuh 72 jam data. Tombol ini memampatkannya
                    jadi seketika supaya demo tidak perlu menunggu tiga hari.
                  </p>
                </>
              }
            />

            <Kartu
              judul="Keadaan sekarang"
              ikon="info"
              anak={
                <div className="stat-grid">
                  <Stat label="Temuan aktif" nilai={t.temuan.length} nada={t.temuan.length ? 'bahaya' : 'aman'} />
                  <Stat label="Perangkat" nilai={t.perangkat.length} />
                  <Stat label="Insiden tercatat" nilai={t.daftarLinimasa.length} />
                </div>
              }
            />
          </div>
        </section>

        <Kartu
          judul="Hotkey"
          ikon="roda"
          kode="F122"
          ket="Satu tabel yang sama dipakai aplikasi dan skrip demo tercetak."
          anak={
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--s2)' }}>
              {HOTKEY_DEMO.map((h) => (
                <div key={h.code} style={{ display: 'flex', gap: 10, alignItems: 'baseline', fontSize: 12.5 }}>
                  <kbd style={{ flex: '0 0 auto', minWidth: 28, textAlign: 'center' }}>{h.label}</kbd>
                  <span style={{ color: 'var(--tinta-2)' }}>{h.keterangan}</span>
                </div>
              ))}
            </div>
          }
        />

        <Kartu
          judul="Urutan yang disarankan"
          ikon="dokumen"
          anak={
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--tinta-2)', lineHeight: 1.6 }}>
              <li><b>Beranda</b> — tunjukkan bahwa satu model melayani enam peran.</li>
              <li><b>Studio</b> — geser satu perabot, biaya dan daya berubah seketika.</li>
              <li><b>Rumah Saya</b> — jalankan skenario gas, perhatikan bahasa peringatannya.</li>
              <li><b>Twin</b> — buka jalur kabel, tunjukkan rentang segmen korsleting.</li>
              <li><b>Kompleks</b> — zoom keluar ke 500 unit, klik unit paling merah.</li>
              <li><b>Agunan</b> — tutup dengan apa yang sebenarnya dibeli bank.</li>
            </ol>
          }
        />

        <p className="catatan" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Ikon nama="info" ukuran={13} />
          Semua angka pada demo ini berasal dari node simulasi kecuali yang bertanda
          <Pil nada="aman" titik>fisik</Pil>.
        </p>
      </div>

      <PresenterPip aktif={pip} onTutup={() => setPip(false)} />
    </div>
  );
}
