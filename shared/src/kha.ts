/**
 * Kapasitas hantar arus (KHA) kabel tembaga NYM dan batas MCB yang wajar.
 *
 * CATATAN AKURASI: angka di bawah mengikuti praktik instalasi rumah tangga
 * Indonesia (acuan PUIL / SNI 0225). Dipakai oleh pemeriksaan E01 di F028.
 *
 * Penting: MCB 16A pada kabel 2,5 mm2 adalah KONFIGURASI NORMAL untuk sirkuit
 * outlet, bukan pelanggaran. Yang berbahaya adalah MCB yang melebihi batas
 * di tabel ini -- paling sering terjadi saat penghuni menaikkan MCB sirkuit
 * penerangan 1,5 mm2 dari 10A ke 16A atau lebih.
 */

export interface BatasMcb {
  /** Batas aman: konfigurasi lazim dan sesuai. */
  amanA: number;
  /** Batas marginal: masih mungkin tapi perlu ditinjau. */
  marginalA: number;
}

/** luasMm2 -> batas MCB. */
export const BATAS_MCB: Readonly<Record<number, BatasMcb>> = {
  1.5: { amanA: 10, marginalA: 16 },
  2.5: { amanA: 16, marginalA: 20 },
  4: { amanA: 25, marginalA: 32 },
  6: { amanA: 32, marginalA: 40 },
  10: { amanA: 50, marginalA: 63 },
};

export type TingkatKesesuaianMcb = 'sesuai' | 'marginal' | 'pelanggaran' | 'tidak_dikenal';

export interface HasilPeriksaMcb {
  tingkat: TingkatKesesuaianMcb;
  batas: BatasMcb | null;
  pesan: string;
}

/**
 * E01 - MCB tidak boleh melebihi kapasitas hantar kabel.
 * Pemeriksaan termurah dan paling berbahaya yang kita punya: murni dari data
 * as-built, tanpa sensor dan tanpa menunggu baseline.
 */
export function periksaMcbVsKabel(mcbAmpere: number, luasMm2: number): HasilPeriksaMcb {
  const batas = BATAS_MCB[luasMm2];
  if (!batas) {
    return {
      tingkat: 'tidak_dikenal',
      batas: null,
      pesan: `Luas kabel ${luasMm2} mm2 tidak ada di tabel KHA. Data perlu diverifikasi.`,
    };
  }
  if (mcbAmpere <= batas.amanA) {
    return { tingkat: 'sesuai', batas, pesan: `MCB ${mcbAmpere}A sesuai untuk kabel ${luasMm2} mm2.` };
  }
  if (mcbAmpere <= batas.marginalA) {
    return {
      tingkat: 'marginal',
      batas,
      pesan:
        `MCB ${mcbAmpere}A di atas batas aman ${batas.amanA}A untuk kabel ${luasMm2} mm2. ` +
        `Masih di bawah batas marginal ${batas.marginalA}A, perlu ditinjau teknisi.`,
    };
  }
  return {
    tingkat: 'pelanggaran',
    batas,
    pesan:
      `MCB ${mcbAmpere}A melebihi batas ${batas.marginalA}A untuk kabel ${luasMm2} mm2. ` +
      `Kabel bisa panas sebelum MCB memutus. Perlu ganti kabel atau turunkan MCB.`,
  };
}

/** Arus nominal perkiraan dari daya VA pada 220 V satu fasa. */
export function arusDariVA(va: number, teganganV = 220): number {
  return va / teganganV;
}
