/**
 * F065 - Validator Jarak SNI 2398:2017
 *
 * SNI 2398:2017 mewajibkan jarak minimal 10 m antara septic tank dan sumber
 * air bersih. Realita di Surakarta: 19% rumah tangga punya sumur kurang dari
 * 7 m dari septic, hanya 5% yang lebih dari 10 m. Satu penelitian menemukan
 * 78,8% sampel air sumur tercemar E. coli.
 *
 * Pemeriksaan ini GEOMETRIS MURNI dari data denah. Tanpa sensor, tanpa
 * menunggu baseline, bisa dijalankan atas 500 unit sekejap.
 */
import type { Titik3D, UnitRumah } from './schema.ts';

export const SNI_JARAK_MIN_M = 10;
export const AMBANG_MARGINAL_M = 7;

export type StatusSni = 'patuh' | 'marginal' | 'tidak_patuh' | 'data_kurang';

export interface HasilSni {
  status: StatusSni;
  /** Jarak horizontal, satuan meter. null bila data kurang. */
  jarakHorizontalM: number | null;
  /** Positif berarti septic lebih tinggi dari sumur: jauh lebih berbahaya. */
  selisihElevasiM: number | null;
  septicDiAtasSumur: boolean;
  pesan: string;
}

/**
 * Aturan 1: yang menentukan adalah jarak horizontal dan perbedaan elevasi.
 * Septic di atas sumur jauh lebih berbahaya daripada sebaliknya.
 */
export function jarakHorizontal(a: Titik3D, b: Titik3D): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function periksaJarakSni(unit: UnitRumah): HasilSni {
  const septic = unit.septicTank?.posisi ?? null;
  const air = unit.sumberAir;

  // Aturan 4: data_kurang TIDAK PERNAH dilaporkan sebagai patuh.
  // Ini kesimpulan hukum dan kesehatan, bukan angka statistik.
  if (!septic) {
    return {
      status: 'data_kurang', jarakHorizontalM: null, selisihElevasiM: null,
      septicDiAtasSumur: false,
      pesan: 'Posisi septic tank tidak terdokumentasi. Kepatuhan tidak bisa dinilai.',
    };
  }
  if (!air) {
    return {
      status: 'data_kurang', jarakHorizontalM: null, selisihElevasiM: null,
      septicDiAtasSumur: false,
      pesan: 'Sumber air tidak terdata. Kepatuhan tidak bisa dinilai.',
    };
  }
  // Aturan 5: unit PDAM tanpa sumur sendiri tetap perlu dievaluasi terhadap
  // sumur tetangga. Tanpa data tetangga, statusnya data_kurang, bukan patuh.
  if (!air.posisi) {
    const alasan = air.jenis === 'pdam'
      ? 'Unit memakai PDAM dan tidak punya sumur sendiri. Perlu data sumur tetangga.'
      : 'Posisi sumber air tidak terdokumentasi.';
    return {
      status: 'data_kurang', jarakHorizontalM: null, selisihElevasiM: null,
      septicDiAtasSumur: false, pesan: `${alasan} Kepatuhan tidak bisa dinilai.`,
    };
  }

  const jarak = jarakHorizontal(septic, air.posisi);
  const selisih = septic[2] - air.posisi[2];
  const septicDiAtas = selisih > 0;

  let status: StatusSni;
  if (jarak >= SNI_JARAK_MIN_M) status = 'patuh';
  else if (jarak >= AMBANG_MARGINAL_M) status = 'marginal';
  else status = 'tidak_patuh';

  const catatanElevasi = septicDiAtas
    ? ' Septic berada lebih tinggi dari sumur, risiko rembesan meningkat.'
    : '';

  const pesan = status === 'patuh'
    ? `Jarak ${jarak.toFixed(2)} m memenuhi SNI 2398:2017 (minimal ${SNI_JARAK_MIN_M} m).`
    : `Jarak ${jarak.toFixed(2)} m di bawah syarat SNI 2398:2017 (${SNI_JARAK_MIN_M} m).` +
      ` Risiko pencemaran air sumur oleh bakteri coliform.${catatanElevasi}`;

  return {
    status, jarakHorizontalM: jarak, selisihElevasiM: selisih,
    septicDiAtasSumur: septicDiAtas, pesan,
  };
}

export interface BatasGeometrisKavling {
  luasTanahM2: number;
  luasBangunanM2: number;
  halamanTersisaM2: number;
  /** Jarak maksimum yang mungkin dicapai di dalam halaman. */
  jarakMaksimumMungkinM: number;
  kepatuhanMungkin: boolean;
  pesan: string;
}

/**
 * TEMUAN PENTING (lihat docs/referensi/temuan-geometri-kavling.md):
 *
 * Pada kavling 72 m2 dengan bangunan 36 m2, septic tank dan sumur dua-duanya
 * harus berada di halaman sisa. Jarak maksimum yang mungkin dicapai di halaman
 * itu lebih kecil dari 10 m, sehingga kepatuhan SNI 2398:2017 secara GEOMETRIS
 * TIDAK MUNGKIN -- bukan karena developer nakal, tapi karena kavlingnya terlalu kecil.
 *
 * Ini menjelaskan mengapa hanya 5% rumah yang patuh, dan memindahkan percakapan
 * dari menyalahkan pelaksana ke standar perencanaan kavling.
 */
export function batasGeometrisKavling(
  luasTanahM2: number,
  luasBangunanM2: number,
  lebarKavlingM = 6,
): BatasGeometrisKavling {
  const panjangKavling = luasTanahM2 / lebarKavlingM;
  const kedalamanBangunan = luasBangunanM2 / lebarKavlingM;
  const kedalamanHalaman = Math.max(0, panjangKavling - kedalamanBangunan);
  const halaman = kedalamanHalaman * lebarKavlingM;
  const maksJarak = Math.hypot(lebarKavlingM, kedalamanHalaman);
  const mungkin = maksJarak >= SNI_JARAK_MIN_M;

  return {
    luasTanahM2, luasBangunanM2,
    halamanTersisaM2: Number(halaman.toFixed(2)),
    jarakMaksimumMungkinM: Number(maksJarak.toFixed(2)),
    kepatuhanMungkin: mungkin,
    pesan: mungkin
      ? `Halaman ${halaman.toFixed(1)} m2 memungkinkan jarak hingga ${maksJarak.toFixed(2)} m. Kepatuhan SNI mungkin dicapai.`
      : `Halaman ${halaman.toFixed(1)} m2 hanya memungkinkan jarak maksimum ${maksJarak.toFixed(2)} m, ` +
        `di bawah syarat SNI ${SNI_JARAK_MIN_M} m. Kepatuhan tidak mungkin dicapai pada kavling ini, ` +
        `berapa pun penempatannya.`,
  };
}
