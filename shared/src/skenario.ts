/**
 * F111 - Mesin Skenario Anomali (tipe), F112 - Pustaka Skenario (bentuk data).
 *
 * Kita tidak bisa membakar rumah atau membocorkan gas sungguhan di pameran.
 * Mesin skenario yang membuat seluruh spektrum bahaya bisa diperagakan.
 *
 * Aturan 3 yang paling berharga: field `harapan` dipakai sebagai PENGUJIAN
 * OTOMATIS. Skenario yang tidak memicu hasil yang diharapkan = test gagal.
 * Itu mengubah pustaka demo menjadi suite tes regresi.
 */
import type { Metrik } from './protokol.ts';
import type { ModeRumah } from './keamanan.ts';

export interface LangkahSkenario {
  /** Detik relatif dari awal skenario. */
  t: number;
  /** Slot tujuan suntikan. Mesin mencari node yang menghuni slot ini. */
  slotId: string;
  metrik: Metrik;
  nilai: number;
}

/**
 * Harapan yang bisa diperiksa program, bukan kalimat bebas.
 * Kalau harapan hanya string, tidak ada yang benar-benar diuji.
 */
export type Harapan =
  | { jenis: 'bahaya'; jenisBahaya: 'gas' | 'kebakaran'; tingkat: 'waspada' | 'bahaya' | 'kritis' }
  | { jenis: 'eskalasi'; tingkatEskalasi: number }
  | { jenis: 'mitigasi'; aksi: 'set_relay' | 'buzzer'; nilai: string }
  | { jenis: 'tanpa_alarm' }
  | { jenis: 'temuan_data'; kode: string }
  /**
   * F026: lokalisasi harus MEMUAT segmen yang benar-benar diganggu, dan
   * rentangnya tidak boleh lebih lebar dari `maksRentangM`. Dua sisi ini
   * sengaja diuji bersama: rentang yang selalu "seluruh sirkuit" memang tidak
   * pernah salah, tapi juga tidak berguna bagi tukang.
   */
  | { jenis: 'lokalisasi'; memuatSegmen: string; maksRentangM: number }
  | { jenis: 'pola_listrik'; pola: string }
  | { jenis: 'intrusi'; tingkat: 'waspada' | 'alarm'; keyakinan?: 'rendah' | 'sedang' | 'tinggi' };

/**
 * F026: kunci jawaban untuk skenario gangguan segmen.
 *
 * Skenario menyatakan segmen mana yang SEBENARNYA diganggu, lalu lokalisasi
 * diuji terhadap pernyataan itu. Tanpa kunci jawaban, benar atau tidaknya
 * lokalisasi hanya bisa dinilai mata, dan itu tidak bertahan sampai hari
 * pameran.
 *
 * `bebanTerganggu` dan `bebanNormal` adalah LAPORAN PENGHUNI yang disimulasikan
 * -- rumah subsidi tidak punya sensor per titik beban. Itu sebabnya bukti dari
 * sini bertanda `simulasi` dan di UI tetap biru (F026 aturan 5).
 */
export interface GangguanSegmen {
  sirkuitId: string;
  /** Segmen yang benar-benar diganggu. Tidak pernah diberikan ke lokalisasi. */
  segmenId: string;
  bebanTerganggu: readonly string[];
  bebanNormal: readonly string[];
}

export type KategoriSkenario =
  | 'gas' | 'listrik' | 'kebakaran' | 'intrusi' | 'air' | 'termal'
  | 'sanitasi' | 'sensor' | 'offline' | 'energi';

export interface Skenario {
  skenarioId: string;
  nama: string;
  kategori: KategoriSkenario;
  /** Dasar nyata yang bisa dirujuk ke referensi/angka-validasi.md (F112 aturan 1). */
  dasarNyata: string;
  /** Skenario yang wajib siap sebelum Live Pitching 11 Des. */
  utama: boolean;
  /** Hotkey mode pameran (F122). */
  hotkey?: string;
  /** F044: mode rumah yang diset saat skenario dimulai. */
  modeRumah?: ModeRumah;
  langkah: readonly LangkahSkenario[];
  harapan: readonly Harapan[];
  /** F026: hanya untuk skenario gangguan segmen kabel. */
  gangguanSegmen?: GangguanSegmen;
}

export function durasiSkenario(s: Skenario): number {
  return s.langkah.reduce((m, l) => Math.max(m, l.t), 0);
}

export function skenarioUtama(pustaka: readonly Skenario[]): Skenario[] {
  return pustaka.filter((s) => s.utama);
}

export function skenarioPerKategori(
  pustaka: readonly Skenario[],
): Map<KategoriSkenario, Skenario[]> {
  const peta = new Map<KategoriSkenario, Skenario[]>();
  for (const s of pustaka) {
    const ada = peta.get(s.kategori) ?? [];
    ada.push(s);
    peta.set(s.kategori, ada);
  }
  return peta;
}
