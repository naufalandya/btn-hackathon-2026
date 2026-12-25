/**
 * Agunan & Pembiayaan — ruang kerja BTN.
 *
 * Tiga lapis, dari yang paling jauh ke yang paling dekat:
 *   1. Portofolio  — seluruh cluster, eksposur KPR, proporsi agunan bermasalah
 *   2. Unit ini    — paspor rumah, skor agunan, kepatuhan FLPP
 *   3. Tindakan    — pembiayaan retrofit, provisioning massal
 *
 * Yang dulu jadi empat tombol kecil di tengah panel teknis, di sini jadi
 * pekerjaan utama halaman.
 */
import { useState } from 'react';
import { DashboardKlaster } from '../Klaster.tsx';
import {
  ModalPasporRumah, ModalProteksiAgunan, ModalProvisioning, PanelFiturFase4,
} from '../ModulFase4.tsx';
import { PanelRetrofit } from '../panel/PanelTeknis.tsx';
import { useTwin } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { Ikon } from '../ui/Ikon.tsx';
import { Kartu, Pil, Segmen } from '../ui/Primitif.tsx';

type Tampilan = 'portofolio' | 'unit';

export function HalBank() {
  const t = useTwin();
  const ui = useUi();
  const [tampilan, setTampilan] = useState<Tampilan>('portofolio');
  const [paspor, setPaspor] = useState(false);
  const [agunan, setAgunan] = useState(false);
  const [provisioning, setProvisioning] = useState(false);

  return (
    <div className="hal-dok gulir">
      <div className="dok-isi lebar">
        <header className="dok-kepala">
          <div>
            <Pil nada="navy" ikon="bank">Bank Tabungan Negara</Pil>
            <h1 style={{ marginTop: 10 }}>Kondisi agunan, bukan foto saat akad</h1>
            <p>
              KPR subsidi berjalan 15–20 tahun. Halaman ini menjawab satu pertanyaan
              yang biasanya tidak terjawab setelah akad: rumah yang dibiayai itu
              sekarang dalam kondisi seperti apa.
            </p>
          </div>
          <Segmen<Tampilan>
            nilai={tampilan}
            ubah={setTampilan}
            opsi={[
              { nilai: 'portofolio', label: 'Seluruh portofolio', ikon: 'grafik' },
              { nilai: 'unit', label: `Unit ${t.unit.unitId}`, ikon: 'rumah' },
            ]}
          />
        </header>

        {tampilan === 'portofolio' && <DashboardKlaster mode="bank" />}

        {tampilan === 'unit' && (
          <>
            <section className="grid-3">
              <TombolDokumen
                ikon="dokumen"
                judul="Paspor rumah"
                ket="Rekam as-built lengkap untuk lampiran akad dan serah terima."
                kode="F087"
                onKlik={() => setPaspor(true)}
              />
              <TombolDokumen
                ikon="perisai"
                judul="Skor agunan & proteksi"
                ket="Indeks kondisi agunan beserta riwayat insiden yang memengaruhinya."
                kode="F096"
                onKlik={() => setAgunan(true)}
              />
              <TombolDokumen
                ikon="kubus"
                judul="QR pemasangan massal"
                ket="Provisioning perangkat untuk ratusan unit tanpa konfigurasi manual."
                kode="F097"
                onKlik={() => setProvisioning(true)}
              />
            </section>

            <section className="grid-sisi">
              <PanelRetrofit />
              <Kartu
                judul="Kenapa ini layak dibiayai"
                ikon="bank"
                anak={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5, lineHeight: 1.6, color: 'var(--tinta-2)' }}>
                    <p>
                      Retrofit termal menurunkan jam panas, dan jam panas adalah angka yang
                      bisa diukur sebelum dan sesudah. Artinya pembiayaan renovasi punya
                      bukti hasil, bukan sekadar janji.
                    </p>
                    <p>
                      Unit yang jam panasnya turun cenderung lebih lama dihuni, dan unit yang
                      dihuni lebih jarang menunggak — itu hubungan yang bisa diuji di
                      portofolio, bukan asumsi.
                    </p>
                    <div className="banner waspada">
                      <Ikon nama="peringatan" ukuran={15} />
                      <div>
                        Angka penurunan suhu adalah estimasi simulasi iklim tropis.
                        Belum ada klaim hasil terukur dari unit terbangun.
                      </div>
                    </div>
                  </div>
                }
              />
            </section>

            <PanelFiturFase4
              unit={t.unit}
              onBukaPaspor={() => setPaspor(true)}
              onBukaAgunan={() => setAgunan(true)}
              onBukaProvisioning={() => setProvisioning(true)}
              onMulaiLatihan={() => ui.mulaiLatihan(t.unit.unitId)}
            />
          </>
        )}
      </div>

      {paspor && <ModalPasporRumah unit={t.unit} onTutup={() => setPaspor(false)} />}
      {agunan && (
        <ModalProteksiAgunan
          unit={t.unit}
          linimasa={t.daftarLinimasa}
          onTutup={() => setAgunan(false)}
        />
      )}
      {provisioning && <ModalProvisioning unit={t.unit} onTutup={() => setProvisioning(false)} />}
    </div>
  );
}

function TombolDokumen({
  ikon, judul, ket, kode, onKlik,
}: { ikon: 'dokumen' | 'perisai' | 'kubus'; judul: string; ket: string; kode: string; onKlik: () => void }) {
  return (
    <button className="kartu-peran" onClick={onKlik} style={{ padding: 'var(--s4)' }}>
      <span className="ikon-peran"><Ikon nama={ikon} ukuran={19} /></span>
      <span className="judul-peran" style={{ fontSize: 14 }}>
        {judul}<span className="kode-fitur" style={{ marginLeft: 6 }}>{kode}</span>
      </span>
      <span className="teks-peran">{ket}</span>
      <span className="jalan">Buka <Ikon nama="panahKanan" ukuran={13} /></span>
    </button>
  );
}
