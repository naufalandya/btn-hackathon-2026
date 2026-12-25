/**
 * F071, F072, F073, F074 — Manajemen Energi, Disagregasi, Pemborosan, Proyeksi & Token Prabayar.
 *
 * Menerapkan:
 * - F071: Disagregasi beban berbasis as-built sirkuit & tanda tangan beban sederhana (kulkas, setrika, pompa air),
 *         konsumsi per ruangan, dan konversi rupiah (PLN R-1/450VA, 900VA, 1300VA).
 * - F072: Deteksi 5 pola pemborosan (beban_saat_kosong, standby_tinggi, pompa_sering_nyala -> forward F062,
 *         kulkas_boros, penerangan_siang -> korelasi F056 cacat desain bukaan).
 * - F073: Proyeksi tagihan akhir bulan berbobot pola hari dalam seminggu, peringatan anggaran berjenjang
 *         (50%, 75%, 90%), dan rekomendasi penghematan terurut berdasarkan potensi rupiah untuk MBR.
 * - F074: Manajemen token prabayar, estimasi hari tersisa dengan rentang, peringatan berjenjang (3 hari, 1 hari, 6 jam),
 *         dan rekomendasi proaktif mode hemat baterai (F010 L3) saat sisa < 1 hari sebelum pemadaman tengah malam.
 */

import type { UnitRumah, Sirkuit } from './schema.ts';
import type { ModeRumah } from './keamanan.ts';

// ============================================================================
// KONSTANTA TARIF LISTRIK PLN INDONESIA (R-1)
// ============================================================================

export const TARIF_LISTRIK_PLN = {
  R1_450VA_SUBSIDI: 415, // Rp per kWh
  R1_900VA_SUBSIDI: 1352, // Rp per kWh
  R1_900VA_NONSUBSIDI: 1352, // Rp per kWh
  R1_1300VA_NONSUBSIDI: 1444.7, // Rp per kWh
} as const;

export type GolonganTarifPln = keyof typeof TARIF_LISTRIK_PLN;

/** Mendapatkan tarif per kWh berdasarkan daya terpasang unit (VA). */
export function getTarifPerKwh(dayaVa: number, isSubsidi = true): number {
  if (dayaVa <= 450) return TARIF_LISTRIK_PLN.R1_450VA_SUBSIDI;
  if (dayaVa <= 900) return isSubsidi ? TARIF_LISTRIK_PLN.R1_900VA_SUBSIDI : TARIF_LISTRIK_PLN.R1_900VA_NONSUBSIDI;
  return TARIF_LISTRIK_PLN.R1_1300VA_NONSUBSIDI;
}

// ============================================================================
// F071: DISAGREGASI BEBAN LISTRIK
// ============================================================================

export type KategoriAlat =
  | 'kulkas'
  | 'setrika'
  | 'pompa_air'
  | 'dispenser'
  | 'penerangan'
  | 'stop_kontak'
  | 'lain_lain';

export type SumberDisagregasi = 'as_built_sirkuit' | 'tanda_tangan_beban' | 'estimasi_ruangan';

export interface BebanKategori {
  kategori: KategoriAlat;
  dayaWattRataRata: number;
  energiKwh: number;
  biayaRupiah: number;
  sumber: SumberDisagregasi;
  catatanKesehatan?: string; // misal: 'kulkas_bermasalah: siklus pendinginan memanjang'
}

export interface KonsumsiSirkuit {
  sirkuitId: string;
  namaSirkuit: string;
  kapasitasMcbAmpere: number;
  bebanWatt: number;
  energiKwh: number;
  biayaRupiah: number;
  ruanganDilayani: string[];
  persentaseBebanMcb: number;
}

export interface KonsumsiRuangan {
  ruanganId: string;
  namaRuangan: string;
  energiKwh: number;
  biayaRupiah: number;
  isEstimasi: boolean; // Aturan 5: ditandai estimasi jika sirkuit melayani > 1 ruangan
}

export interface SampelDayaWaktu {
  ts: number; // unix timestamp (ms)
  watt: number;
  sirkuitId?: string;
}

export interface HasilDisagregasiBeban {
  totalDayaWatt: number;
  totalEnergiKwh: number;
  totalBiayaRupiah: number;
  tarifPerKwh: number;
  perSirkuit: KonsumsiSirkuit[];
  perKategori: BebanKategori[];
  perRuangan: KonsumsiRuangan[];
  alatTeridentifikasi: {
    kulkas: boolean;
    kulkasBermasalah: boolean;
    setrika: boolean;
    pompaAir: boolean;
    dispenser: boolean;
  };
}

/**
 * Mengidentifikasi alat rumah tangga dari tanda tangan beban sederhana (F071 & F072).
 * - Kulkas: Siklus periodik 60 - 120 W. Jika siklus ON berturut-turut > 60 menit -> kulkasBermasalah.
 * - Setrika: Puncak termostatik 300 - 500 W dengan durasi 15-60 menit berulang cepat.
 * - Pompa Air: Lonjakan beban induktif 250 - 450 W berdurasi pendek 1 - 5 menit.
 * - Dispenser/Magic Com: Siklus pemanas berkala 300 - 350 W.
 */
export function analisisTandaTanganBeban(sampel: SampelDayaWaktu[]): {
  kulkas: { terdeteksi: boolean; dayaWatt: number; siklusMemanjang: boolean };
  setrika: { terdeteksi: boolean; dayaWatt: number };
  pompaAir: { terdeteksi: boolean; dayaWatt: number; frekuensiPerJam: number };
  dispenser: { terdeteksi: boolean; dayaWatt: number };
} {
  if (sampel.length === 0) {
    return {
      kulkas: { terdeteksi: false, dayaWatt: 0, siklusMemanjang: false },
      setrika: { terdeteksi: false, dayaWatt: 0 },
      pompaAir: { terdeteksi: false, dayaWatt: 0, frekuensiPerJam: 0 },
      dispenser: { terdeteksi: false, dayaWatt: 0 },
    };
  }

  let titikKulkas = 0;
  let kulkasOnBerturutTurutMs = 0;
  let maxKulkasOnMs = 0;
  let titikSetrika = 0;
  let kejadianPompa = 0;
  let titikDispenser = 0;

  for (let i = 0; i < sampel.length; i++) {
    const s = sampel[i]!;
    const durasiMs = i > 0 ? s.ts - sampel[i - 1]!.ts : 60000;

    // Kulkas: 60 - 120 W
    if (s.watt >= 60 && s.watt <= 125) {
      titikKulkas++;
      kulkasOnBerturutTurutMs += durasiMs;
      if (kulkasOnBerturutTurutMs > maxKulkasOnMs) maxKulkasOnMs = kulkasOnBerturutTurutMs;
    } else {
      kulkasOnBerturutTurutMs = 0;
    }

    // Setrika: 350 - 480 W
    if (s.watt >= 350 && s.watt <= 480) {
      titikSetrika++;
    }

    // Pompa Air: lonjakan 250 - 340 W dengan lonjakan tiba-tiba
    const deltaWatt = i > 0 ? s.watt - sampel[i - 1]!.watt : 0;
    if (s.watt >= 220 && s.watt <= 350 && deltaWatt > 150) {
      kejadianPompa++;
    }

    // Dispenser pemanas: 280 - 350 W konstan
    if (s.watt >= 280 && s.watt <= 350 && deltaWatt <= 50) {
      titikDispenser++;
    }
  }

  const durasiTotalJam =
    sampel.length > 1
      ? Math.max(1, (sampel[sampel.length - 1]!.ts - sampel[0]!.ts) / (1000 * 3600))
      : 1;

  const adaKulkas = titikKulkas >= 2;
  const siklusKulkasMemanjang = maxKulkasOnMs >= 60 * 60 * 1000; // > 60 menit ON terus
  const adaSetrika = titikSetrika >= 2;
  const frekuensiPompaPerJam = Math.round((kejadianPompa / durasiTotalJam) * 10) / 10;
  const adaPompa = kejadianPompa >= 1;
  const adaDispenser = titikDispenser >= 3;

  return {
    kulkas: { terdeteksi: adaKulkas, dayaWatt: adaKulkas ? 85 : 0, siklusMemanjang: siklusKulkasMemanjang },
    setrika: { terdeteksi: adaSetrika, dayaWatt: adaSetrika ? 400 : 0 },
    pompaAir: { terdeteksi: adaPompa, dayaWatt: adaPompa ? 280 : 0, frekuensiPerJam: frekuensiPompaPerJam },
    dispenser: { terdeteksi: adaDispenser, dayaWatt: adaDispenser ? 300 : 0 },
  };
}

/**
 * Melakukan disagregasi beban konsumsi energi listrik (F071).
 */
export function disagregasiBebanListrik(
  unit: UnitRumah,
  totalWattTerukur: number,
  durasiJam: number,
  sampelHistoris: SampelDayaWaktu[] = [],
  tarifPerKwhOverride?: number,
): HasilDisagregasiBeban {
  const dayaVa = unit.panel?.dayaTerpasangVA ?? 1300;
  const tarifPerKwh = tarifPerKwhOverride ?? getTarifPerKwh(dayaVa);
  const totalEnergiKwh = Math.round(((totalWattTerukur * durasiJam) / 1000) * 1000) / 1000;
  const totalBiayaRupiah = Math.round(totalEnergiKwh * tarifPerKwh);

  // 1. Disagregasi Berbasis Sirkuit As-Built (F021)
  const sirkuitList = unit.sirkuitListrik ?? [];
  const totalKapasitasAmpere = sirkuitList.reduce((acc, s) => acc + s.mcbAmpere, 0) || 1;

  const perSirkuit: KonsumsiSirkuit[] = sirkuitList.map((s) => {
    // Estimasi proporsi beban sirkuit dari rasio kapasitas MCB terhadap total
    const rasio = s.mcbAmpere / totalKapasitasAmpere;
    const bebanWattSirkuit = Math.round(totalWattTerukur * rasio);
    const kwhSirkuit = Math.round(((bebanWattSirkuit * durasiJam) / 1000) * 1000) / 1000;
    const biayaSirkuit = Math.round(kwhSirkuit * tarifPerKwh);
    const batasMcbWatt = s.mcbAmpere * 220;
    const persentaseBebanMcb = Math.round((bebanWattSirkuit / batasMcbWatt) * 100);
    const ruanganDilayani = Array.from(new Set(s.titikBeban.map((tb) => tb.ruangan)));

    return {
      sirkuitId: s.id,
      namaSirkuit: s.nama,
      kapasitasMcbAmpere: s.mcbAmpere,
      bebanWatt: bebanWattSirkuit,
      energiKwh: kwhSirkuit,
      biayaRupiah: biayaSirkuit,
      ruanganDilayani,
      persentaseBebanMcb,
    };
  });

  // 2. Disagregasi Berbasis Tanda Tangan Beban Sederhana (F071 Aturan 1 & 2)
  const ttd = analisisTandaTanganBeban(sampelHistoris);
  const perKategori: BebanKategori[] = [];
  let dayaTeridentifikasi = 0;

  if (ttd.kulkas.terdeteksi) {
    const wattKulkas = ttd.kulkas.dayaWatt;
    const kwh = Math.round(((wattKulkas * durasiJam * 0.5) / 1000) * 1000) / 1000; // Siklus 50%
    dayaTeridentifikasi += wattKulkas * 0.5;
    perKategori.push({
      kategori: 'kulkas',
      dayaWattRataRata: wattKulkas,
      energiKwh: kwh,
      biayaRupiah: Math.round(kwh * tarifPerKwh),
      sumber: 'tanda_tangan_beban',
      catatanKesehatan: ttd.kulkas.siklusMemanjang
        ? 'kulkas_bermasalah: siklus pendinginan memanjang (>60 menit terus-menerus), periksa karet pintu kompresor'
        : undefined,
    });
  }

  if (ttd.setrika.terdeteksi) {
    const watt = ttd.setrika.dayaWatt;
    const kwh = Math.round(((watt * Math.min(1, durasiJam) * 0.4) / 1000) * 1000) / 1000;
    dayaTeridentifikasi += watt * 0.4;
    perKategori.push({
      kategori: 'setrika',
      dayaWattRataRata: watt,
      energiKwh: kwh,
      biayaRupiah: Math.round(kwh * tarifPerKwh),
      sumber: 'tanda_tangan_beban',
    });
  }

  if (ttd.pompaAir.terdeteksi) {
    const watt = ttd.pompaAir.dayaWatt;
    const kwh = Math.round(((watt * Math.min(1, durasiJam) * 0.2) / 1000) * 1000) / 1000;
    dayaTeridentifikasi += watt * 0.2;
    perKategori.push({
      kategori: 'pompa_air',
      dayaWattRataRata: watt,
      energiKwh: kwh,
      biayaRupiah: Math.round(kwh * tarifPerKwh),
      sumber: 'tanda_tangan_beban',
    });
  }

  // Aturan 2: Alat yang tidak teridentifikasi masuk kategori 'lain_lain', bukan dipaksakan
  const sisaWatt = Math.max(0, totalWattTerukur - dayaTeridentifikasi);
  const sisaKwh = Math.max(0, Math.round(((sisaWatt * durasiJam) / 1000) * 1000) / 1000);
  perKategori.push({
    kategori: 'lain_lain',
    dayaWattRataRata: sisaWatt,
    energiKwh: sisaKwh,
    biayaRupiah: Math.round(sisaKwh * tarifPerKwh),
    sumber: 'as_built_sirkuit',
  });

  // 3. Disagregasi Ruangan (Aturan 5: ditandai estimasi jika sirkuit melayani > 1 ruangan)
  const ruanganMap = new Map<string, { kwh: number; biaya: number; nama: string; estimasi: boolean }>();
  for (const s of perSirkuit) {
    const jmlRuangan = s.ruanganDilayani.length || 1;
    const isEstimasi = jmlRuangan > 1;
    const kwhPerRuang = s.energiKwh / jmlRuangan;
    const biayaPerRuang = s.biayaRupiah / jmlRuangan;

    for (const rId of s.ruanganDilayani) {
      const nama = unit.ruangan.find((r) => r.id === rId)?.nama ?? rId;
      const existing = ruanganMap.get(rId) ?? { kwh: 0, biaya: 0, nama, estimasi: false };
      existing.kwh += kwhPerRuang;
      existing.biaya += biayaPerRuang;
      if (isEstimasi) existing.estimasi = true;
      ruanganMap.set(rId, existing);
    }
  }

  const perRuangan: KonsumsiRuangan[] = Array.from(ruanganMap.entries()).map(([ruanganId, val]) => ({
    ruanganId,
    namaRuangan: val.nama,
    energiKwh: Math.round(val.kwh * 1000) / 1000,
    biayaRupiah: Math.round(val.biaya),
    isEstimasi: val.estimasi,
  }));

  return {
    totalDayaWatt: totalWattTerukur,
    totalEnergiKwh,
    totalBiayaRupiah,
    tarifPerKwh,
    perSirkuit,
    perKategori,
    perRuangan,
    alatTeridentifikasi: {
      kulkas: ttd.kulkas.terdeteksi,
      kulkasBermasalah: ttd.kulkas.siklusMemanjang,
      setrika: ttd.setrika.terdeteksi,
      pompaAir: ttd.pompaAir.terdeteksi,
      dispenser: ttd.dispenser.terdeteksi,
    },
  };
}

// ============================================================================
// F072: BASELINE & DETEKSI PEMBOROSAN
// ============================================================================

export type PolaPemborosan =
  | 'beban_saat_kosong'
  | 'standby_tinggi'
  | 'pompa_sering_nyala'
  | 'kulkas_boros'
  | 'penerangan_siang';

export interface TemuanPemborosan {
  pola: PolaPemborosan;
  tingkat: 'waspada' | 'tinggi';
  dayaTerbuangWatt: number;
  estimasiRupiahPerBulan: number;
  deskripsi: string;
  rekomendasi: string;
  forwardKeF062?: boolean; // Aturan 1: pompa sering nyala diteruskan ke deteksi kebocoran
  cacatDesainBukanPenghuni?: boolean; // Aturan 3: penerangan siang berulang menandakan cacat bukaan alami
}

export interface HasilDeteksiPemborosan {
  adaPemborosan: boolean;
  totalEstimasiRupiahPerBulan: number;
  temuan: TemuanPemborosan[];
  statusBaseline: 'baseline_penuh_14_hari' | 'ambang_statis_sementara';
  tenantOnly: boolean; // Aturan 5: data privasi penghuni, tidak dikirim ke pengelola/bank
}

/**
 * Mendeteksi 5 pola pemborosan energi listrik (F072).
 */
export function deteksiPemborosanEnergi(params: {
  dayaSaatIniWatt: number;
  modeRumah: ModeRumah;
  jamLokal: number; // 0..24
  hariHistorisTersedia?: number; // butuh 14 hari untuk baseline penuh (Aturan 4)
  frekuensiPompaPerJam?: number;
  kulkasSiklusMemanjang?: boolean;
  sirkuitPeneranganWatt?: number;
  luxPencahayaanAlami?: number; // dari F056
  tarifPerKwh?: number;
}): HasilDeteksiPemborosan {
  const {
    dayaSaatIniWatt,
    modeRumah,
    jamLokal,
    hariHistorisTersedia = 1,
    frekuensiPompaPerJam = 0,
    kulkasSiklusMemanjang = false,
    sirkuitPeneranganWatt = 0,
    luxPencahayaanAlami = 0,
    tarifPerKwh = 1352,
  } = params;

  const temuan: TemuanPemborosan[] = [];
  const statusBaseline = hariHistorisTersedia >= 14 ? 'baseline_penuh_14_hari' : 'ambang_statis_sementara';

  // Helper konversi daya watt terbuang ke rupiah per bulan (asumsi jam operasi per hari)
  const hitungRpBulan = (watt: number, jamPerHari = 24): number => {
    const kwhBulan = (watt * jamPerHari * 30) / 1000;
    return Math.round(kwhBulan * tarifPerKwh);
  };

  // 1. Pola 'beban_saat_kosong': Daya > 50 W saat mode rumah pergi atau liburan
  if ((modeRumah === 'pergi' || modeRumah === 'liburan') && dayaSaatIniWatt > 50) {
    const wattBoros = dayaSaatIniWatt - 15; // kurangi standby normal 15W
    temuan.push({
      pola: 'beban_saat_kosong',
      tingkat: 'tinggi',
      dayaTerbuangWatt: wattBoros,
      estimasiRupiahPerBulan: hitungRpBulan(wattBoros, 8),
      deskripsi: `Daya terukur ${dayaSaatIniWatt} W saat rumah dalam mode ${modeRumah}. Ada perangkat yang lupa dimatikan.`,
      rekomendasi: 'Periksa stop kontak dan matikan peralatan pendingin atau dispenser sebelum meninggalkan rumah.',
    });
  }

  // 2. Pola 'standby_tinggi': Beban dasar malam (01:00 - 04:00 saat tidur) > 80 W
  if (jamLokal >= 1.0 && jamLokal <= 4.0 && dayaSaatIniWatt > 80) {
    const wattStandby = dayaSaatIniWatt - 30; // batas wajar 30W
    temuan.push({
      pola: 'standby_tinggi',
      tingkat: 'waspada',
      dayaTerbuangWatt: wattStandby,
      estimasiRupiahPerBulan: hitungRpBulan(wattStandby, 8),
      deskripsi: `Beban standby malam hari mencapai ${dayaSaatIniWatt} W. Peralatan elektronik tetap menarik arus phantom.`,
      rekomendasi: 'Gunakan stop kontak bersaklar untuk memutus arus TV, charger, dan dispenser saat malam hari.',
    });
  }

  // 3. Pola 'pompa_sering_nyala': Frekuensi nyala pompa > 8 kali per jam (Aturan 1: teruskan ke F062)
  if (frekuensiPompaPerJam > 8) {
    const wattPompaBoros = 150;
    temuan.push({
      pola: 'pompa_sering_nyala',
      tingkat: 'tinggi',
      dayaTerbuangWatt: wattPompaBoros,
      estimasiRupiahPerBulan: hitungRpBulan(wattPompaBoros, 4),
      deskripsi: `Pompa air menyala ${frekuensiPompaPerJam} kali/jam tanpa jeda wajar. Mengindikasikan kebocoran pipa atau pelampung toren bocor.`,
      rekomendasi: 'Segera periksa jalur pipa dan toren. Terindikasi kebocoran pipa tersembunyi (diteruskan ke F062).',
      forwardKeF062: true,
    });
  }

  // 4. Pola 'kulkas_boros': Kulkas kompresor tidak mati-mati / siklus memanjang
  if (kulkasSiklusMemanjang) {
    const wattKulkasBoros = 45;
    temuan.push({
      pola: 'kulkas_boros',
      tingkat: 'waspada',
      dayaTerbuangWatt: wattKulkasBoros,
      estimasiRupiahPerBulan: hitungRpBulan(wattKulkasBoros, 16),
      deskripsi: 'Kompresor kulkas menyala terus-menerus lebih dari 60 menit tanpa siklus jeda normal.',
      rekomendasi: 'Periksa kerapatan karet pintu kulkas dan bersihkan kisi ventilasi belakang kompresor.',
    });
  }

  // 5. Pola 'penerangan_siang': Sirkuit penerangan nyala saat siang terang (jam 10:00 - 14:00)
  // Aturan 3: Menandakan cacat desain bukaan arsitektur F056, bukan menyalahkan penghuni
  if (jamLokal >= 10.0 && jamLokal <= 14.0 && sirkuitPeneranganWatt > 30 && luxPencahayaanAlami >= 250) {
    const wattLampu = sirkuitPeneranganWatt;
    temuan.push({
      pola: 'penerangan_siang',
      tingkat: 'waspada',
      dayaTerbuangWatt: wattLampu,
      estimasiRupiahPerBulan: hitungRpBulan(wattLampu, 5),
      deskripsi: `Lampu penerangan aktif (${sirkuitPeneranganWatt} W) di siang hari saat luar cukup terang (${luxPencahayaanAlami} lux). Ruangan kekurangan bukaan alami.`,
      rekomendasi: 'Pertimbangkan pemasangan roster bovenlicht di atas pintu (F054/F056) untuk menambah pencahayaan alami tanpa menyalakan lampu.',
      cacatDesainBukanPenghuni: true,
    });
  }

  const totalEstimasiRupiahPerBulan = temuan.reduce((acc, t) => acc + t.estimasiRupiahPerBulan, 0);

  return {
    adaPemborosan: temuan.length > 0,
    totalEstimasiRupiahPerBulan,
    temuan,
    statusBaseline,
    tenantOnly: true, // Aturan 5: data pribadi penghuni
  };
}

// ============================================================================
// F073: PROYEKSI TAGIHAN & ANGGARAN
// ============================================================================

export interface SaranHemat {
  judul: string;
  potensiHematRupiahPerBulan: number;
  kategori: 'mudah_tanpa_biaya' | 'biaya_rendah_mbr';
  deskripsi: string;
}

export interface HasilProyeksiTagihan {
  hariKe: number;
  totalHariDalamBulan: number;
  pengeluaranSampaiSaatIniRupiah: number;
  anggaranBulananRupiah: number;
  persentaseAnggaranTerpakai: number;
  statusAmbangAnggaran: 'normal' | 'ambang_50' | 'ambang_75' | 'ambang_90' | 'terlampaui';
  proyeksiAkhirBulan: {
    minRupiah: number;
    medianRupiah: number;
    maksRupiah: number;
  };
  hariTersisaPrabayar?: number; // Aturan 5: untuk mode prabayar
  saranPenghematanTerurut: SaranHemat[]; // Aturan 3: terurut berdasarkan rupiah
}

/**
 * Menghitung proyeksi tagihan akhir bulan berbobot pola hari dalam seminggu (F073).
 * Akhir pekan (Sabtu-Minggu) diberi bobot 1.25x dibanding hari kerja (1.0x).
 */
export function hitungProyeksiTagihan(params: {
  pengeluaranSampaiSaatIniRp: number;
  anggaranBulananRp: number;
  hariKe: number; // 1..30
  rataRataHarianKerjaKwh: number;
  rataRataHarianAkhirPekanKwh: number;
  sisaHariKerja: number;
  sisaHariAkhirPekan: number;
  tarifPerKwh?: number;
  isPrabayar?: boolean;
  sisaSaldoKwh?: number;
}): HasilProyeksiTagihan {
  const {
    pengeluaranSampaiSaatIniRp,
    anggaranBulananRp,
    hariKe,
    rataRataHarianKerjaKwh,
    rataRataHarianAkhirPekanKwh,
    sisaHariKerja,
    sisaHariAkhirPekan,
    tarifPerKwh = 1352,
    isPrabayar = false,
    sisaSaldoKwh,
  } = params;

  const totalHariDalamBulan = hariKe + sisaHariKerja + sisaHariAkhirPekan;
  const persentaseAnggaranTerpakai = Math.round((pengeluaranSampaiSaatIniRp / anggaranBulananRp) * 100);

  // Proyeksi sisa konsumsi berbobot hari kerja vs akhir pekan (Aturan 1)
  const sisaKwhMedian = sisaHariKerja * rataRataHarianKerjaKwh + sisaHariAkhirPekan * rataRataHarianAkhirPekanKwh;
  const sisaKwhMin = sisaKwhMedian * 0.9; // skenario hemat
  const sisaKwhMaks = sisaKwhMedian * 1.15; // skenario boros

  const proyeksiMedian = Math.round(pengeluaranSampaiSaatIniRp + sisaKwhMedian * tarifPerKwh);
  const proyeksiMin = Math.round(pengeluaranSampaiSaatIniRp + sisaKwhMin * tarifPerKwh);
  const proyeksiMaks = Math.round(pengeluaranSampaiSaatIniRp + sisaKwhMaks * tarifPerKwh);

  // Aturan 2: Peringatan berjenjang proaktif (50%, 75%, 90%, terlampaui)
  let statusAmbangAnggaran: 'normal' | 'ambang_50' | 'ambang_75' | 'ambang_90' | 'terlampaui' = 'normal';
  if (pengeluaranSampaiSaatIniRp >= anggaranBulananRp) {
    statusAmbangAnggaran = 'terlampaui';
  } else if (persentaseAnggaranTerpakai >= 90) {
    statusAmbangAnggaran = 'ambang_90';
  } else if (persentaseAnggaranTerpakai >= 75) {
    statusAmbangAnggaran = 'ambang_75';
  } else if (persentaseAnggaranTerpakai >= 50 && hariKe <= 15) {
    statusAmbangAnggaran = 'ambang_50';
  }

  // Aturan 3: Saran penghematan terurut berdasarkan rupiah yang bisa dihemat untuk MBR
  const daftarSaran: SaranHemat[] = [
    {
      judul: 'Cabut Colokan Charger & Dispenser Malam',
      potensiHematRupiahPerBulan: 28000,
      kategori: 'mudah_tanpa_biaya',
      deskripsi: 'Mematikan pemanas dispenser dan mencabut charger di malam hari mengurangi beban standby ~25W.',
    },
    {
      judul: 'Optimalkan Ventilasi & Cahaya Alami Siang',
      potensiHematRupiahPerBulan: 19000,
      kategori: 'mudah_tanpa_biaya',
      deskripsi: 'Buka gorden jendela kamar depan di siang hari agar lampu 15W tidak perlu dinyalakan.',
    },
    {
      judul: 'Periksa & Bersihkan Karet Pintu Kulkas',
      potensiHematRupiahPerBulan: 35000,
      kategori: 'biaya_rendah_mbr',
      deskripsi: 'Karet pintu kulkas yang rapat mencegah kompresor bekerja non-stop.',
    },
    {
      judul: 'Atur Termostat Kulkas ke Suhu Sedang',
      potensiHematRupiahPerBulan: 15000,
      kategori: 'mudah_tanpa_biaya',
      deskripsi: 'Menggeser tombol termostat kulkas dari posisi maksimum ke posisi normal 3-4.',
    },
  ];

  // Urutkan dari potensi rupiah terbesar (Aturan 3)
  daftarSaran.sort((a, b) => b.potensiHematRupiahPerBulan - a.potensiHematRupiahPerBulan);

  // Aturan 5: Untuk mode prabayar, hitung hari tersisa
  let hariTersisaPrabayar: number | undefined;
  if (isPrabayar && sisaSaldoKwh !== undefined) {
    const rataKwhHarian = (rataRataHarianKerjaKwh * 5 + rataRataHarianAkhirPekanKwh * 2) / 7;
    hariTersisaPrabayar = rataKwhHarian > 0 ? Math.round((sisaSaldoKwh / rataKwhHarian) * 10) / 10 : 0;
  }

  return {
    hariKe,
    totalHariDalamBulan,
    pengeluaranSampaiSaatIniRupiah: pengeluaranSampaiSaatIniRp,
    anggaranBulananRupiah: anggaranBulananRp,
    persentaseAnggaranTerpakai,
    statusAmbangAnggaran,
    proyeksiAkhirBulan: {
      minRupiah: proyeksiMin,
      medianRupiah: proyeksiMedian,
      maksRupiah: proyeksiMaks,
    },
    hariTersisaPrabayar,
    saranPenghematanTerurut: daftarSaran,
  };
}

// ============================================================================
// F074: TOKEN PRABAYAR & PERINGATAN HABIS
// ============================================================================

export type TingkatPeringatanToken = 'aman' | 'waspada_3_hari' | 'siaga_1_hari' | 'darurat_6_jam';

export interface RiwayatToken {
  tanggal: string; // ISO date
  rupiah: number;
  kwhDapat: number;
  nomorToken?: string;
}

export interface HasilEvaluasiToken {
  sisaKwh: number;
  rataRataKonsumsiKwhHarian: number;
  hariTersisa: {
    min: number;
    median: number;
    maks: number;
  };
  jamTersisaMedian: number;
  tingkatPeringatan: TingkatPeringatanToken;
  aktifkanModeHematBateraiProaktif: boolean; // Aturan 2: saat sisa < 1 hari (F010 L3)
  pesanPeringatan: string;
  disclaimer: string; // Aturan 5: tanpa klaim baca meter PLN
}

/**
 * Mengevaluasi sisa token listrik prabayar (F074).
 * Peringatan berjenjang: 3 hari, 1 hari, dan 6 jam.
 * Mengaktifkan mode hemat baterai (F010 L3) secara proaktif saat sisa < 1 hari.
 */
export function evaluasiTokenPrabayar(params: {
  sisaKwh: number;
  konsumsi7HariKwh: number[]; // Riwayat konsumsi 7 hari terakhir
  riwayatPembelian?: RiwayatToken[];
}): HasilEvaluasiToken {
  const { sisaKwh, konsumsi7HariKwh } = params;

  // Hitung rata-rata konsumsi harian dari 7 hari terakhir (Aturan 3)
  const sumKwh = konsumsi7HariKwh.reduce((acc, v) => acc + v, 0);
  const rataKwh = konsumsi7HariKwh.length > 0 ? sumKwh / konsumsi7HariKwh.length : 3.5; // default wajar 3.5 kWh/hari

  const hariMedian = rataKwh > 0 ? Math.round((sisaKwh / rataKwh) * 10) / 10 : 0;
  const hariMin = rataKwh > 0 ? Math.round((sisaKwh / (rataKwh * 1.2)) * 10) / 10 : 0; // konsumsi tinggi
  const hariMaks = rataKwh > 0 ? Math.round((sisaKwh / (rataKwh * 0.85)) * 10) / 10 : 0; // konsumsi hemat
  const jamMedian = Math.round(hariMedian * 24 * 10) / 10;

  // Aturan 1: Peringatan berjenjang pada 3 hari, 1 hari, dan 6 jam
  let tingkatPeringatan: TingkatPeringatanToken = 'aman';
  let pesanPeringatan = `Sisa token ${sisaKwh} kWh mencukupi untuk sekitar ${hariMedian} hari.`;
  let aktifkanModeHematBateraiProaktif = false;

  if (jamMedian <= 6.0) {
    tingkatPeringatan = 'darurat_6_jam';
    pesanPeringatan = `DARURAT LISTRIK: Token tersisa ${sisaKwh} kWh (< 6 jam)! Isi token segera untuk mencegah pemadaman listrik.`;
    aktifkanModeHematBateraiProaktif = true;
  } else if (hariMedian <= 1.0) {
    tingkatPeringatan = 'siaga_1_hari';
    pesanPeringatan = `PERINGATAN: Token tersisa ${sisaKwh} kWh (< 24 jam). Sistem memindahkan sensor ke mode hemat baterai (F010 L3) secara proaktif.`;
    aktifkanModeHematBateraiProaktif = true; // Aturan 2
  } else if (hariMedian <= 3.0) {
    tingkatPeringatan = 'waspada_3_hari';
    pesanPeringatan = `Waspada: Token listrik tersisa ${sisaKwh} kWh (sekitar ${hariMedian} hari). Siapkan pembelian token.`;
  }

  // Aturan 5: Disclaimer kejujuran metrik
  const disclaimer =
    'Estimasi sisa kWh dihitung dari pengukuran sensor arus mandiri dan input token penghuni; bukan pembacaan langsung dari meteran resmi PLN.';

  return {
    sisaKwh,
    rataRataKonsumsiKwhHarian: Math.round(rataKwh * 100) / 100,
    hariTersisa: {
      min: hariMin,
      median: hariMedian,
      maks: hariMaks,
    },
    jamTersisaMedian: jamMedian,
    tingkatPeringatan,
    aktifkanModeHematBateraiProaktif,
    pesanPeringatan,
    disclaimer,
  };
}
