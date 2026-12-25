/**
 * F011 - Generator Geometri Prosedural
 *
 * Menghasilkan DATA geometri dari denah JSON. Tidak menyentuh Three.js, supaya
 * bisa diuji di Node tanpa browser. Pembuatan mesh ada di app/.
 *
 * Keputusan kunci (F011 catatan teknis): dinding dibuat sebagai SEGMEN di
 * sekitar bukaan, bukan lewat boolean CSG. Lebih cepat, lebih stabil, dan tidak
 * pernah menghasilkan lubang aneh.
 *
 * Nama setiap keping memakai id dari skema, karena overlay (F014) dan hotspot
 * (F015) bergantung pada nama itu.
 */
import type { Bukaan, Ruangan, Titik2D, UnitRumah } from './schema.ts';

export const TEBAL_DINDING_M = 0.15;
const TOL = 0.06; // toleransi pencocokan titik ke tepi, meter

export type JenisKeping = 'dinding' | 'ambang' | 'lintel' | 'kusen';

export interface KepingDinding {
  id: string;
  jenis: JenisKeping;
  dari: Titik2D;
  ke: Titik2D;
  zBawah: number;
  zAtas: number;
  tebalM: number;
  /** Ruangan yang bersebelahan dengan dinding ini. 1 berarti dinding luar. */
  ruangan: string[];
  /** Terisi bila keping ini ambang atau lintel dari sebuah bukaan. */
  bukaanId?: string;
}

export interface KepingBidang {
  id: string;
  ruangan: string;
  polygon: readonly Titik2D[];
  z: number;
}

export interface GeometriUnit {
  unitId: string;
  dinding: KepingDinding[];
  lantai: KepingBidang[];
  plafon: KepingBidang[];
  /** Amplop luar bangunan, dipakai untuk atap sederhana. */
  amplop: readonly Titik2D[];
  tinggiMaksM: number;
}

export interface TepiDenah {
  kunci: string;
  dari: Titik2D;
  ke: Titik2D;
  ruangan: string[];
  tinggiM: number;
}

const bulat = (n: number) => Math.round(n * 1000) / 1000;
const kunciTitik = (p: Titik2D) => `${bulat(p[0])},${bulat(p[1])}`;

/** Kunci tepi yang tidak bergantung arah, supaya dinding bersama tidak ganda. */
function kunciTepi(a: Titik2D, b: Titik2D): string {
  const ka = kunciTitik(a);
  const kb = kunciTitik(b);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

/**
 * Memecah satu tepi pada setiap titik sudut ruangan lain yang jatuh di atasnya.
 *
 * Diperlukan karena denah tidak conforming: tepi ruang tamu bisa membentang
 * x 0..6 sementara tepi kamar di sisi yang sama hanya x 0..3. Tanpa pemecahan,
 * dinding bersama tidak terdeteksi dan tergambar dua kali.
 */
function pecahTepi(a: Titik2D, b: Titik2D, sudut: readonly Titik2D[]): Titik2D[][] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const panjang = Math.hypot(dx, dy);
  if (panjang < 1e-9) return [];

  // Titik potong beserta koordinat aslinya. Koordinat sudut dipakai apa adanya
  // supaya titik hasil pemecahan identik dengan sudut ruangan tetangga --
  // menghitung ulang dari parameter t akan menggeser 3,0 menjadi 2,9988 dan
  // dinding bersama gagal terdeteksi.
  const potong: Array<{ t: number; p: Titik2D }> = [
    { t: 0, p: a },
    { t: 1, p: b },
  ];
  for (const p of sudut) {
    const px = p[0] - a[0];
    const py = p[1] - a[1];
    const tegak = Math.abs(px * dy - py * dx) / panjang;
    if (tegak > 1e-6) continue;
    const t = (px * dx + py * dy) / (panjang * panjang);
    if (t > 1e-6 && t < 1 - 1e-6) potong.push({ t, p });
  }

  potong.sort((x, y) => x.t - y.t);
  const unik: Array<{ t: number; p: Titik2D }> = [];
  for (const c of potong) {
    const akhir = unik[unik.length - 1];
    if (akhir && Math.abs(c.t - akhir.t) < 1e-6) continue;
    unik.push(c);
  }

  const out: Titik2D[][] = [];
  for (let i = 0; i < unik.length - 1; i++) {
    out.push([unik[i]!.p, unik[i + 1]!.p]);
  }
  return out;
}

/** Semua tepi denah, digabung bila dipakai dua ruangan (dinding bersama). */
export function tepiDenah(ruangan: readonly Ruangan[]): TepiDenah[] {
  const semuaSudut: Titik2D[] = ruangan.flatMap((r) => [...r.polygon]);
  const peta = new Map<string, TepiDenah>();
  for (const r of ruangan) {
    const n = r.polygon.length;
    for (let i = 0; i < n; i++) {
      const sisiA = r.polygon[i]!;
      const sisiB = r.polygon[(i + 1) % n]!;
      for (const [a, b] of pecahTepi(sisiA, sisiB, semuaSudut)) {
      const k = kunciTepi(a!, b!);
      const ada = peta.get(k);
      if (ada) {
        if (!ada.ruangan.includes(r.id)) ada.ruangan.push(r.id);
        ada.tinggiM = Math.max(ada.tinggiM, r.tinggiM);
      } else {
        peta.set(k, { kunci: k, dari: a!, ke: b!, ruangan: [r.id], tinggiM: r.tinggiM });
      }
      }
    }
  }
  return [...peta.values()];
}

/** Proyeksi titik ke tepi. Mengembalikan null bila titik tidak di tepi itu. */
export function proyeksiKeTepi(tepi: TepiDenah, p: Titik2D): { t: number; panjang: number } | null {
  const dx = tepi.ke[0] - tepi.dari[0];
  const dy = tepi.ke[1] - tepi.dari[1];
  const panjang = Math.hypot(dx, dy);
  if (panjang < 1e-9) return null;
  const px = p[0] - tepi.dari[0];
  const py = p[1] - tepi.dari[1];
  const t = (px * dx + py * dy) / (panjang * panjang);
  // Jarak tegak lurus dari garis tepi.
  const jarak = Math.abs(px * dy - py * dx) / panjang;
  if (jarak > TOL) return null;
  if (t < -TOL / panjang || t > 1 + TOL / panjang) return null;
  return { t: Math.min(1, Math.max(0, t)), panjang };
}

function titikPada(tepi: TepiDenah, t: number): Titik2D {
  return [
    tepi.dari[0] + (tepi.ke[0] - tepi.dari[0]) * t,
    tepi.dari[1] + (tepi.ke[1] - tepi.dari[1]) * t,
  ];
}

/** Bukaan yang menempel pada satu tepi, beserta rentang parameternya. */
interface BukaanDiTepi {
  bukaan: Bukaan;
  t0: number;
  t1: number;
}

function bukaanDiTepi(tepi: TepiDenah, bukaan: readonly Bukaan[]): BukaanDiTepi[] {
  const out: BukaanDiTepi[] = [];
  for (const b of bukaan) {
    // Bukaan hanya milik tepi yang menyentuh ruangan terkait.
    const relevan = tepi.ruangan.includes(b.dariRuangan) || tepi.ruangan.includes(b.keRuangan);
    if (!relevan) continue;
    const pr = proyeksiKeTepi(tepi, b.posisi);
    if (!pr) continue;
    const setengah = b.lebarM / 2 / pr.panjang;
    const t0 = Math.max(0, pr.t - setengah);
    const t1 = Math.min(1, pr.t + setengah);
    if (t1 - t0 < 1e-6) continue;
    out.push({ bukaan: b, t0, t1 });
  }
  return out.sort((a, b) => a.t0 - b.t0);
}

/**
 * Memecah satu tepi menjadi keping dinding yang menghindari bukaan,
 * plus ambang di bawah dan lintel di atas setiap bukaan.
 */
function kepingDariTepi(tepi: TepiDenah, bukaan: readonly Bukaan[], indeks: number): KepingDinding[] {
  const out: KepingDinding[] = [];
  const dib = bukaanDiTepi(tepi, bukaan);
  const dasar = {
    tebalM: TEBAL_DINDING_M,
    ruangan: tepi.ruangan,
    zBawah: 0,
    zAtas: tepi.tinggiM,
  };

  // Bagian dinding penuh di antara bukaan.
  let kursor = 0;
  for (const d of dib) {
    if (d.t0 - kursor > 1e-6) {
      out.push({
        id: `w-${indeks}-${out.length}`, jenis: 'dinding',
        dari: titikPada(tepi, kursor), ke: titikPada(tepi, d.t0), ...dasar,
      });
    }
    kursor = Math.max(kursor, d.t1);
  }
  if (1 - kursor > 1e-6) {
    out.push({
      id: `w-${indeks}-${out.length}`, jenis: 'dinding',
      dari: titikPada(tepi, kursor), ke: titikPada(tepi, 1), ...dasar,
    });
  }

  // Ambang di bawah bukaan dan lintel di atasnya.
  for (const d of dib) {
    const b = d.bukaan;
    const a = titikPada(tepi, d.t0);
    const c = titikPada(tepi, d.t1);
    const atasBukaan = b.ambangM + b.tinggiM;

    if (b.ambangM > 1e-6) {
      out.push({
        id: `w-${indeks}-ambang-${b.id}`, jenis: 'ambang', bukaanId: b.id,
        dari: a, ke: c, zBawah: 0, zAtas: b.ambangM,
        tebalM: TEBAL_DINDING_M, ruangan: tepi.ruangan,
      });
    }
    if (tepi.tinggiM - atasBukaan > 1e-6) {
      out.push({
        id: `w-${indeks}-lintel-${b.id}`, jenis: 'lintel', bukaanId: b.id,
        dari: a, ke: c, zBawah: atasBukaan, zAtas: tepi.tinggiM,
        tebalM: TEBAL_DINDING_M, ruangan: tepi.ruangan,
      });
    }
  }
  return out;
}

/** Amplop luar: bounding box denah. Cukup untuk atap sederhana tipe 36. */
function amplopDenah(ruangan: readonly Ruangan[]): readonly Titik2D[] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of ruangan) {
    for (const p of r.polygon) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
  }
  if (!Number.isFinite(x0)) return [];
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/**
 * Generate geometri lengkap satu unit.
 * Target: di bawah 100 ms per unit (F011 aturan 3).
 */
export function generateGeometri(unit: UnitRumah): GeometriUnit {
  const tepi = tepiDenah(unit.ruangan);
  const dinding: KepingDinding[] = [];
  tepi.forEach((t, i) => dinding.push(...kepingDariTepi(t, unit.bukaan, i)));

  const lantai: KepingBidang[] = unit.ruangan.map((r) => ({
    id: `f-${r.id}`, ruangan: r.id, polygon: r.polygon, z: 0,
  }));
  const plafon: KepingBidang[] = unit.ruangan.map((r) => ({
    id: `c-${r.id}`, ruangan: r.id, polygon: r.polygon, z: r.tinggiM,
  }));

  return {
    unitId: unit.unitId,
    dinding, lantai, plafon,
    amplop: amplopDenah(unit.ruangan),
    tinggiMaksM: unit.ruangan.reduce((m, r) => Math.max(m, r.tinggiM), 0),
  };
}

/** Pusat ruangan, dipakai untuk teleport kamera (F012 aturan 3). */
export function pusatRuangan(r: Ruangan): Titik2D {
  let sx = 0, sy = 0, a = 0;
  const n = r.polygon.length;
  for (let i = 0; i < n; i++) {
    const p = r.polygon[i]!;
    const q = r.polygon[(i + 1) % n]!;
    const c = p[0] * q[1] - q[0] * p[1];
    a += c;
    sx += (p[0] + q[0]) * c;
    sy += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-9) return r.polygon[0] ?? [0, 0];
  return [sx / (3 * a), sy / (3 * a)];
}
