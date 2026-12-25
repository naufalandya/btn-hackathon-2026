/**
 * F123 - Fallback & Ketahanan Demo.
 *
 * Pameran 3 hari, puluhan demo, venue penuh sinyal. Sesuatu **akan** gagal.
 * Pertanyaannya bukan apakah, tapi apakah jawabannya sudah ada.
 *
 * ATURAN 1 YANG MENGUBAH SELURUH RANCANGAN:
 * **tingkat 1 adalah DEFAULT, bukan fallback.** Jangan pernah merancang demo
 * yang bergantung WiFi venue. Itu sebabnya hub jalan di browser (K015) dan
 * kamus intent ada di perangkat (F102) -- bukan karena lebih mudah, tapi
 * karena WiFi venue tidak boleh ada di jalur kritis sejak awal.
 *
 * ATURAN 2, YANG PALING MUDAH DILANGGAR SAAT PANIK:
 * pada tingkat 3 (seluruh hardware mati), **katakan apa adanya**. Kejujuran di
 * sini menyelamatkan kredibilitas; menyamarkannya akan menghancurkannya. Itu
 * sebabnya `KALIMAT_TINGKAT_3` ditulis di kode dan ikut tercetak di skrip --
 * supaya tidak perlu dikarang di depan juri dengan tangan gemetar.
 */

export type TingkatFallback = 1 | 2 | 3 | 4 | 5 | 6;

export interface Fallback {
  tingkat: TingkatFallback;
  kegagalan: string;
  tindakan: string;
  /** Apakah pemulihannya butuh barang fisik yang harus dibawa. */
  butuhBarang: boolean;
  /** Bisa dibuktikan sekarang lewat software, tanpa menunggu hardware. */
  bisaDiujiSekarang: boolean;
}

export const TINGKAT_FALLBACK: readonly Fallback[] = [
  {
    tingkat: 1,
    kegagalan: 'WiFi venue mati atau penuh',
    tindakan:
      'Tidak ada yang perlu dilakukan. Twin, chatbot, dan 8 intent kritis jalan ' +
      'penuh tanpa jaringan sejak awal -- WiFi venue memang tidak dipakai.',
    butuhBarang: false,
    bisaDiujiSekarang: true,
  },
  {
    tingkat: 2,
    kegagalan: 'ESP32 utama mati',
    tindakan:
      'Tukar dengan unit kedua yang sudah di-flash. Target di bawah 30 detik. ' +
      'Registry menerimanya lewat metode yang sama, tanpa konfigurasi ulang.',
    butuhBarang: true,
    bisaDiujiSekarang: false,
  },
  {
    tingkat: 3,
    kegagalan: 'Seluruh hardware mati',
    tindakan:
      'Jalankan node simulasi penuh. Twin tetap jalan, seluruh badge jadi biru. ' +
      'Katakan apa adanya -- lihat KALIMAT_TINGKAT_3.',
    butuhBarang: false,
    bisaDiujiSekarang: true,
  },
  {
    tingkat: 4,
    kegagalan: 'LLM tidak merespons',
    tindakan:
      'Tidak ada yang perlu dilakukan. Delapan intent demo-kritis dicocokkan di ' +
      'perangkat dan tidak pernah memanggil model (F102 aturan 2).',
    butuhBarang: false,
    bisaDiujiSekarang: true,
  },
  {
    tingkat: 5,
    kegagalan: 'Laptop crash',
    tindakan:
      'Laptop kedua, atau putar video rekaman demo live. Video wajib menampilkan ' +
      'servo bergerak -- itu bagian yang tidak bisa disimulasikan di layar.',
    butuhBarang: true,
    bisaDiujiSekarang: false,
  },
  {
    tingkat: 6,
    kegagalan: 'Listrik booth mati',
    tindakan: 'Laptop baterai + ESP32 baterai + powerbank. Twin tidak butuh daya lain.',
    butuhBarang: true,
    bisaDiujiSekarang: false,
  },
];

/**
 * Kalimat untuk tingkat 3, dihafalkan sebelum hari pameran.
 *
 * Ditulis di sini, bukan diserahkan ke improvisasi, karena saat hardware mati
 * di depan juri adalah saat paling buruk untuk menyusun kalimat. Dan
 * menyamarkan kegagalan di momen itu justru yang paling cepat menghancurkan
 * kredibilitas -- padahal paritas protokolnya memang benar.
 */
export const KALIMAT_TINGKAT_3 =
  'Kotak perangkat kami sedang bermasalah, jadi ini mode simulasi penuh. ' +
  'Semua badge biru, dan itu memang yang seharusnya Anda lihat. Yang penting: ' +
  'node simulasi adalah klien protokol yang sama dengan ESP32 -- mendaftar, ' +
  'mengirim telemetri, menerima perintah, membalas ack. Tidak ada satu baris ' +
  'kode pun yang berbeda di jalur ini antara simulasi dan perangkat nyata, ' +
  'dan itu bisa Anda periksa di test paritasnya.';

export interface CeklisTas {
  barang: string;
  /** `kritis` berarti demo tidak bisa jalan tanpa ini. */
  tingkat: 'kritis' | 'penting' | 'berguna';
  /** Fallback tingkat berapa yang bergantung pada barang ini. */
  untukTingkat: readonly TingkatFallback[];
}

export const CEKLIS_TAS: readonly CeklisTas[] = [
  { barang: 'Laptop utama + charger', tingkat: 'kritis', untukTingkat: [1, 3, 4] },
  { barang: 'Laptop kedua atau tablet (minimal untuk memutar video)', tingkat: 'kritis', untukTingkat: [5] },
  { barang: 'ESP32 kedua SUDAH DI-FLASH', tingkat: 'kritis', untukTingkat: [2] },
  { barang: 'Kotak demo + komponen cadangan (servo, sensor gas, kabel)', tingkat: 'kritis', untukTingkat: [2] },
  { barang: 'Video rekaman demo live, di laptop DAN di HP', tingkat: 'kritis', untukTingkat: [5] },
  { barang: 'Skrip demo tercetak (npm run skrip)', tingkat: 'kritis', untukTingkat: [1, 2, 3, 4, 5, 6] },
  { barang: 'Powerbank terisi penuh (2 buah)', tingkat: 'penting', untukTingkat: [6] },
  { barang: 'Kabel USB data cadangan (3 buah, bukan hanya charge)', tingkat: 'penting', untukTingkat: [2] },
  { barang: 'Hotspot HP + kuota', tingkat: 'penting', untukTingkat: [5] },
  { barang: 'Pemantik gas (tidak dinyalakan) + cadangan', tingkat: 'penting', untukTingkat: [2] },
  { barang: 'Deck tercetak, untuk jika semuanya gagal', tingkat: 'penting', untukTingkat: [5, 6] },
  { barang: 'Obeng kecil, lakban, kabel tie', tingkat: 'berguna', untukTingkat: [2] },
];

/**
 * Tingkat fallback yang bisa dibuktikan SEKARANG, tanpa menunggu hardware.
 *
 * Aturan 5: fallback yang belum diuji bukan fallback. Daftar ini yang
 * menentukan mana yang sudah punya test, dan mana yang masih janji.
 */
export function fallbackBisaDiuji(): Fallback[] {
  return TINGKAT_FALLBACK.filter((f) => f.bisaDiujiSekarang);
}

export function fallbackMenungguBarang(): Fallback[] {
  return TINGKAT_FALLBACK.filter((f) => f.butuhBarang);
}
