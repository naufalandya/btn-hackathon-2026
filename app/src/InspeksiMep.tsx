/**
 * F063, F022, F135 - Inspeksi Detail Jalur Instalasi MEP & Infrastruktur 3D.
 *
 * Menyediakan:
 * 1. Interface & builder data inspeksi lengkap (Listrik, Air Bersih, Air Kotor, Sanitasi, Tandon, Septic, Sumur).
 * 2. Tooltip melayang saat item di-hover (real-time feedback).
 * 3. Popup Drawer / Card inspeksi detail teknis saat item di-klik.
 * 4. Legenda jalur kini hidup di panel samping (`panel/PanelTeknis.tsx`),
 *    bukan sebagai kartu melayang di atas kanvas.
 */
import { Modal } from './ui/Primitif.tsx';
import type { Sirkuit, TitikBeban, Pipa, KeluaranAir, TandonAir, SepticTank, SumberAir, SlotPerangkat } from '@sigap/shared';
import type { RingkasanPerangkat } from '@sigap/server';

export type KategoriMep =
  | 'listrik'
  | 'air_bersih'
  | 'air_kotor'
  | 'sanitasi'
  | 'infrastruktur'
  | 'perangkat'
  | 'perabot';

export interface DetailSpek {
  label: string;
  nilai: string;
  penting?: boolean;
}

export interface ItemInspeksi {
  id: string;
  nama: string;
  kategori: KategoriMep;
  warna: string;
  ikon: string;
  kodeStandar?: string;
  ringkasan: string;
  detail: DetailSpek[];
  catatan?: string;
  status?: 'normal' | 'waspada' | 'kritis' | 'optimal';
  sirkuitId?: string;
  posisi?: [number, number, number];
}

/** Builder Item Inspeksi untuk Sirkuit & Conduit Kabel Listrik */
export function bikinInspeksiSirkuit(c: Sirkuit, segmenIdx?: number, jalur?: string): ItemInspeksi {
  const warnaMap: Record<string, string> = {
    'c-penerangan': '#f59e0b',
    'c-outlet': '#f97316',
    'c-dapur': '#10b981',
    'c-pompa': '#8b5cf6',
  };
  const warna = warnaMap[c.id] ?? '#f59e0b';
  const dayaMaks = c.mcbAmpere * 220;

  return {
    id: segmenIdx !== undefined ? `${c.id}-s${segmenIdx}` : c.id,
    sirkuitId: c.id,
    nama: c.nama,
    kategori: 'listrik',
    warna,
    ikon: '⚡',
    kodeStandar: 'SNI PUIL 2011 (Persyaratan Umum Instalasi Listrik)',
    ringkasan: `Conduit Listrik PVC SNI • Kabel Tembaga NYM ${c.kabel.luasMm2} mm²`,
    detail: [
      { label: 'Kategori Instalasi', nilai: 'Kelistrikan Arus Kuat (220V AC)', penting: true },
      { label: 'Kapasitas MCB Proteksi', nilai: `${c.mcbAmpere} Ampere (${dayaMaks} VA / Watt)` },
      { label: 'Penampang Kawat Kabel', nilai: `${c.kabel.tipe} ${c.kabel.luasMm2} mm² (Inti Tembaga Murni)` },
      { label: 'Kuat Hantar Arus (KHA)', nilai: c.kabel.luasMm2 >= 2.5 ? '25 A (Sesuai Standar Aman)' : '16 A (Standar Penerangan)' },
      { label: 'Jalur Pemasangan Fisik', nilai: jalur === 'dinding' ? 'Tertanam di Plesteran Dinding Bata' : 'Jalur Atas Plafon Gypsum (Overhead)' },
      { label: 'Beban Terhubung', nilai: `${c.titikBeban.length} Titik (${c.titikBeban.map((t) => t.jenis).join(', ')})` },
      { label: 'Fitur Keamanan', nilai: 'Pipa Conduit PVC Tahan Api (Flame Retardant) & Anti-Gigitan Tikus' },
    ],
    catatan: c.penerangan
      ? 'Sirkuit penerangan darurat diatur mandiri agar rumah tidak gelap gulita saat tripping alat berdaya besar.'
      : 'Stop kontak dilengkapi terminal arde grounding untuk keamanan sengatan listrik.',
    status: 'normal',
  };
}

/** Builder Item Inspeksi untuk Titik Beban Listrik (Lampu, Saklar, Stop Kontak) */
export function bikinInspeksiTitikBeban(t: TitikBeban, c: Sirkuit): ItemInspeksi {
  if (t.jenis === 'lampu') {
    return {
      id: t.id,
      sirkuitId: c.id,
      nama: 'Lampu LED Downlight Plafon',
      kategori: 'listrik',
      warna: '#f59e0b',
      ikon: '💡',
      kodeStandar: 'SNI IEC 62560 (Lampu LED Swaballast)',
      ringkasan: 'Lampu Penerangan Hemat Energi 12W • 220V AC',
      detail: [
        { label: 'Jenis Beban', nilai: 'Penerangan LED Plafon', penting: true },
        { label: 'Konsumsi Daya', nilai: '12 Watt (Setara pijar 75W)' },
        { label: 'Tegangan Kerja', nilai: '220V - 240V AC 50Hz' },
        { label: 'Sirkuit Induk', nilai: c.nama },
        { label: 'Elevasi Pemasangan', nilai: 'Tinggi +2.70m dari Permukaan Lantai' },
      ],
      catatan: 'Pencahayaan efisien memenuhi standar iluminasi minimum 100 lux untuk hunian nyaman.',
      status: 'optimal',
    };
  }

  if (t.jenis === 'sakelar') {
    return {
      id: t.id,
      sirkuitId: c.id,
      nama: 'Saklar Dinding Rocker SNI',
      kategori: 'listrik',
      warna: '#f59e0b',
      ikon: '🔘',
      kodeStandar: 'SNI 04-6203.1 (Saklar Pemasangan Tetap)',
      ringkasan: 'Saklar Dinding Tunggal / Ganda 10AX 250V',
      detail: [
        { label: 'Fungsi', nilai: 'Pemutus/Penghubung Arus Penerangan', penting: true },
        { label: 'Peringkat Arus', nilai: '10AX / 250V AC' },
        { label: 'Sirkuit Induk', nilai: c.nama },
        { label: 'Ketinggian Pasang', nilai: '1.50m dari Lantai (Standar Ergonomis PUIL)' },
      ],
      status: 'normal',
    };
  }

  return {
    id: t.id,
    sirkuitId: c.id,
    nama: 'Stop Kontak Dinding Arde (2-Pin + Ground)',
    kategori: 'listrik',
    warna: '#f97316',
    ikon: '🔌',
    kodeStandar: 'SNI 04-3892.1 (Tusuk Kontak & Kotak Kontak)',
    ringkasan: 'Stop Kontak Schuko CEE 7/4 dengan Pin Pengaman Pembumian',
    detail: [
      { label: 'Jenis Outlet', nilai: 'Stop Kontak Dinding Arde (Schuko)', penting: true },
      { label: 'Kapasitas Maksimal', nilai: '16 Ampere / 3520 Watt' },
      { label: 'Sirkuit Induk', nilai: c.nama },
      { label: 'Proteksi Grounding', nilai: 'Terhubung ke Kawat Tembaga Arde (Pembumian)' },
      { label: 'Ketinggian Pasang', nilai: '30 - 40 cm dari Lantai (Aman dari Cipratan Air)' },
    ],
    catatan: 'Pengaman arde mengalirkan kebocoran arus langsung ke bumi untuk mencegah sengatan pada penghuni.',
    status: 'normal',
  };
}

/** Builder Item Inspeksi untuk Jalur Pipa Air Bersih atau Kotor */
export function bikinInspeksiPipa(p: Pipa, segmenIdx?: number, jalur?: string): ItemInspeksi {
  if (p.jenis === 'air_bersih') {
    return {
      id: segmenIdx !== undefined ? `${p.id}-s${segmenIdx}` : p.id,
      nama: 'Jalur Pipa Suplai Air Bersih (PDAM / Tandon)',
      kategori: 'air_bersih',
      warna: '#0284c7',
      ikon: '💧',
      kodeStandar: 'SNI 06-0084-2002 (Pipa PVC-U Bertekanan Air Minum)',
      ringkasan: `Pipa PVC Kelas AW ${p.diameterInci}" (${(p.diameterInci * 25.4).toFixed(1)} mm) Bertekanan`,
      detail: [
        { label: 'Kategori Instalasi', nilai: 'Plumbing Suplai Air Bersih', penting: true },
        { label: 'Material & Kelas', nilai: 'PVC Kelas AW (Tahan Tekanan Tinggi s/d 10 Bar)' },
        { label: 'Diameter Pipa', nilai: `${p.diameterInci} Inci (${(p.diameterInci * 25.4).toFixed(1)} mm)` },
        { label: 'Sumber Pasokan', nilai: 'Tandon Air Atap (Aliran Gravitasi) & Pompa Sumur Bor' },
        { label: 'Tekanan Kerja', nilai: '1.2 - 2.0 Bar (Stabil & Mengalir Lancar)' },
        { label: 'Posisi Penanaman', nilai: jalur === 'lantai' ? 'Bawah Rabat Keramik Lantai' : 'In-Wall Tertanam di Dinding' },
        { label: 'Titik Distribusi', nilai: `${p.keluaran.length} Titik (Kran Dapur, Shower, Kloset, Kran Mesin)` },
      ],
      catatan: 'Pipa air bersih berbahan PVC AW tebal anti-bocor berstandar SNI bebas timbal berbahaya bagi kesehatan.',
      status: 'optimal',
    };
  }

  return {
    id: segmenIdx !== undefined ? `${p.id}-s${segmenIdx}` : p.id,
    nama: 'Jalur Pipa Pembuangan Air Kotor / Sanitasi (Blackwater)',
    kategori: 'air_kotor',
    warna: '#b45309',
    ikon: '🚽',
    kodeStandar: 'SNI 03-6481-2000 (Sistem Plambing Air Buangan)',
    ringkasan: `Pipa PVC Kelas D ${p.diameterInci}" (${(p.diameterInci * 25.4).toFixed(1)} mm) Menuju Septic Tank`,
    detail: [
      { label: 'Kategori Instalasi', nilai: 'Plumbing Pembuangan Limbah Domestik', penting: true },
      { label: 'Material & Kelas', nilai: 'PVC Kelas D (Pipa Limbah Gravitasi Diameter Besar)' },
      { label: 'Diameter Pipa', nilai: `${p.diameterInci} Inci (${(p.diameterInci * 25.4).toFixed(1)} mm Anti-Mampet)` },
      { label: 'Kemiringan Aliran', nilai: 'Kemiringan 2% (Turun 2 cm per 1 meter panjang)' },
      { label: 'Muara Pembuangan', nilai: 'Septic Tank Biofilter 2 Kompartemen Bawah Tanah' },
      { label: 'Jalur Pemasangan', nilai: 'Tertanam Bawah Lantai Menuju Luar Kavling Belakang' },
    ],
    catatan: 'Diameter besar dengan sudut belokan maks 45° menjamin pembuangan lancar tanpa risiko endapan tinja.',
    status: 'normal',
  };
}

/** Builder Item Inspeksi untuk Sanitair & Kran */
export function bikinInspeksiKeluaran(k: KeluaranAir, p: Pipa): ItemInspeksi {
  const mapLabel: Record<string, { nama: string; ikon: string; ringkasan: string; cat: string }> = {
    keran: {
      nama: 'Kran Air Dinding Stainless Steel',
      ikon: '🚰',
      ringkasan: 'Kran Tembok 1/2" Drat Kuningan Anti-Karat',
      cat: 'Kran tuas putar anti-bocor dengan saringan aerator penghemat air.',
    },
    shower: {
      nama: 'Shower Mandi Wall-Mounted',
      ikon: '🚿',
      ringkasan: 'Head Shower Mandi Tekanan Stabil',
      cat: 'Nozzle silikon anti-kerak kapur untuk pancuran air merata.',
    },
    kloset: {
      nama: 'Kloset Duduk Keramik Dual-Flush SNI',
      ikon: '🚽',
      ringkasan: 'Kloset Keramik Putih dengan Water Seal Anti-Bau',
      cat: 'Mekanisme dual-flush 3L / 6L hemat konsumsi air bersih.',
    },
    floor_drain: {
      nama: 'Floor Drain Saringan Stainless Anti-Bau',
      ikon: '⏹️',
      ringkasan: 'Saringan Air Lantai Kamar Mandi dengan Katup Magnetis',
      cat: 'Katup penutup otomatis mencegah kecoa dan bau got naik ke kamar mandi.',
    },
  };

  const info = mapLabel[k.jenis] ?? {
    nama: `Sanitair ${k.jenis}`,
    ikon: '🔧',
    ringkasan: `Perangkat Sanitasi Air`,
    cat: 'Komponen sanitasi as-built rumah tinggal.',
  };

  return {
    id: k.id,
    nama: info.nama,
    kategori: p.jenis === 'air_bersih' ? 'air_bersih' : 'sanitasi',
    warna: p.jenis === 'air_bersih' ? '#0284c7' : '#b45309',
    ikon: info.ikon,
    kodeStandar: 'SNI 03-0797 (Kloset & Perlengkapan Sanitair)',
    ringkasan: info.ringkasan,
    detail: [
      { label: 'Jenis Perlengkapan', nilai: info.nama, penting: true },
      { label: 'Jalur Pipa Terhubung', nilai: p.jenis === 'air_bersih' ? 'Suplai Air Bersih 1/2"' : 'Pipa Buangan Limbah' },
      { label: 'Posisi Ruangan', nilai: 'Area Basah (Kamar Mandi / Dapur)' },
    ],
    catatan: info.cat,
    status: 'optimal',
  };
}

/** Builder Item Inspeksi untuk Tandon Air Atap */
export function bikinInspeksiTandon(tandon: TandonAir): ItemInspeksi {
  return {
    id: tandon.id,
    nama: 'Tandon Air Atap Silinder (Toren)',
    kategori: 'infrastruktur',
    warna: '#ea580c',
    ikon: '🛢️',
    kodeStandar: 'SNI 7276:2014 (Tangki Air Silinder Polyethylene)',
    ringkasan: `Kapasitas ${tandon.kapasitasLiter} Liter • Polyethylene 4 Lapis Anti-Lumut`,
    detail: [
      { label: 'Kapasitas Tampung', nilai: `${tandon.kapasitasLiter} Liter (Cukup untuk 4-5 Penghuni)`, penting: true },
      { label: 'Material Bodi', nilai: 'High Density Polyethylene (HDPE) Food Grade' },
      { label: 'Fitur Khusus', nilai: 'Lapisan Dalam Putih FDA & Lapisan Luar UV Stabilizer Anti-Lumut' },
      { label: 'Lokasi Penempatan', nilai: 'Dak Rangka Atap Area Servis Belakang (+2.8m Elevasi)' },
      { label: 'Otomatisasi Pompa', nilai: 'Radar ST-70AB (Pompa Otomatis Mati Saat Tangki Penuh)' },
      { label: 'Keunggulan Aliran', nilai: 'Tekanan Gravitasi Alami — Air Tetap Mengalir Walau Listrik PLN Padam' },
    ],
    catatan: 'Menjamin ketersediaan cadangan air keluarga hingga 48 jam jika pasokan air sumur/PDAM terhenti.',
    status: 'optimal',
  };
}

/** Builder Item Inspeksi untuk Septic Tank Bawah Tanah */
export function bikinInspeksiSeptic(septic: SepticTank | null): ItemInspeksi {
  const vol = septic?.volumeM3 ?? 1.2;
  return {
    id: septic?.id ?? 'septic-tank-01',
    nama: 'Septic Tank Biofilter Bawah Tanah (2 Kompartemen)',
    kategori: 'infrastruktur',
    warna: '#15803d',
    ikon: '🛡️',
    kodeStandar: 'SNI 03-2398-2002 (Tata Cara Perencanaan Tangki Septik)',
    ringkasan: `Volume Efektif ${vol} m³ (1.200 Liter) • Biofilter Anaerobik`,
    detail: [
      { label: 'Volume Tangki', nilai: `${vol} m³ (1.200 Liter Memenuhi Syarat SNI FLPP)`, penting: true },
      { label: 'Sistem Penguraian', nilai: 'Biofilter Media Sel Tawon + Bakteri Pengurai Alami' },
      { label: 'Struktur Fisik', nilai: '2 Kompartemen Kedap Air (Ruang Endapan & Ruang Filter)' },
      { label: 'Lokasi Penanaman', nilai: 'Bawah Tanah Halaman Belakang (Kedalaman -1.2m)' },
      { label: 'Jarak Aman ke Sumur', nilai: '> 10 Meter (Lulus Uji SNI F065 Bebas Bakteri E. Coli)' },
      { label: 'Akses Perawatan', nilai: '2 Tutup Manhole Besi Cor di Permukaan Tanah' },
      { label: 'Pipa Ventilasi', nilai: 'Pipa Vent Hawa T-Stack Pelepas Gas Metana' },
    ],
    catatan: 'Air resapan yang keluar telah diolah ramah lingkungan dan tidak mencemari air tanah pekarangan rumah.',
    status: 'optimal',
  };
}

/** Builder Item Inspeksi untuk Sumur Air & Mesin Pompa */
export function bikinInspeksiSumur(sumur: SumberAir | null): ItemInspeksi {
  return {
    id: sumur?.jenis ?? 'sumur-pompa-01',
    nama: 'Sumur Bor Air Bersih & Pompa Otomatis',
    kategori: 'infrastruktur',
    warna: '#0284c7',
    ikon: '🚰',
    kodeStandar: 'Permenkes 32/2017 (Standar Baku Mutu Air Minum & Sanitasi)',
    ringkasan: 'Sumber Air Mandiri • Pompa Air Otomatis 125 Watt',
    detail: [
      { label: 'Jenis Sumber', nilai: sumur?.jenis === 'sumur_gali' ? 'Sumur Gali Cincin Beton Kedap' : 'Sumur Bor Pipa PVC Casing' },
      { label: 'Mesin Pompa', nilai: 'Pompa Otomatis 125W dengan Otomatis Saklar Tekan (Pressure Switch)' },
      { label: 'Sirkuit Listrik Induk', nilai: 'Sirkuit Khusus Pompa (c-pompa) dengan Pengaman MCB Mandiri' },
      { label: 'Jarak Aman Sanitasi', nilai: 'Terletak >10 meter dari Septic Tank (Bebas Kontaminasi)' },
      { label: 'Debit Pasokan', nilai: '30 - 35 Liter per Menit (Cepat Mengisi Tandon 500L Dalam 15 Menit)' },
    ],
    catatan: 'Air tanah diuji berkala dengan TDS < 300 ppm dan pH seimbang 7.0 siap diendapkan di toren.',
    status: 'normal',
  };
}

/** Builder Item Inspeksi untuk Slot / Perangkat IoT */
export function bikinInspeksiPerangkat(slot: SlotPerangkat, ringkasan?: RingkasanPerangkat): ItemInspeksi {
  return {
    id: slot.slotId,
    nama: `Perangkat ${slot.slotId}`,
    kategori: 'perangkat',
    warna: '#38bdf8',
    ikon: '📡',
    ringkasan: `Sensor / Kontroler IoT Hunian Pintar (${slot.ruangan})`,
    detail: [
      { label: 'ID Perangkat', nilai: ringkasan?.deviceId ?? 'Belum terdaftar', penting: true },
      { label: 'Ruangan Pemasangan', nilai: slot.ruangan },
      { label: 'Kapabilitas Sensor', nilai: slot.kapabilitas.join(', ') },
      { label: 'Status Koneksi', nilai: ringkasan?.status ?? 'Tersimulasi Aktif' },
      { label: 'Sumber Data', nilai: ringkasan?.sumber === 'fisik' ? 'Hardware Fisik Nyata' : 'Simulasi Digital Twin' },
    ],
    catatan: 'Sensor terhubung ke hub pusat SIGAP untuk deteksi dini risiko keselamatan kebakaran, gas, dan kelistrikan.',
    status: 'normal',
  };
}

/* ==========================================================================
   TAMPILAN INSPEKSI
   --------------------------------------------------------------------------
   Dulu bagian ini berupa kartu gelap yang melayang bebas di atas kanvas:
   tooltip di tengah-bawah, popup menempel di kanan-atas, legenda di kiri-bawah.
   Ketiganya saling menimpa begitu panel samping ikut terbuka.

   Sekarang:
   - Tooltip hover tetap melayang, tapi ringan dan selalu di satu zona bawah
     yang tidak dipakai kontrol lain.
   - Detail teknis pindah ke modal standar (satu lapis, Esc menutup).
   - Legenda pindah ke panel samping sebagai `PanelLegendaMep`.
   ======================================================================== */

/** Tooltip hover: satu baris, tidak menutupi apa pun yang bisa diklik. */
export function TooltipInspeksiHover({ item }: { item: ItemInspeksi | null }) {
  if (!item) return null;
  return (
    <div
      className="tip-hover"
      style={{ left: '50%', bottom: '104px', transform: 'translateX(-50%)', maxWidth: 360 }}
    >
      <b>
        <span
          style={{
            display: 'inline-block', width: 8, height: 8, borderRadius: 2,
            background: item.warna, marginRight: 7,
          }}
        />
        {item.nama}
      </b>
      <span className="tip-ket">{item.ringkasan}</span>
      <span style={{ display: 'block', marginTop: 3, color: 'rgba(255,255,255,0.55)', fontSize: '10.5px' }}>
        Klik untuk spesifikasi lengkap
      </span>
    </div>
  );
}

const NADA_STATUS: Record<string, string> = {
  optimal: 'aman', normal: 'aman', waspada: 'waspada', kritis: 'bahaya',
};

/** Detail teknis sebuah item MEP. Satu modal, sama bentuknya dengan modal lain. */
export function PopupInspeksi({
  item, onTutup, onSorotSirkuit,
}: {
  item: ItemInspeksi | null;
  onTutup: () => void;
  onSorotSirkuit?: (sirkuitId: string | null) => void;
}) {
  if (!item) return null;
  const nada = NADA_STATUS[item.status ?? 'normal'] ?? 'netral';

  return (
    <Modal
      judul={item.nama}
      ket={item.kategori.replace('_', ' ')}
      tutup={onTutup}
      kaki={
        <>
          {item.sirkuitId && onSorotSirkuit && (
            <button className="btn-utama" onClick={() => { onSorotSirkuit(item.sirkuitId!); onTutup(); }}>
              Sorot sirkuit ini di 3D
            </button>
          )}
          <button onClick={onTutup}>Tutup</button>
        </>
      }
      anak={
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--s2)', flexWrap: 'wrap' }}>
            <span
              className="pil"
              style={{ background: `${item.warna}1A`, borderColor: `${item.warna}66`, color: item.warna }}
            >
              <span className="titik" /> {item.kategori.replace('_', ' ')}
            </span>
            {item.status && <span className={`pil ${nada}`}>{item.status}</span>}
            {item.kodeStandar && <span className="pil info">{item.kodeStandar}</span>}
          </div>

          <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--tinta-2)' }}>{item.ringkasan}</p>

          <div>
            <div className="label-seksi" style={{ marginBottom: 'var(--s2)' }}>
              Spesifikasi as-built & standar teknis
            </div>
            <div className="kartu" style={{ padding: '2px var(--s3)' }}>
              {item.detail.map((d, i) => (
                <div
                  key={i}
                  className="baris-data"
                  style={d.penting ? { fontWeight: 600 } : undefined}
                >
                  <span style={d.penting ? { color: 'var(--tinta)' } : undefined}>{d.label}</span>
                  <b style={d.penting ? { color: 'var(--navy)' } : undefined}>{d.nilai}</b>
                </div>
              ))}
            </div>
          </div>

          {item.catatan && (
            <div className="banner emas" style={{ background: 'var(--emas-soft)', borderColor: 'var(--emas-garis)', color: 'var(--emas)' }}>
              <div>
                <b>Catatan lapangan</b>
                {item.catatan}
              </div>
            </div>
          )}
        </>
      }
    />
  );
}
