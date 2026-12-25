/**
 * F047 - Deteksi Anomali Perilaku (Mode Kepedulian Lansia / Keluarga)
 *
 * Mendeteksi jeda aktivitas yang tidak biasa (misal: lansia tidak bergerak di dapur/kamar
 * hingga siang hari padahal biasanya aktif pukul 06:00).
 *
 * Aturan:
 * 1. Opt-in, atas inisiatif keluarga / penghuni sendiri.
 * 2. Peringatan hanya dikirim ke KONTAK KELUARGA PILIHAN PENGHUNI. Tidak pernah ke pengelola atau bank.
 * 3. ZERO MEDICAL JARGON: Jangan gunakan kata diagnosis medis atau penyakit.
 *    Bentuk baku: "Tidak ada pergerakan terdeteksi sejak pukul X, biasanya aktif pukul Y."
 * 4. Wajib minimal 14 hari data historis sebelum model ritme harian aktif.
 * 5. Keyakinan rendah tidak pernah membunyikan alarm / notifikasi.
 */

export interface KontakDarurat {
  nama: string;
  hubungan: string;
  telepon: string;
}

export interface KonfigurasiKepedulianLansia {
  unitId: string;
  aktif: boolean;
  kontakKeluarga: KontakDarurat[];
  hariDataHistorisTerkumpul: number;
}

export interface RitmeHarianRuangan {
  jamAwalAktif: number; // misal 6 (06:00)
  jamAkhirAktif: number; // misal 21 (21:00)
  ruanganUtama: string[]; // ['r-kamar-1', 'r-ruang-tamu', 'r-dapur']
}

export interface SampelAktivitasPerilaku {
  ts: number;
  ruangan: string;
  adaGerakan: boolean;
}

export interface HasilDeteksiPerilaku {
  anomali: boolean;
  pesanPemberitahuan: string | null;
  tujuanNotifikasi: KontakDarurat[];
  keyakinan: 'tinggi' | 'sedang' | 'rendah' | 'belum_cukup_data';
  catatanPrivasi: string;
}

export function buatKonfigurasiKepedulian(
  unitId: string,
  kontakKeluarga: KontakDarurat[],
  hariHistoris: number = 0,
): KonfigurasiKepedulianLansia {
  return {
    unitId,
    aktif: kontakKeluarga.length > 0,
    kontakKeluarga,
    hariDataHistorisTerkumpul: hariHistoris,
  };
}

export function evaluasiAktivitasHarian(
  cfg: KonfigurasiKepedulianLansia,
  ritme: RitmeHarianRuangan,
  jamSekarang: number,
  menitSekarang: number,
  menitSejakAktivitasTerakhir: number,
): HasilDeteksiPerilaku {
  const disclaimerPrivasi =
    'Notifikasi dikirim terbatas ke keluarga terdaftar. Data tidak dibagikan ke bank atau pengelola cluster (F047).';

  if (!cfg.aktif) {
    return {
      anomali: false,
      pesanPemberitahuan: null,
      tujuanNotifikasi: [],
      keyakinan: 'rendah',
      catatanPrivasi: disclaimerPrivasi,
    };
  }

  // F047 aturan 4: butuh minimal 14 hari
  if (cfg.hariDataHistorisTerkumpul < 14) {
    return {
      anomali: false,
      pesanPemberitahuan: null,
      tujuanNotifikasi: [],
      keyakinan: 'belum_cukup_data',
      catatanPrivasi: `Masih dalam periode pembelajaran ritme (${cfg.hariDataHistorisTerkumpul}/14 hari).`,
    };
  }

  // Apakah saat ini berada dalam rentang jam biasanya aktif?
  const waktuAktif = jamSekarang >= ritme.jamAwalAktif && jamSekarang <= ritme.jamAkhirAktif;

  // Jika di jam aktif (misal jam 10:00) tapi sudah lebih dari 4 jam (240 menit) tidak ada pergerakan sama sekali
  if (waktuAktif && menitSejakAktivitasTerakhir >= 240) {
    const jamTerakhirStr = String(Math.floor((jamSekarang * 60 + menitSekarang - menitSejakAktivitasTerakhir) / 60)).padStart(2, '0');
    const jamBiasanyaStr = String(ritme.jamAwalAktif).padStart(2, '0');

    // F047 aturan 3: Faktual tanpa istilah medis
    const pesan = `Pemberitahuan Keluarga: Tidak ada pergerakan terdeteksi di rumah sejak pukul ${jamTerakhirStr}:00, biasanya mulai aktif bergerak pukul ${jamBiasanyaStr}:00.`;

    return {
      anomali: true,
      pesanPemberitahuan: pesan,
      tujuanNotifikasi: cfg.kontakKeluarga, // F047 aturan 2: hanya kontak keluarga pilihan
      keyakinan: 'tinggi',
      catatanPrivasi: disclaimerPrivasi,
    };
  }

  return {
    anomali: false,
    pesanPemberitahuan: null,
    tujuanNotifikasi: [],
    keyakinan: 'tinggi',
    catatanPrivasi: disclaimerPrivasi,
  };
}
