/**
 * F009 - Peran & Multi-Tenant (Sesi Tukang Berjangka & Audit Akses).
 *
 * Sesuai aturan F009:
 * 1. Developer dan bank tidak pernah melihat data mentah perilaku penghuni.
 * 2. Akses tukang berupa sesi berjangka waktu yang diberikan penghuni, bukan akun permanen.
 * 3. Setiap akses lintas peran dicatat di audit log yang bisa dilihat penghuni.
 * 4. Hak dievaluasi per konteks unit.
 * 5. Isolasi tenant lintas cluster ditegakkan ketat.
 */
import type { Peran } from './pagar.ts';

export interface SesiTukang {
  id: string;
  unitId: string;
  tukangId: string;
  namaTukang: string;
  mulaiTs: number;
  kedaluwarsaTs: number;
  tujuan: string;
  aktif: boolean;
}

/**
 * F009 aturan 2: Penghuni memberikan sesi akses berjangka waktu kepada tukang.
 */
export function buatSesiTukang(
  unitId: string,
  tukangId: string,
  namaTukang: string,
  durasiMenit: number,
  tujuan: string,
  sekarang = Date.now(),
): SesiTukang {
  return {
    id: `sesi-tk-${unitId}-${sekarang}`,
    unitId,
    tukangId,
    namaTukang,
    mulaiTs: sekarang,
    kedaluwarsaTs: sekarang + durasiMenit * 60_000,
    tujuan,
    aktif: true,
  };
}

/**
 * F009 aturan 2: Validasi apakah sesi tukang masih berlaku atau sudah kedaluwarsa otomatis.
 */
export function periksaSesiTukang(
  sesi: SesiTukang,
  sekarang = Date.now(),
): { valid: boolean; sisaMenit: number; alasan: string } {
  if (!sesi.aktif) {
    return { valid: false, sisaMenit: 0, alasan: 'Sesi telah dicabut oleh penghuni.' };
  }
  if (sekarang >= sesi.kedaluwarsaTs) {
    return { valid: false, sisaMenit: 0, alasan: 'Sesi tukang telah kedaluwarsa otomatis (F009 aturan 2).' };
  }
  const sisaMenit = Math.ceil((sesi.kedaluwarsaTs - sekarang) / 60_000);
  return { valid: true, sisaMenit, alasan: `Sesi valid, sisa ${sisaMenit} menit.` };
}

export interface CatatanAuditAkses {
  id: string;
  ts: number;
  unitId: string;
  peranAkses: Peran;
  identitas: string;
  jenisAkses: string;
  berhasil: boolean;
  alasan: string;
}

/**
 * F009 aturan 3: Catatan audit log setiap akses atau upaya akses lintas peran.
 */
export function buatCatatanAuditAkses(
  unitId: string,
  peranAkses: Peran,
  identitas: string,
  jenisAkses: string,
  berhasil: boolean,
  alasan: string,
  sekarang = Date.now(),
): CatatanAuditAkses {
  return {
    id: `audit-${unitId}-${sekarang}-${Math.random().toString(36).slice(2, 7)}`,
    ts: sekarang,
    unitId,
    peranAkses,
    identitas,
    jenisAkses,
    berhasil,
    alasan,
  };
}
