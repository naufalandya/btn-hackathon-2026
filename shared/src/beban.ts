/**
 * F023 - Pemantauan Beban per Sirkuit, dan baseline F024.
 *
 * ATURAN 1 ADALAH YANG PALING SERING DISALAHPAHAMI:
 * persentase beban dihitung terhadap **MCB SIRKUIT**, bukan terhadap daya
 * terpasang rumah. Yang membakar kabel adalah beban per sirkuit. Rumah 1300 VA
 * yang total bebannya 900 VA terdengar aman, padahal kalau 800 VA di antaranya
 * menumpuk di satu sirkuit 6A, sirkuit itu sudah lewat batas.
 *
 * BATAS PENGUKURAN YANG HARUS DIAKUI, SAMA SEPERTI DI F026:
 * template `tipe36-v1` punya SATU slot berkapabilitas `listrik`, di panel.
 * Satu titik ukur mengukur SELURUH RUMAH. Jadi ada dua hal berbeda di file
 * ini, dan keduanya tidak boleh tertukar:
 *
 *   `bebanNominalSirkuit`  -> dari AS-BUILT. Tersedia untuk 500 unit tanpa
 *                             satu sensor pun. Menjawab: apakah beban yang
 *                             TERPASANG di sirkuit ini sudah dekat MCB-nya,
 *                             bahkan sebelum ada yang ditancapkan.
 *   `tingkatBebanTerukur`  -> dari SENSOR. Sekarang hanya tingkat rumah,
 *                             karena titik ukurnya satu. Akan jadi per sirkuit
 *                             begitu slot PZEM per sirkuit dideklarasikan.
 *
 * Mencampur keduanya akan menghasilkan klaim "beban sirkuit dapur 91%" dari
 * sensor yang sebenarnya mengukur seluruh rumah.
 */
import { arusDariVA, periksaMcbVsKabel } from './kha.ts';
import type { Sirkuit } from './schema.ts';
import type { ModeRumah } from './keamanan.ts';

/** F023 aturan 2: ambang peringatan terhadap MCB, dengan durasi wajib. */
export const AMBANG_KUNING = 0.8;
export const DURASI_KUNING_DETIK = 60;
export const AMBANG_MERAH = 0.95;
export const DURASI_MERAH_DETIK = 30;

/**
 * F023 aturan 3: tegangan di bawah 190 V ditandai.
 *
 * Bukan soal lampu meredup. Tegangan rendah membuat motor (pompa, kulkas,
 * kipas) menarik ARUS LEBIH BESAR untuk daya yang sama, dan itu penyebab
 * panas berlebih yang paling sering tidak disadari penghuni.
 */
export const AMBANG_TEGANGAN_RENDAH_V = 190;

/** Tegangan nominal jaringan satu fasa Indonesia. */
export const TEGANGAN_NOMINAL_V = 220;

export type TingkatBeban = 'normal' | 'kuning' | 'merah';

export interface BebanNominal {
  sirkuitId: string;
  nama: string;
  /** Jumlah VA seluruh titik beban terpasang, dari as-built. */
  vaNominal: number;
  arusNominalA: number;
  mcbAmpere: number;
  /** Rasio arus nominal terhadap MCB. Bisa melebihi 1. */
  rasioMcb: number;
  /**
   * Tingkat dari data saja, TANPA durasi -- karena ini bukan pengukuran
   * sesaat melainkan beban yang memang terpasang permanen.
   */
  tingkat: TingkatBeban;
  /** E01: kesesuaian MCB terhadap kabel. Temuan terpisah dari beban. */
  kesesuaianMcb: string;
  catatan: string | null;
}

/**
 * Beban terpasang per sirkuit, murni dari as-built.
 *
 * Inilah pemeriksaan beban yang tersedia untuk 500 unit sejak hari pertama.
 * Tidak butuh sensor, tidak butuh baseline, tidak butuh menunggu.
 */
export function bebanNominalSirkuit(c: Sirkuit): BebanNominal {
  const vaNominal = c.titikBeban.reduce((s, t) => s + t.vaNominal, 0);
  const arusNominalA = arusDariVA(vaNominal, TEGANGAN_NOMINAL_V);
  const rasioMcb = c.mcbAmpere > 0 ? arusNominalA / c.mcbAmpere : 0;
  const e01 = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2);

  const tingkat: TingkatBeban =
    rasioMcb >= AMBANG_MERAH ? 'merah' : rasioMcb >= AMBANG_KUNING ? 'kuning' : 'normal';

  const persen = Math.round(rasioMcb * 100);
  const catatan = tingkat === 'normal'
    ? null
    : `Beban terpasang ${persen}% dari MCB ${c.mcbAmpere}A, sebelum ada alat ` +
      'tambahan ditancapkan penghuni.';

  return {
    sirkuitId: c.id, nama: c.nama, vaNominal,
    arusNominalA: Number(arusNominalA.toFixed(2)),
    mcbAmpere: c.mcbAmpere, rasioMcb, tingkat,
    kesesuaianMcb: e01.tingkat, catatan,
  };
}

export interface HasilBebanTerukur {
  tingkat: TingkatBeban;
  rasio: number;
  /** Berapa lama sudah di atas ambang yang berlaku, detik. */
  detikDiAtas: number;
  /**
   * Cakupan pengukuran, ikut sampai ke UI. `rumah` berarti angka ini TIDAK
   * boleh disebut sebagai beban satu sirkuit.
   */
  cakupan: 'rumah' | 'sirkuit';
  catatan: string;
}

/**
 * F023 aturan 2: ambang DENGAN DURASI.
 *
 * Tanpa durasi, lonjakan sesaat saat kulkas start akan menyalakan peringatan
 * merah setiap beberapa menit. Penghuni akan mencabut alatnya dalam seminggu
 * -- pelajaran yang sama dengan alarm kebakaran palsu di F032.
 */
export function tingkatBebanTerukur(
  arusA: number, batasA: number, detikDiAtasMerah: number, detikDiAtasKuning: number,
  cakupan: 'rumah' | 'sirkuit' = 'rumah',
): HasilBebanTerukur {
  const rasio = batasA > 0 ? arusA / batasA : 0;
  const persen = Math.round(rasio * 100);
  const sebutan = cakupan === 'rumah' ? 'seluruh rumah' : 'sirkuit ini';

  if (rasio >= AMBANG_MERAH && detikDiAtasMerah >= DURASI_MERAH_DETIK) {
    return {
      tingkat: 'merah', rasio, detikDiAtas: detikDiAtasMerah, cakupan,
      catatan: `Beban ${sebutan} ${persen}% dari batas, bertahan ` +
        `${Math.round(detikDiAtasMerah)} detik.`,
    };
  }
  if (rasio >= AMBANG_KUNING && detikDiAtasKuning >= DURASI_KUNING_DETIK) {
    return {
      tingkat: 'kuning', rasio, detikDiAtas: detikDiAtasKuning, cakupan,
      catatan: `Beban ${sebutan} ${persen}% dari batas, bertahan ` +
        `${Math.round(detikDiAtasKuning)} detik.`,
    };
  }
  return {
    tingkat: 'normal', rasio,
    detikDiAtas: rasio >= AMBANG_KUNING ? detikDiAtasKuning : 0,
    cakupan,
    catatan: `Beban ${sebutan} ${persen}% dari batas.`,
  };
}

/** Arus batas dari daya terpasang rumah (VA pada 220 V satu fasa). */
export function arusBatasRumah(dayaTerpasangVA: number): number {
  return arusDariVA(dayaTerpasangVA, TEGANGAN_NOMINAL_V);
}

export interface HasilTegangan {
  rendah: boolean;
  teganganV: number;
  /** Penjelasan penuh dengan sebab fisiknya. Dua kalimat. */
  catatan: string | null;
  /**
   * Satu kalimat, untuk chat yang dibatasi tiga kalimat (F101 aturan 5).
   * Sebab fisiknya tetap disebut, hanya lebih padat.
   */
  catatanRingkas: string | null;
}

export function periksaTegangan(teganganV: number): HasilTegangan {
  if (teganganV >= AMBANG_TEGANGAN_RENDAH_V) {
    return { rendah: false, teganganV, catatan: null, catatanRingkas: null };
  }
  return {
    rendah: true, teganganV,
    catatan:
      `Tegangan ${teganganV.toFixed(0)} V, di bawah ${AMBANG_TEGANGAN_RENDAH_V} V. ` +
      'Motor seperti pompa dan kulkas akan menarik arus lebih besar untuk daya ' +
      'yang sama, dan itu penyebab panas berlebih yang sering tidak disadari.',
    catatanRingkas:
      `Tegangan ${teganganV.toFixed(0)} V (di bawah ${AMBANG_TEGANGAN_RENDAH_V} V), ` +
      'jadi pompa dan kulkas menarik arus lebih besar dan ikut memanas.',
  };
}

// --- F024 baseline --------------------------------------------------------

/** F024 aturan 1: baseline butuh minimal 72 jam data sebelum deteksi aktif. */
export const MIN_JAM_BASELINE = 72;

export interface SampelBeban {
  ts: number;
  arusA: number;
  /** F023 aturan 5: `curiga` TIDAK masuk perhitungan baseline. */
  mutu: 'ok' | 'kalibrasi' | 'curiga';
}

export interface StatistikJam {
  rataA: number;
  /**
   * Simpangan baku DI DALAM jam itu sendiri, bukan simpangan seluruh hari.
   *
   * Ini pembedanya, dan memakai yang salah membuat seluruh deteksi tumpul --
   * lihat komentar di `periksaPenyimpangan`.
   */
  simpanganA: number;
  sampel: number;
}

export interface Baseline {
  /** `false` berarti jendelanya belum 72 jam -- hanya ambang statis berlaku. */
  siap: boolean;
  jamTerpantau: number;
  sampelDipakai: number;
  sampelDibuang: number;
  /** Statistik per jam dalam sehari, 24 keranjang. null = tak ada data. */
  perJam: readonly (StatistikJam | null)[];
  rataA: number;
  /** Simpangan seluruh jendela. Deskriptif saja -- JANGAN dipakai untuk z. */
  simpanganA: number;
}

/**
 * Batas bawah simpangan per jam.
 *
 * Jam yang sangat tenang bisa punya simpangan mendekati nol, dan tanpa batas
 * bawah ini selisih 0,05 A (sebatas resolusi sensor) akan menghasilkan z-skor
 * raksasa. Diambil yang lebih besar antara 5% rata-rata jam itu dan 0,05 A.
 */
export const MIN_SIMPANGAN_A = 0.05;
export const MIN_SIMPANGAN_RELATIF = 0.05;

function simpanganEfektif(j: StatistikJam): number {
  return Math.max(j.simpanganA, j.rataA * MIN_SIMPANGAN_RELATIF, MIN_SIMPANGAN_A);
}

export interface Penyimpangan {
  /** Berapa simpangan baku dari baseline jam itu. */
  zSkor: number;
  /** Keyakinan dalam kata, bukan angka (F105 aturan 1). */
  keyakinan: 'belum pasti' | 'mungkin' | 'kemungkinan besar';
  catatan: string;
}

/** Berapa simpangan baku sebelum satu bacaan disebut menyimpang. */
export const AMBANG_Z_PENYIMPANGAN = 3;

/**
 * Baseline beban per jam-dalam-sehari.
 *
 * Dikelompokkan per JAM, bukan satu rata-rata tunggal, karena rumah memang
 * punya pola: pagi pompa menyala, siang kosong, malam puncak. Rata-rata
 * tunggal akan menganggap puncak malam sebagai anomali setiap hari.
 *
 * F023 aturan 5 ditegakkan di sini: sampel `curiga` dibuang, dan JUMLAH YANG
 * DIBUANG dilaporkan. Baseline yang diam-diam dibangun dari separuh data
 * adalah baseline yang tidak bisa dipertanggungjawabkan.
 */
export function bangunBaseline(sampel: readonly SampelBeban[]): Baseline {
  const bersih = sampel.filter((s) => s.mutu !== 'curiga');
  const dibuang = sampel.length - bersih.length;

  const kosong: Baseline = {
    siap: false, jamTerpantau: 0, sampelDipakai: 0, sampelDibuang: dibuang,
    perJam: Array.from({ length: 24 }, () => null), rataA: 0, simpanganA: 0,
  };
  if (bersih.length === 0) return kosong;

  const urut = [...bersih].sort((a, b) => a.ts - b.ts);
  const jamTerpantau = (urut[urut.length - 1]!.ts - urut[0]!.ts) / 3_600_000;

  const keranjang: number[][] = Array.from({ length: 24 }, () => []);
  for (const s of urut) keranjang[new Date(s.ts).getUTCHours()]!.push(s.arusA);

  const perJam: (StatistikJam | null)[] = keranjang.map((k) => {
    if (k.length === 0) return null;
    const rata = k.reduce((a, b) => a + b, 0) / k.length;
    const varian = k.reduce((s2, n) => s2 + (n - rata) ** 2, 0) / k.length;
    return {
      rataA: Number(rata.toFixed(3)),
      simpanganA: Number(Math.sqrt(varian).toFixed(4)),
      sampel: k.length,
    };
  });

  const semua = urut.map((s) => s.arusA);
  const rataA = semua.reduce((a, b) => a + b, 0) / semua.length;
  const varians = semua.reduce((s, n) => s + (n - rataA) ** 2, 0) / semua.length;

  return {
    siap: jamTerpantau >= MIN_JAM_BASELINE,
    jamTerpantau,
    sampelDipakai: bersih.length,
    sampelDibuang: dibuang,
    perJam,
    rataA: Number(rataA.toFixed(3)),
    simpanganA: Number(Math.sqrt(varians).toFixed(3)),
  };
}

/**
 * Seberapa jauh satu bacaan menyimpang dari baseline JAM ITU.
 *
 * BUG YANG DIPERBAIKI DI SINI, DAN LAYAK DIINGAT: versi pertama memakai
 * simpangan baku SELURUH JENDELA sebagai pembagi. Itu membuat deteksinya
 * tumpul, karena simpangan seluruh jendela didominasi oleh pola hariannya
 * sendiri (1,0 A siang vs 3,2 A malam), bukan oleh derau di dalam satu jam.
 * Akibatnya arus 3,3 A pada tengah hari -- lebih dari tiga kali kebiasaan jam
 * itu -- lolos sebagai normal. Pembagi yang benar adalah simpangan di dalam
 * jam itu sendiri.
 *
 * Mengembalikan null bila baseline belum siap (F024 aturan 1) -- bukan angka
 * yang terlihat meyakinkan dari data 2 jam. Inilah lapisan yang tidak dimiliki
 * perangkat konsumen: rumah yang biasa menarik 300 W lalu jadi 320 W tidak
 * menarik, tapi rumah yang polanya BERUBAH BENTUK sedang memberi tanda.
 */
export function periksaPenyimpangan(
  b: Baseline, arusA: number, ts: number,
): Penyimpangan | null {
  if (!b.siap) return null;
  const jam = new Date(ts).getUTCHours();
  const acuan = b.perJam[jam];
  if (!acuan) return null;

  const zSkor = (arusA - acuan.rataA) / simpanganEfektif(acuan);
  if (Math.abs(zSkor) < AMBANG_Z_PENYIMPANGAN) return null;

  const keyakinan = Math.abs(zSkor) >= 5 ? 'kemungkinan besar'
    : Math.abs(zSkor) >= 4 ? 'mungkin'
    : 'belum pasti';

  const arah = zSkor > 0 ? 'lebih tinggi' : 'lebih rendah';
  return {
    zSkor: Number(zSkor.toFixed(2)),
    keyakinan,
    catatan:
      `Arus ${arusA.toFixed(2)} A, ${arah} dari kebiasaan rumah ini pada jam ` +
      `${String(jam).padStart(2, '0')} (biasanya ${acuan.rataA.toFixed(2)} A). ` +
      `${keyakinan} ada yang berubah.`,
  };
}

export interface HasilKonsumsiHantu {
  terdeteksi: boolean;
  arusA: number;
  mode: ModeRumah;
  keyakinan: 'rendah';
  narasi: string;
}

/** Ambang batas arus standby/bocor saat rumah kosong (Mode 'pergi' atau 'liburan'). */
export const AMBANG_ARUS_KONSUMSI_HANTU_A = 1.2;

/**
 * F024: pola konsumsi_hantu (beban > batas standby saat rumah ditinggal pergi/liburan).
 * F044: dipicu saat modeRumah === 'pergi' atau 'liburan'.
 * Keyakinan selalu 'rendah' (dugaan alat lupa dimatikan atau kebocoran arus).
 */
export function periksaKonsumsiHantu(arusA: number, mode: ModeRumah): HasilKonsumsiHantu | null {
  if (mode !== 'pergi' && mode !== 'liburan') return null;
  if (arusA < AMBANG_ARUS_KONSUMSI_HANTU_A) return null;

  return {
    terdeteksi: true,
    arusA: Number(arusA.toFixed(2)),
    mode,
    keyakinan: 'rendah',
    narasi:
      `Beban terukur ${arusA.toFixed(2)} A saat rumah dalam mode ${mode}. ` +
      'Dugaan alat listrik lupa dimatikan atau kebocoran arus.',
  };
}

/**
 * F025: Skala warna heatmap beban terhadap kapasitas MCB sirkuit.
 * Aturan 1: Berdasarkan beban relatif terhadap MCB, bukan watt absolut.
 * Aturan 2: Pelanggaran as-built selalu merah berkedip/merah pekat.
 */
export function warnaHeatmapBeban(rasioMcb: number, pelanggaranAsBuilt = false): string {
  if (pelanggaranAsBuilt) return '#e8453c'; // Pelanggaran as-built: merah bahaya
  if (rasioMcb < 0.5) return '#38bdf8';     // < 50%: biru (lapang)
  if (rasioMcb < 0.8) return '#22c55e';     // 50-79%: hijau (normal)
  if (rasioMcb < 0.95) return '#eab308';    // 80-94%: kuning (mendekati batas)
  return '#ef4444';                         // >= 95%: merah (berisiko)
}

/**
 * F025 aturan 4: Daftar peringkat sirkuit paling berisiko di unit ini,
 * diurutkan berdasarkan rasio beban terhadap MCB tertinggi.
 */
export function peringkatSirkuitBerisiko(sirkuitList: readonly Sirkuit[]): BebanNominal[] {
  return sirkuitList
    .map(bebanNominalSirkuit)
    .sort((a, b) => {
      // Prioritaskan pelanggaran struktural E01 terlebih dahulu
      if (a.kesesuaianMcb !== 'sesuai' && b.kesesuaianMcb === 'sesuai') return -1;
      if (b.kesesuaianMcb !== 'sesuai' && a.kesesuaianMcb === 'sesuai') return 1;
      return b.rasioMcb - a.rasioMcb;
    });
}

