/**
 * F122 - Hotkey Mode Pameran.
 *
 * Aturan 1: SEMUA aksi demo punya hotkey. Jangan pernah mencari menu di depan
 * juri. Di booth kamu mengulang demo puluhan kali selama 3 hari, sering
 * sambil bicara, dengan satu tangan.
 *
 * KENAPA TABEL INI ADA DI SHARED DAN BUKAN DI DALAM KOMPONEN REACT:
 * supaya bentrokannya bisa DIUJI. Hotkey skenario (F112) dan hotkey aksi
 * demo hidup di dua berkas berbeda, dan satu tombol yang dipakai keduanya
 * akan menjalankan dua hal sekaligus tanpa pesan error apa pun. Itu bug yang
 * baru terasa di depan juri, dan satu-satunya penjaganya adalah test.
 */

export type AksiDemo =
  | 'toggle_dollhouse'
  | 'preset_keselamatan'
  | 'preset_kelistrikan'
  | 'preset_kelayakhunian'
  | 'skenario_korsleting'
  | 'portofolio'
  | 'isi_riwayat'
  | 'mode_pameran'
  | 'reset_demo'
  | 'toggle_mode_jalur';

export interface IkatanHotkey {
  aksi: AksiDemo;
  /** `KeyboardEvent.code`, bukan `key`: tidak terpengaruh layout papan tik. */
  code: string;
  /** Label tombol di UI. */
  label: string;
  keterangan: string;
  /** Urutan kemunculan di skrip demo 90 detik. `null` = di luar skrip. */
  detikSkrip: number | null;
}

/**
 * Ikatan hotkey. Urutan angka mengikuti skrip demo 90 detik di spec F122,
 * jadi jari bergerak dari kiri ke kanan mengikuti cerita.
 */
export const HOTKEY_DEMO: readonly IkatanHotkey[] = [
  {
    aksi: 'toggle_dollhouse', code: 'Digit0', label: '0',
    keterangan: 'Dollhouse / first-person', detikSkrip: 0,
  },
  {
    aksi: 'preset_keselamatan', code: 'Digit1', label: '1',
    keterangan: 'Layer keselamatan', detikSkrip: 40,
  },
  {
    aksi: 'preset_kelistrikan', code: 'Digit2', label: '2',
    keterangan: 'Overlay kabel as-built', detikSkrip: 10,
  },
  {
    aksi: 'preset_kelayakhunian', code: 'Digit3', label: '3',
    keterangan: 'Layer termal dan udara', detikSkrip: null,
  },
  {
    aksi: 'skenario_korsleting', code: 'Digit4', label: '4',
    keterangan: 'Skenario korsleting + lokalisasi segmen', detikSkrip: 60,
  },
  {
    aksi: 'portofolio', code: 'Digit9', label: '9',
    keterangan: 'Portofolio 500 unit', detikSkrip: 75,
  },
  {
    aksi: 'isi_riwayat', code: 'KeyH', label: 'H',
    keterangan: 'Bangkitkan riwayat 24 jam (simulasi)', detikSkrip: null,
  },
  {
    // `KeyX`, bukan `KeyP`: P sudah dipakai skenario lonjakan sesaat, dan
    // satu tombol untuk dua aksi akan menjalankan keduanya tanpa error.
    aksi: 'mode_pameran', code: 'KeyX', label: 'X',
    keterangan: 'Mode pameran (teks diperbesar)', detikSkrip: null,
  },
  {
    aksi: 'reset_demo', code: 'KeyR', label: 'R',
    keterangan: 'Reset demo ke state bersih (< 3 detik)', detikSkrip: null,
  },
  {
    // F128: dinding/lantai/plafon jadi tembus pandang supaya jalur kabel dan
    // pipa yang sudah digambar F022/F063 benar-benar terlihat, bukan
    // terkubur di dalam mesh dinding yang solid.
    aksi: 'toggle_mode_jalur', code: 'KeyJ', label: 'J',
    keterangan: 'Mode jalur instalasi (dinding tembus pandang)', detikSkrip: 20,
  },
];

/** Aksi untuk satu `KeyboardEvent.code`, atau null. */
export function aksiUntukKode(code: string): AksiDemo | null {
  return HOTKEY_DEMO.find((h) => h.code === code)?.aksi ?? null;
}

/**
 * Skrip demo 90 detik, urut waktu. Aturan 5: skrip ditempel fisik di meja
 * booth. Fungsi ini yang mencetaknya, supaya kertas di meja dan kode tidak
 * pernah berbeda isi.
 */
export function skripDemo(): IkatanHotkey[] {
  return HOTKEY_DEMO
    .filter((h) => h.detikSkrip !== null)
    .sort((a, b) => a.detikSkrip! - b.detikSkrip!);
}
