/**
 * F010 - Offline-First & Degradasi Berjenjang.
 *
 * Mengatur ketahanan sistem keselamatan saat koneksi internet atau suplai PLN padam.
 * Sesuai prinsip: "Kebocoran gas sering terjadi saat atau setelah listrik mati.
 * Sistem keselamatan yang butuh internet untuk membunyikan alarm adalah sistem yang
 * gagal tepat pada saat dibutuhkan."
 *
 * Tingkat degradasi:
 * - L0 Normal: Internet + PLN aktif (semua fitur operasional).
 * - L1 Tanpa Internet: WiFi mati, PLN aktif (alarm lokal, buzzer, pemutusan daya, buffering telemetri).
 * - L2 Tanpa PLN: Listrik mati, baterai cadangan aktif (deteksi gas, buzzer, logging lokal, hemat daya).
 * - L3 Baterai Kritis: Baterai < 10% (hanya deteksi gas + buzzer, interval kirim diperpanjang).
 *
 * Aturan F010:
 * 1. Keputusan keselamatan dibuat mandiri di perangkat (edge), bukan di server.
 * 2. Buzzer lokal tidak pernah menunggu konfirmasi server.
 * 3. Telemetri saat offline di-buffer minimal 6 jam, dikirim ulang dengan timestamp asli.
 * 4. Baterai cadangan menyangga minimal 4 jam pada kondisi L2.
 * 5. Periode offline ditandai sebagai celah data (gap), bukan nilai nol.
 */
import type { Metrik, MutuData, TingkatDegradasi } from './protokol.ts';

export interface KondisiDayaDanJaringan {
  adaInternet: boolean;
  adaPln: boolean;
  persenBaterai: number; // 0..100
}

export interface ItemBufferTelemetri {
  ts: number;
  metrik: Metrik;
  nilai: number;
  mutu: MutuData;
}

export interface KeputusanLokalPerangkat {
  tingkatDegradasi: TingkatDegradasi;
  buzzerLokalAktif: boolean;
  relayPutusAktif: boolean;
  butuhJaringan: boolean;
  intervalDetik: number;
  alasan: string;
}

export interface CelahData {
  awalTs: number;
  akhirTs: number;
  durasiDetik: number;
  teridentifikasi: boolean;
}

/** Ambang batas kritis gas LPG untuk pemicu buzzer lokal mandiri tanpa jaringan. */
export const AMBANG_LOKAL_GAS_LPG_PPM = 400;

/** Kapasitas buffer telemetri lokal: 6 jam pada interval 5 detik = 4320 sampel. */
export const KAPASITAS_MAKSIMAL_BUFFER = 4320;

/**
 * Menentukan tingkat degradasi sistem berdasarkan kondisi suplai PLN, WiFi, dan baterai.
 */
export function hitungTingkatDegradasi(k: KondisiDayaDanJaringan): TingkatDegradasi {
  if (!k.adaPln) {
    if (k.persenBaterai <= 10) return 'L3';
    return 'L2';
  }
  if (!k.adaInternet) return 'L1';
  return 'L0';
}

/**
 * F010 Aturan 1 & 2: Evaluasi keselamatan mandiri langsung di tingkat perangkat (edge).
 * Buzzer berbunyi seketika jika gas melampaui ambang batas tanpa menunggu server.
 */
export function evaluasiLokalPerangkat(
  kondisi: KondisiDayaDanJaringan,
  bacaan: { gasLpgPpm?: number; suhuC?: number },
): KeputusanLokalPerangkat {
  const tingkat = hitungTingkatDegradasi(kondisi);
  const gasKritis = (bacaan.gasLpgPpm ?? 0) >= AMBANG_LOKAL_GAS_LPG_PPM;
  const suhuKebakaran = (bacaan.suhuC ?? 0) >= 55;

  const bahaya = gasKritis || suhuKebakaran;

  // Pada L3 (baterai kritis), interval diperpanjang untuk menghemat daya
  const intervalDetik = tingkat === 'L3' ? 30 : tingkat === 'L2' ? 10 : 2;

  // Buzzer lokal selalu menyala saat bahaya terdeteksi, pada tingkat L0, L1, L2, maupun L3!
  const buzzerLokalAktif = bahaya;
  // Relay pemutus daya aktif saat gas kritis jika masih ada daya (L0 atau L1)
  const relayPutusAktif = gasKritis && kondisi.adaPln;

  let alasan = 'Operasi normal.';
  if (tingkat === 'L1') {
    alasan = 'Jaringan WiFi terputus. Mode otonom L1 aktif; alarm & proteksi lokal tetap siaga.';
  } else if (tingkat === 'L2') {
    alasan = `PLN padam. Menggunakan baterai cadangan (${kondisi.persenBaterai}%). Mode hemat daya L2 aktif.`;
  } else if (tingkat === 'L3') {
    alasan = `Baterai kritis (${kondisi.persenBaterai}%). Hanya deteksi gas dan buzzer darurat yang aktif.`;
  }

  if (bahaya) {
    alasan += ` BAHAYA TERDETEKSI: Buzzer berbunyi lokal tanpa menunggu server (F010 aturan 2).`;
  }

  return {
    tingkatDegradasi: tingkat,
    buzzerLokalAktif,
    relayPutusAktif,
    butuhJaringan: false, // F010: Keputusan dibuat di perangkat
    intervalDetik,
    alasan,
  };
}

/**
 * F010 Aturan 3: Ring buffer telemetri lokal saat koneksi internet terputus.
 */
export class BufferTelemetriLokal {
  private buffer: ItemBufferTelemetri[] = [];
  private readonly kapasitas: number;

  constructor(kapasitas = KAPASITAS_MAKSIMAL_BUFFER) {
    this.kapasitas = kapasitas;
  }

  simpan(item: ItemBufferTelemetri): void {
    if (this.buffer.length >= this.kapasitas) {
      // Buang sampel tertua jika buffer penuh (FIFO)
      this.buffer.shift();
    }
    this.buffer.push(item);
  }

  panjang(): number {
    return this.buffer.length;
  }

  /**
   * Mengambil seluruh data buffer untuk dikirim ke server saat online kembali.
   * Menjaga timestamp asli tanpa memodifikasi waktu kejadian.
   */
  kuras(): ItemBufferTelemetri[] {
    const hasil = [...this.buffer];
    this.buffer = [];
    return hasil;
  }
}

/**
 * F010 Aturan 5: Mendeteksi apakah terdapat celah data (gap) antara dua titik waktu telemetri.
 * Membedakan antara periode ketiadaan data (offline) vs sensor yang membaca nilai nol.
 */
export function deteksiCelahData(
  tsSebelumnya: number,
  tsSekarang: number,
  ambangCelahDetik = 15,
): CelahData | null {
  const selisihDetik = (tsSekarang - tsSebelumnya) / 1000;
  if (selisihDetik > ambangCelahDetik) {
    return {
      awalTs: tsSebelumnya,
      akhirTs: tsSekarang,
      durasiDetik: selisihDetik,
      teridentifikasi: true,
    };
  }
  return null;
}
