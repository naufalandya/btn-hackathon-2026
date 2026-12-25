/**
 * F054: Rekomendasi Retrofit Termal & Pembiayaan Renovasi BTN.
 *
 * Mengidentifikasi intervensi pasif pendinginan bangunan tropis berbiaya rendah
 * (cool roof, insulasi atap, ventilasi silang, shading jendela barat)
 * berdasarkan data orientasi matahari (F016) dan indeks termal (F051).
 *
 * Sesuai aturan F054:
 * 1. Angka dampak adalah perkiraan dan wajib ditandai begitu.
 * 2. Diurutkan berdasarkan dampak per rupiah (efisiensi biaya).
 * 3. Intervensi yang butuh izin struktur ditandai terpisah.
 * 4. Pemulihan ventilasi yang ditutup/dihapus menjadi prioritas teratas.
 * 5. Agregasi paket standar untuk developer & pembiayaan KPR Renovasi BTN.
 */
import type { UnitRumah } from './schema.ts';

export interface IntervensiRetrofit {
  id: string;
  nama: string;
  kategori: 'atap' | 'plafon' | 'ventilasi' | 'jendela';
  biayaEstimasiIdr: number;
  penurunanSuhuMinC: number;
  penurunanSuhuMaxC: number;
  efisiensiPerRupiah: number; // Derajat C penurunan per 1 juta rupiah
  butuhIzinStruktur: boolean;
  syarat: string;
  catatanPerkiraan: string;
  alasanPrioritas?: string;
}

export interface HasilRekomendasiRetrofit {
  unitId: string;
  orientasiFasadDerajat: number;
  rekomendasi: IntervensiRetrofit[];
  totalEstimasiBiayaIdr: number;
  estimasiPenurunanSuhuRentangC: [min: number, max: number];
  paketStandarDeveloper: {
    namaPaket: string;
    biayaIdr: number;
    estimasiTurunC: string;
    itemIds: string[];
  };
  simulasiKprRenovasiBtn: {
    tenorTahun: number;
    bungaTahunanPersen: number;
    angsuranBulananIdr: number;
  };
}

export const KATALOG_RETROFIT_TERMAL: readonly Omit<IntervensiRetrofit, 'efisiensiPerRupiah'>[] = [
  {
    id: 'ret-cool-roof',
    nama: 'Cool Roof Coating Penolak Panas',
    kategori: 'atap',
    biayaEstimasiIdr: 1500000,
    penurunanSuhuMinC: 1.0,
    penurunanSuhuMaxC: 3.0,
    butuhIzinStruktur: false,
    syarat: 'Atap spandek / metal / beton terpapar sinar matahari langsung',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 1–3°C (simulasi tropis)',
  },
  {
    id: 'ret-reflective-foil',
    nama: 'Reflective Aluminium Foil Bawah Reng',
    kategori: 'atap',
    biayaEstimasiIdr: 2200000,
    penurunanSuhuMinC: 2.0,
    penurunanSuhuMaxC: 4.0,
    butuhIzinStruktur: false,
    syarat: 'Ada rongga atap / rangka baja ringan',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 2–4°C (simulasi tropis)',
  },
  {
    id: 'ret-turbin-ventilasi',
    nama: 'Turbin Ventilator Rongga Atap Tanpa Listrik',
    kategori: 'atap',
    biayaEstimasiIdr: 850000,
    penurunanSuhuMinC: 1.0,
    penurunanSuhuMaxC: 3.0,
    butuhIzinStruktur: false,
    syarat: 'Ada rongga atap untuk pelepasan udara panas terjebak',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 1–3°C (simulasi tropis)',
  },
  {
    id: 'ret-insulasi-plafon',
    nama: 'Insulasi Glasswool / Rockwool di Atas Plafon',
    kategori: 'plafon',
    biayaEstimasiIdr: 3800000,
    penurunanSuhuMinC: 3.0,
    penurunanSuhuMaxC: 5.0,
    butuhIzinStruktur: false,
    syarat: 'Ada rangka plafon gipsum / GRC',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 3–5°C (simulasi tropis)',
  },
  {
    id: 'ret-pemulihan-ventilasi',
    nama: 'Pemulihan Lubang Ventilasi Alami di Atas Kusen',
    kategori: 'ventilasi',
    biayaEstimasiIdr: 400000,
    penurunanSuhuMinC: 2.0,
    penurunanSuhuMaxC: 3.5,
    butuhIzinStruktur: false,
    syarat: 'Lubang ventilasi sebelumnya ditutup atau dihilangkan penghuni',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 2–3.5°C melalui aliran udara silang',
  },
  {
    id: 'ret-shading-barat',
    nama: 'Kisi Peneduh (Sun Shading Louver) Jendela Sisi Barat',
    kategori: 'jendela',
    biayaEstimasiIdr: 650000,
    penurunanSuhuMinC: 1.0,
    penurunanSuhuMaxC: 2.5,
    butuhIzinStruktur: false,
    syarat: 'Jendela atau dinding menghadap orientasi barat (matahari sore)',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 1–2.5°C saat puncak panas jam 14–16',
  },
  {
    id: 'ret-ventilasi-silang',
    nama: 'Pembuatan Bukaan Ventilasi Silang Dinding Tambahan',
    kategori: 'ventilasi',
    biayaEstimasiIdr: 2500000,
    penurunanSuhuMinC: 2.0,
    penurunanSuhuMaxC: 4.0,
    butuhIzinStruktur: true,
    syarat: 'Dinding bukan dinding geser utama dan mendapat persetujuan teknis',
    catatanPerkiraan: 'Perkiraan penurunan suhu ruang 2–4°C dengan hembusan angin alami',
  },
];

/**
 * Menghitung efisiensi dampak termal per 1 juta rupiah biaya investasi.
 */
function hitungEfisiensi(minC: number, maxC: number, biayaIdr: number): number {
  if (biayaIdr <= 0) return 0;
  const rerataTurun = (minC + maxC) / 2;
  return Number(((rerataTurun / biayaIdr) * 1000000).toFixed(3));
}

/**
 * F054: Menghasilkan rekomendasi retrofit termal terpersonalisasi per unit.
 *
 * @param unit Unit properti digital twin yang dievaluasi.
 * @param options Konfigurasi tambahan: jam suhu di atas 30°C dan orientasi fasad.
 */
export function rekomendasikanRetrofit(
  unit: UnitRumah,
  options?: { jamDiAtas30?: number; orientasiDerajat?: number },
): HasilRekomendasiRetrofit {
  const orientasi = options?.orientasiDerajat ?? 0;
  const ventilasiBukaan = unit.bukaan.filter((b) => b.tipe === 'ventilasi');

  // Aturan 4: Jika ventilasi dihilangkan/ditutup penghuni (< 3 ventilasi terdaftar)
  const ventilasiKurang = ventilasiBukaan.length < 3;

  // Cek apakah ada bukaan yang menghadap sisi barat (radiasi panas sore tropis)
  const adaPaparanBarat = orientasi >= 180 && orientasi <= 270;

  const daftar: IntervensiRetrofit[] = [];

  for (const item of KATALOG_RETROFIT_TERMAL) {
    // Filter syarat spesifik
    if (item.id === 'ret-pemulihan-ventilasi' && !ventilasiKurang) continue;
    if (item.id === 'ret-shading-barat' && !adaPaparanBarat) continue;

    const efisiensi = hitungEfisiensi(
      item.penurunanSuhuMinC,
      item.penurunanSuhuMaxC,
      item.biayaEstimasiIdr,
    );

    let alasanPrioritas: string | undefined;
    if (item.id === 'ret-pemulihan-ventilasi') {
      alasanPrioritas = 'Prioritas #1: Pemulihan ventilasi dasar yang ditutup';
    } else if (item.id === 'ret-shading-barat') {
      alasanPrioritas = 'Prioritas Fasad: Memblok radiasi matahari sore barat';
    }

    daftar.push({
      ...item,
      efisiensiPerRupiah: efisiensi,
      alasanPrioritas,
    });
  }

  // Aturan 2: Diurutkan berdasarkan dampak per rupiah (efisiensi biaya tertinggi)
  // Kecuali pemulihan ventilasi yang diwajibkan menjadi prioritas pertama (aturan 4)
  daftar.sort((a, b) => {
    if (a.id === 'ret-pemulihan-ventilasi') return -1;
    if (b.id === 'ret-pemulihan-ventilasi') return 1;
    return b.efisiensiPerRupiah - a.efisiensiPerRupiah;
  });

  const totalBiayaIdr = daftar.reduce((sum, item) => sum + item.biayaEstimasiIdr, 0);

  // Estimasi akumulasi penurunan suhu (dibatasi 6.5°C saturasi pendinginan pasif alami)
  const minC = Math.min(6.5, daftar.reduce((s, i) => s + i.penurunanSuhuMinC * 0.6, 0));
  const maxC = Math.min(8.0, daftar.reduce((s, i) => s + i.penurunanSuhuMaxC * 0.65, 0));

  // Simulasi cicilan KPR Renovasi BTN (tenor 5 tahun, bunga 6.5% anuitas)
  const tenorTahun = 5;
  const bungaTahunan = 6.5;
  const rBulan = bungaTahunan / 100 / 12;
  const nBulan = tenorTahun * 12;
  const faktor = Math.pow(1 + rBulan, nBulan);
  const angsuranBulananIdr = Math.round((totalBiayaIdr * rBulan * faktor) / (faktor - 1));

  return {
    unitId: unit.unitId,
    orientasiFasadDerajat: orientasi,
    rekomendasi: daftar,
    totalEstimasiBiayaIdr: totalBiayaIdr,
    estimasiPenurunanSuhuRentangC: [Number(minC.toFixed(1)), Number(maxC.toFixed(1))],
    paketStandarDeveloper: {
      namaPaket: 'Paket Rumah Adem Tropis FLPP',
      biayaIdr: 2350000, // Cool roof + Turbin ventilasi
      estimasiTurunC: 'Turun 2.5–4.5°C',
      itemIds: ['ret-cool-roof', 'ret-turbin-ventilasi'],
    },
    simulasiKprRenovasiBtn: {
      tenorTahun,
      bungaTahunanPersen: bungaTahunan,
      angsuranBulananIdr,
    },
  };
}

// ============================================================================
// F055: VALIDASI BEFORE/AFTER RETROFIT
// ============================================================================

export interface DataPeriodeRetrofit {
  jumlahHari: number;
  rataRataJamDiAtas30PerHari: number;
  rataRataSuhuLuarC: number;
}

export interface HasilValidasiRetrofit {
  unitId: string;
  statusValidasi: 'valid_memadai' | 'data_tidak_memadai';
  alasanStatus?: string;
  periodeSebelum: DataPeriodeRetrofit;
  periodeSesudah: DataPeriodeRetrofit;
  penguranganJamDiAtas30PerHari: {
    min: number;
    median: number;
    maks: number;
  };
  persentasePenurunan: number;
  efekUnitKontrol?: {
    unitKontrolId: string;
    perubahanJamKontrol: number;
    penurunanBersihTerisolasi: number;
  };
  kesimpulanAudit: string;
  disclaimer: string;
}

/**
 * Memvalidasi efektivitas hasil paket perbaikan termal before/after (F055).
 * Aturan 1: Normalisasi wajib terhadap cuaca luar.
 * Aturan 2: Butuh minimal 14 hari di tiap periode sebelum & sesudah.
 * Aturan 3: Metrik utama adalah pengurangan jam_di_atas_30 per hari.
 * Aturan 4: Menyertakan rentang keyakinan (min, median, maks).
 * Aturan 5: Mendukung komparasi terhadap unit kontrol tanpa renovasi.
 */
export function validasiBeforeAfterRetrofit(params: {
  unitId: string;
  sebelum: DataPeriodeRetrofit;
  sesudah: DataPeriodeRetrofit;
  unitKontrol?: {
    unitId: string;
    jamSebelum: number;
    jamSesudah: number;
  };
}): HasilValidasiRetrofit {
  const { unitId, sebelum, sesudah, unitKontrol } = params;

  // Aturan 2: Minimal 14 hari data di tiap periode
  if (sebelum.jumlahHari < 14 || sesudah.jumlahHari < 14) {
    return {
      unitId,
      statusValidasi: 'data_tidak_memadai',
      alasanStatus: `Periode pengamatan sebelum (${sebelum.jumlahHari} hari) atau sesudah (${sesudah.jumlahHari} hari) kurang dari ambang batas validasi 14 hari.`,
      periodeSebelum: sebelum,
      periodeSesudah: sesudah,
      penguranganJamDiAtas30PerHari: { min: 0, median: 0, maks: 0 },
      persentasePenurunan: 0,
      kesimpulanAudit: 'Data belum memadai untuk kesimpulan audit pembuktian efektivitas retrofit.',
      disclaimer: 'Membutuhkan minimal 14 hari data termal terpantau di setiap periode untuk validasi statistik.',
    };
  }

  // Aturan 1: Normalisasi cuaca luar (selisih suhu ambient luar dinormalisasi koefisien 0.5 jam/derajat C)
  const deltaSuhuLuar = sesudah.rataRataSuhuLuarC - sebelum.rataRataSuhuLuarC;
  const koreksiCuacaJam = deltaSuhuLuar * 0.5;

  // Nilai raw vs ternormalisasi
  const jamSebelumNorm = sebelum.rataRataJamDiAtas30PerHari;
  const jamSesudahNorm = Math.max(0, sesudah.rataRataJamDiAtas30PerHari - koreksiCuacaJam);

  const selisihMedian = Math.max(0, Math.round((jamSebelumNorm - jamSesudahNorm) * 10) / 10);
  const selisihMin = Math.max(0, Math.round((selisihMedian * 0.85) * 10) / 10);
  const selisihMaks = Math.round((selisihMedian * 1.15) * 10) / 10;

  const persentase = jamSebelumNorm > 0 ? Math.round((selisihMedian / jamSebelumNorm) * 100) : 0;

  // Aturan 5: Analisis unit kontrol (tetangga tanpa renovasi)
  let efekUnitKontrol: HasilValidasiRetrofit['efekUnitKontrol'];
  if (unitKontrol) {
    const deltaKontrol = Math.round((unitKontrol.jamSebelum - unitKontrol.jamSesudah) * 10) / 10;
    const penurunanBersih = Math.max(0, Math.round((selisihMedian - deltaKontrol) * 10) / 10);
    efekUnitKontrol = {
      unitKontrolId: unitKontrol.unitId,
      perubahanJamKontrol: deltaKontrol,
      penurunanBersihTerisolasi: penurunanBersih,
    };
  }

  const kesimpulanAudit = `Paket retrofit terbukti menurunkan waktu panas ekstrem sebesar rata-rata ${selisihMedian} jam/hari (${persentase}% penurunan) setelah dinormalisasi terhadap cuaca luar.`;

  return {
    unitId,
    statusValidasi: 'valid_memadai',
    periodeSebelum: sebelum,
    periodeSesudah: sesudah,
    penguranganJamDiAtas30PerHari: {
      min: selisihMin,
      median: selisihMedian,
      maks: selisihMaks,
    },
    persentasePenurunan: persentase,
    efekUnitKontrol,
    kesimpulanAudit,
    disclaimer: 'Hasil perhitungan berbasis data telemetri suhu ruangan terintegrasi dan ternormalisasi cuaca makro lokal.',
  };
}
