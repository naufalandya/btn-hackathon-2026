/**
 * F127 - Peta Kompleks & Pengelompokan Admin.
 *
 * Posisi di sini adalah TATA LETAK TAMPILAN untuk admin mengatur dan
 * mengawasi, BUKAN koordinat bumi (itu `Alamat.lintang/bujur`, dan BUKAN
 * data as-built kavling (itu amplop denah per unit). Murni supaya 500 rumah
 * bisa dilihat sebagai peta, dikelompokkan, dan ditata ulang di kantor
 * pengelola -- tanpa pernah membawa data kamera atau data perilaku
 * penghuni (F009 aturan 1 tetap berlaku di sini).
 */

export interface PosisiUnit {
  unitId: string;
  x: number;
  z: number;
}

export interface KelompokUnit {
  id: string;
  nama: string;
  anggota: readonly string[];
}

export const KOLOM_PETA_BAKU = 20;

/** Grid default: urutan unit apa adanya, dibungkus per `kolom`. */
export function layoutGridBaku(unitId: readonly string[], kolom = KOLOM_PETA_BAKU): PosisiUnit[] {
  return unitId.map((id, i) => ({
    unitId: id,
    x: i % kolom,
    z: Math.floor(i / kolom),
  }));
}

export interface KotakKelompok {
  x0: number; z0: number; x1: number; z1: number;
}

/**
 * Bounding box anggota kelompok, dipakai menggambar garis kelompok di peta.
 * `null` bila kelompok kosong atau tidak satu pun anggotanya ada di layout
 * saat ini -- jangan menggambar kotak kosong.
 */
export function kotakKelompok(
  posisi: ReadonlyMap<string, { x: number; z: number }>,
  anggota: readonly string[],
): KotakKelompok | null {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const id of anggota) {
    const p = posisi.get(id);
    if (!p) continue;
    if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x;
    if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z;
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, z0, x1, z1 };
}

/** Id kelompok baru yang tidak bentrok dengan yang sudah ada. */
export function idKelompokBaru(sudahAda: readonly { id: string }[]): string {
  let n = sudahAda.length + 1;
  let id = `kel-${n}`;
  const dipakai = new Set(sudahAda.map((k) => k.id));
  while (dipakai.has(id)) { n += 1; id = `kel-${n}`; }
  return id;
}
