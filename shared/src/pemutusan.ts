/**
 * F027 — Pemutusan Daya Terkendali.
 *
 * Mengatur keselamatan mitigasi dan isolasi sirkuit:
 * 1. Hanya per sirkuit, tidak pernah seluruh rumah.
 * 2. Sirkuit penerangan tidak boleh diputus otomatis dalam keadaan apa pun (evakuasi visual).
 * 3. Pemutusan otomatis hanya untuk bahaya gas pada sirkuit di ruangan yang sama.
 * 4. Pemutusan manual oleh penghuni selalu butuh konfirmasi eksplisit (F107).
 * 5. Pemulihan selalu manual. Sistem dilarang menyalakan ulang sendiri.
 * 6. Setiap pemutusan tercatat lengkap dalam audit trail (pemicu, waktu, sirkuit, aktor).
 */

import type { Sirkuit } from './schema.ts';
import type { Peran } from './pagar.ts';

export type StatusPemutusan = 'terhubung' | 'terputus';
export type AktorPemutusan = 'sistem_mitigasi' | 'penghuni' | 'tukang';
export type PemicuPemutusan = 'gas_kritis' | 'manual_penghuni' | 'manual_tukang';

export interface CatatanPemutusanSirkuit {
  id: string;
  ts: number;
  sirkuitId: string;
  namaSirkuit: string;
  aksi: 'putus' | 'pulihkan';
  pemicu: PemicuPemutusan;
  aktor: AktorPemutusan;
  alasan: string;
}

export interface HasilEvaluasiPemutusan {
  diizinkan: boolean;
  alasan: string;
}

/**
 * Aturan 1, 2, dan 3: Evaluasi pemutusan otomatis sirkuit listrik saat bahaya terdeteksi.
 */
export function evaluasiPemutusanOtomatis(
  sirkuit: Sirkuit,
  jenisBahaya: string,
  tingkatBahaya: string,
  ruanganBahaya: string,
): HasilEvaluasiPemutusan {
  // Aturan 2: Sirkuit penerangan TIDAK BOLEH diputus otomatis dalam kondisi apa pun.
  if (sirkuit.penerangan) {
    return {
      diizinkan: false,
      alasan: 'Sirkuit penerangan tidak boleh diputus otomatis; jalur evakuasi butuh penerangan.',
    };
  }

  // Aturan 3: Hanya bahaya gas yang memicu pemutusan otomatis (risiko percikan api).
  if (jenisBahaya !== 'gas') {
    return {
      diizinkan: false,
      alasan: 'Pemutusan otomatis hanya diizinkan untuk bahaya gas guna mencegah percikan api.',
    };
  }

  if (tingkatBahaya !== 'bahaya' && tingkatBahaya !== 'kritis') {
    return {
      diizinkan: false,
      alasan: 'Tingkat gas belum mencapai ambang mitigasi pemutusan (bahaya/kritis).',
    };
  }

  // Aturan 1 & 3: Hanya sirkuit yang melayani ruangan bahaya gas, bukan seluruh rumah.
  const melayaniRuangan =
    sirkuit.titikBeban.some((t) => t.ruangan === ruanganBahaya) ||
    sirkuit.segmen.some((s) => s.ruangan === ruanganBahaya);

  if (!melayaniRuangan) {
    return {
      diizinkan: false,
      alasan: `Sirkuit ${sirkuit.nama} berada di luar ruangan bahaya gas (${ruanganBahaya}); tidak diputus.`,
    };
  }

  return {
    diizinkan: true,
    alasan: `Pemutusan sirkuit ${sirkuit.nama} diizinkan untuk isolasi percikan gas di ${ruanganBahaya}.`,
  };
}

/**
 * Aturan 4 & 5: Evaluasi pemulihan sirkuit. Pemulihan selalu manual oleh manusia, sistem dilarang auto-restore.
 */
export function evaluasiPemulihanSirkuit(
  aktor: AktorPemutusan,
  peran: Peran,
  konfirmasiManual: boolean,
): HasilEvaluasiPemutusan {
  // Aturan 5: Sistem tidak pernah menyalakan ulang sendiri.
  if (aktor === 'sistem_mitigasi') {
    return {
      diizinkan: false,
      alasan: 'Sistem dilarang memulihkan daya otomatis; pemulihan wajib manual oleh manusia setelah pemeriksaan fisik.',
    };
  }

  if (peran !== 'penghuni' && peran !== 'tukang') {
    return {
      diizinkan: false,
      alasan: 'Hanya peran penghuni atau tukang berwenang yang dapat memulihkan daya sirkuit.',
    };
  }

  // Aturan 4 & 5: Butuh tindakan dan konfirmasi manual sadar.
  if (!konfirmasiManual) {
    return {
      diizinkan: false,
      alasan: 'Pemulihan daya sirkuit memerlukan konfirmasi eksplisit dari pengguna.',
    };
  }

  return {
    diizinkan: true,
    alasan: 'Pemulihan sirkuit secara manual disetujui.',
  };
}

/**
 * Manajer Pemutusan & Pemulihan Daya Sirkuit (F027).
 */
export class ManajerPemutusanDaya {
  private status = new Map<string, StatusPemutusan>();
  private log: CatatanPemutusanSirkuit[] = [];
  private counter = 0;

  constructor(sirkuitAwal: readonly Sirkuit[] = []) {
    for (const s of sirkuitAwal) {
      this.status.set(s.id, 'terhubung');
    }
  }

  statusSirkuit(sirkuitId: string): StatusPemutusan {
    return this.status.get(sirkuitId) ?? 'terhubung';
  }

  riwayatLog(): readonly CatatanPemutusanSirkuit[] {
    return this.log;
  }

  /**
   * Pemutusan otomatis oleh mesin mitigasi darurat.
   */
  putusOtomatis(
    sirkuit: Sirkuit,
    jenisBahaya: string,
    tingkatBahaya: string,
    ruanganBahaya: string,
    ts: number,
  ): { sukses: boolean; catatan?: CatatanPemutusanSirkuit; alasan: string } {
    const evaluasi = evaluasiPemutusanOtomatis(sirkuit, jenisBahaya, tingkatBahaya, ruanganBahaya);
    if (!evaluasi.diizinkan) {
      return { sukses: false, alasan: evaluasi.alasan };
    }

    this.counter += 1;
    const catatan: CatatanPemutusanSirkuit = {
      id: `cut-${this.counter}`,
      ts,
      sirkuitId: sirkuit.id,
      namaSirkuit: sirkuit.nama,
      aksi: 'putus',
      pemicu: 'gas_kritis',
      aktor: 'sistem_mitigasi',
      alasan: evaluasi.alasan,
    };

    this.status.set(sirkuit.id, 'terputus');
    this.log.push(catatan);
    return { sukses: true, catatan, alasan: evaluasi.alasan };
  }

  /**
   * Pemutusan manual oleh penghuni atau teknisi dengan konfirmasi (F107).
   */
  putusManual(
    sirkuit: Sirkuit,
    peran: Peran,
    aktor: AktorPemutusan,
    konfirmasi: boolean,
    alasan: string,
    ts: number,
  ): { sukses: boolean; catatan?: CatatanPemutusanSirkuit; alasan: string } {
    if (peran !== 'penghuni' && peran !== 'tukang') {
      return { sukses: false, alasan: 'Peran tidak berwenang memutus sirkuit.' };
    }
    if (!konfirmasi) {
      return { sukses: false, alasan: 'Pemutusan sirkuit memerlukan konfirmasi eksplisit.' };
    }

    this.counter += 1;
    const pemicu: PemicuPemutusan = aktor === 'tukang' ? 'manual_tukang' : 'manual_penghuni';
    const catatan: CatatanPemutusanSirkuit = {
      id: `cut-${this.counter}`,
      ts,
      sirkuitId: sirkuit.id,
      namaSirkuit: sirkuit.nama,
      aksi: 'putus',
      pemicu,
      aktor,
      alasan,
    };

    this.status.set(sirkuit.id, 'terputus');
    this.log.push(catatan);
    return { sukses: true, catatan, alasan: 'Sirkuit berhasil diputus secara manual.' };
  }

  /**
   * Pemulihan daya manual setelah kondisi aman (Aturan 5).
   */
  pulihkanManual(
    sirkuitId: string,
    namaSirkuit: string,
    peran: Peran,
    aktor: AktorPemutusan,
    konfirmasiManual: boolean,
    ts: number,
  ): { sukses: boolean; catatan?: CatatanPemutusanSirkuit; alasan: string } {
    const evaluasi = evaluasiPemulihanSirkuit(aktor, peran, konfirmasiManual);
    if (!evaluasi.diizinkan) {
      return { sukses: false, alasan: evaluasi.alasan };
    }

    this.counter += 1;
    const pemicu: PemicuPemutusan = aktor === 'tukang' ? 'manual_tukang' : 'manual_penghuni';
    const catatan: CatatanPemutusanSirkuit = {
      id: `cut-${this.counter}`,
      ts,
      sirkuitId,
      namaSirkuit,
      aksi: 'pulihkan',
      pemicu,
      aktor,
      alasan: 'Pemulihan daya manual dikonfirmasi oleh pengguna.',
    };

    this.status.set(sirkuitId, 'terhubung');
    this.log.push(catatan);
    return { sukses: true, catatan, alasan: 'Daya sirkuit berhasil dipulihkan.' };
  }
}
