/**
 * Beranda — gerbang peran.
 *
 * Masalah lama: aplikasi membuka langsung ke konsol teknis berisi 28 panel.
 * Seorang penghuni (atau juri non-teknis) tidak punya titik masuk.
 *
 * Halaman ini menjawab satu pertanyaan sebelum apa pun ditampilkan:
 * "Anda siapa, dan rumah ini sedang di tahap mana?" — lalu mengantar ke
 * ruang kerja yang memang berisi pekerjaan orang itu.
 */
import type { Peran } from '@sigap/shared';
import { useTwin } from '../store.ts';
import { Ikon, type NamaIkon } from '../ui/Ikon.tsx';
import { Kartu, Pil, Stat } from '../ui/Primitif.tsx';

interface KartuPeran {
  peran: Peran;
  judul: string;
  tahap: string;
  aksen: string;
  ikon: NamaIkon;
  kalimat: string;
  pekerjaan: string[];
}

const PERAN: readonly KartuPeran[] = [
  {
    peran: 'penghuni', judul: 'Saya penghuni', tahap: 'Huni', aksen: 'var(--aman)', ikon: 'rumah',
    kalimat: 'Lihat kondisi rumah hari ini tanpa satu pun istilah teknis — aman atau tidak, boros atau wajar, apa yang harus dilakukan.',
    pekerjaan: ['Status keselamatan', 'Tagihan listrik', 'Mode rumah', 'Tanya asisten'],
  },
  {
    peran: 'tukang', judul: 'Saya teknisi', tahap: 'Rawat', aksen: 'var(--info)', ikon: 'palu',
    kalimat: 'Buka jalur listrik dan air yang sebenarnya tertanam di dinding, sebelum membobok apa pun.',
    pekerjaan: ['Jalur kabel & pipa', 'Temuan PUIL/SNI', 'Lembar kerja cetak', 'Uji sensor'],
  },
  {
    peran: 'pengelola', judul: 'Saya pengelola kawasan', tahap: 'Kelola', aksen: 'var(--emas)', ikon: 'peta',
    kalimat: 'Urutkan 500 unit berdasarkan risiko, bukan berdasarkan siapa yang paling keras mengeluh.',
    pekerjaan: ['Peta kluster', 'Prioritas kunjungan', 'Temuan berulang', 'Provisioning massal'],
  },
  {
    peran: 'developer', judul: 'Saya pengembang', tahap: 'Rancang', aksen: 'var(--ungu)', ikon: 'penggaris',
    kalimat: 'Tata denah dan perabot seperti main Sims, lalu lihat seketika biayanya dan daya listrik yang dibutuhkan.',
    pekerjaan: ['Studio denah', 'RAB & katalog', 'Beban PUIL 2011', 'Ekspor as-built'],
  },
  {
    peran: 'bank', judul: 'Saya dari bank', tahap: 'Biayai', aksen: 'var(--navy)', ikon: 'bank',
    kalimat: 'Agunan yang dibiayai 20 tahun akhirnya punya rekam kondisi — bukan sekadar foto saat akad.',
    pekerjaan: ['Paspor rumah', 'Indeks kondisi agunan', 'Kepatuhan FLPP', 'KPR mikro retrofit'],
  },
  {
    peran: 'admin', judul: 'Saya admin sistem', tahap: 'Semua', aksen: 'var(--tinta-2)', ikon: 'roda',
    kalimat: 'Akses penuh ke seluruh ruang kerja, termasuk panggung demo dan mode teknis.',
    pekerjaan: ['Semua halaman', 'Panggung demo', 'Mode teknis', 'Registry perangkat'],
  },
];

const SIKLUS = [
  { n: 1, nama: 'Rancang', ikon: 'penggaris' as NamaIkon, siapa: 'Pengembang', hasil: 'Denah + RAB + beban listrik' },
  { n: 2, nama: 'Serah terima', ikon: 'dokumen' as NamaIkon, siapa: 'Pengembang → Bank', hasil: 'Paspor rumah as-built terbit' },
  { n: 3, nama: 'Huni', ikon: 'rumah' as NamaIkon, siapa: 'Penghuni', hasil: 'Peringatan dini + tagihan jelas' },
  { n: 4, nama: 'Rawat', ikon: 'palu' as NamaIkon, siapa: 'Teknisi', hasil: 'Perbaikan tepat, tanpa membobok coba-coba' },
  { n: 5, nama: 'Kelola', ikon: 'peta' as NamaIkon, siapa: 'Pengelola', hasil: 'Prioritas kunjungan berbasis risiko' },
  { n: 6, nama: 'Biayai', ikon: 'bank' as NamaIkon, siapa: 'Bank', hasil: 'Nilai agunan terpantau, retrofit terbiayai' },
];

export function HalBeranda({ keHalaman }: { keHalaman: (p: Peran) => void }) {
  const t = useTwin();
  const jumlahUnit = t.daftarUnitId.length;
  const fisik = t.perangkat.filter((p) => p.sumber === 'fisik').length;
  const simulasi = t.perangkat.filter((p) => p.sumber === 'simulasi').length;
  const titikUkur = t.unit.slotPerangkat.length;

  return (
    <div className="hal-dok gulir">
      <div className="dok-isi lebar">

        {/* --- kepala ---------------------------------------------------- */}
        <header className="dok-kepala">
          <div>
            <Pil nada="emas" ikon="bintang">BTN Housingpreneur Batch 3 · Housing Innovation</Pil>
            <h1 style={{ marginTop: 12, fontSize: 30, maxWidth: '22ch', textWrap: 'balance' }}>
              Rumah subsidi yang ingat dirinya sendiri.
            </h1>
            <p>
              TAPAK menyimpan satu model hidup per unit — denah, jalur kabel, jalur pipa, dan
              perangkat — lalu menyajikannya berbeda untuk tiap orang yang membukanya.
              Penghuni melihat “aman atau tidak”. Teknisi melihat jalur di balik dinding.
              Bank melihat kondisi agunannya.
            </p>
          </div>
          <div className="stat-grid">
            <Stat label="Unit terdata" nilai={jumlahUnit} sub="2 kluster, 1 template" />
            <Stat label="Titik ukur / unit" nilai={titikUkur} sub="sensor, meteran, aktuator" />
            <Stat
              label="Sumber data"
              nilai={simulasi}
              satuan=" sim"
              nada="info"
              sub={fisik > 0 ? `${fisik} perangkat fisik aktif` : 'belum ada perangkat fisik'}
            />
          </div>
        </header>

        {/* --- pilih peran ----------------------------------------------- */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div className="label-seksi">Masuk sebagai</div>
          <div className="grid-peran">
            {PERAN.map((p) => (
              <button
                key={p.peran}
                className="kartu-peran"
                style={{ ['--aksen-peran' as string]: p.aksen }}
                onClick={() => keHalaman(p.peran)}
              >
                <span className="ikon-peran" style={{ background: 'var(--kartu-3)', color: p.aksen }}>
                  <Ikon nama={p.ikon} ukuran={20} />
                </span>
                <span className="sub">Tahap · {p.tahap}</span>
                <span className="judul-peran">{p.judul}</span>
                <span className="teks-peran">{p.kalimat}</span>
                <span className="tombol-baris bungkus" style={{ gap: 4, marginTop: 4 }}>
                  {p.pekerjaan.map((k) => <Pil key={k}>{k}</Pil>)}
                </span>
                <span className="jalan">
                  Buka ruang kerja <Ikon nama="panahKanan" ukuran={14} />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* --- siklus hidup ---------------------------------------------- */}
        <Kartu
          judul="Satu model, enam tahap"
          ikon="putar"
          ket="Setiap halaman di rel kiri adalah satu tahap. Tidak ada halaman serbaguna."
          pad={false}
          anak={
            <div style={{ overflowX: 'auto' }}>
              <table className="rapi" style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th style={{ width: 34 }}>#</th>
                    <th>Tahap</th>
                    <th>Pemilik pekerjaan</th>
                    <th>Yang dihasilkan tahap ini</th>
                  </tr>
                </thead>
                <tbody>
                  {SIKLUS.map((s) => (
                    <tr key={s.n}>
                      <td className="angka redup">{s.n}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                          <Ikon nama={s.ikon} ukuran={14} /> {s.nama}
                        </span>
                      </td>
                      <td className="redup">{s.siapa}</td>
                      <td>{s.hasil}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        />

        {/* --- model bisnis ---------------------------------------------- */}
        <section className="grid-2">
          <Kartu
            judul="Siapa membayar apa"
            ikon="bank"
            ket="Empat pembayar, satu basis data. Data yang sama dijual berbeda nilainya."
            anak={
              <div>
                <BarisBayar
                  pihak="Pengembang"
                  beli="Digitalisasi as-built + bukti kepatuhan FLPP saat serah terima"
                  model="Sekali bayar / unit"
                />
                <BarisBayar
                  pihak="Bank (BTN)"
                  beli="Paspor rumah, indeks kondisi agunan, audit FLPP portofolio"
                  model="Langganan / unit / tahun"
                />
                <BarisBayar
                  pihak="Pengelola kawasan"
                  beli="Konsol operasi, insiden, jadwal perawatan preventif"
                  model="SaaS / unit / bulan"
                />
                <BarisBayar
                  pihak="Penghuni"
                  beli="Aplikasi dasar gratis; retrofit dan KPR mikro renovasi berbayar"
                  model="Bagi hasil rujukan"
                />
              </div>
            }
          />
          <Kartu
            judul="Kenapa bank yang paling diuntungkan"
            ikon="perisai"
            anak={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)', fontSize: 13, lineHeight: 1.6, color: 'var(--tinta-2)' }}>
                <p>
                  KPR subsidi berjalan 15–20 tahun. Setelah akad, bank praktis tidak pernah
                  melihat agunannya lagi — penilaian ulang mahal dan jarang dilakukan.
                </p>
                <p>
                  TAPAK mengubah agunan dari <b>foto saat akad</b> menjadi <b>rekam kondisi yang hidup</b>:
                  instalasi listrik yang tidak sesuai PUIL, jarak septic tank yang melanggar SNI,
                  dan rumah yang panasnya di atas ambang huni semuanya terbaca sebagai angka.
                </p>
                <div className="banner info">
                  <Ikon nama="info" ukuran={16} />
                  <div>
                    Angka yang berasal dari node simulasi selalu ditandai berbeda dari angka
                    perangkat fisik. Laporan tidak pernah menyamarkan keduanya.
                  </div>
                </div>
              </div>
            }
          />
        </section>
      </div>
    </div>
  );
}

function BarisBayar({ pihak, beli, model }: { pihak: string; beli: string; model: string }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '112px 1fr auto', gap: 'var(--s3)',
      padding: '10px 0', borderBottom: '1px solid var(--garis-tipis)', alignItems: 'start',
    }}>
      <b style={{ fontSize: 12.5 }}>{pihak}</b>
      <span style={{ fontSize: 12.5, color: 'var(--tinta-2)', lineHeight: 1.5 }}>{beli}</span>
      <Pil nada="navy">{model}</Pil>
    </div>
  );
}
