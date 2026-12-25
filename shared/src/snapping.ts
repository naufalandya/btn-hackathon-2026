/**
 * F134: Mesin Snapping, Socket Anchors, dan Uji Fisika Tata Letak Interaktif.
 *
 * Mengimplementasikan:
 * 1. Magnetic Grid Snapping (kelipatan 10 cm) & Angle Snapping (kelipatan 15°/45°/90°).
 * 2. Proyeksi Dinding Tegak Lurus (snap otomatis furnitur dinding/bukaan).
 * 3. Toleransi Socket Anchors (plambing air bersih/kotor dan kabel elektrikal).
 * 4. Validasi Penempatan Interaktif Real-Time (anti-clash pintu & batas kavling).
 */
import type { Bukaan } from './schema.ts';
import {
  hitungZonaBebasBukaan,
  adaTumpangTindih3D,
  type KotakBatas3D,
} from './tata-ruang.ts';

export interface HasilProyeksiDinding {
  titikSnap: [x: number, y: number];
  sudutDindingDeg: number;
  terkunci: boolean;
  jarakKeDinding: number;
}

export interface HasilEvaluasiPenempatan {
  aman: boolean;
  pelanggaran: string[];
}

/**
 * Mengunci nilai metrik ke kisi-kisi (grid) magnetik terdekat (dengan pembersihan floating point).
 */
export function snapKeGrid(nilai: number, step = 0.1): number {
  const hasil = Math.round(nilai / step) * step;
  return Math.round(hasil * 1000) / 1000;
}

/**
 * Mengunci orientasi yaw ke kelipatan sudut tertentu (0..359 derajat).
 */
export function snapKeSudut(derajat: number, step = 45): number {
  const norm = ((derajat % 360) + 360) % 360;
  return (Math.round(norm / step) * step) % 360;
}

/**
 * Memproyeksikan kursor 2D ke segmen dinding terdekat secara tegak lurus.
 * Jika jarak kursor ke garis dinding <= ambangMagnetik, titik terkunci ke dinding.
 */
export function proyeksikanKeDinding(
  titik: [x: number, y: number],
  dindingStart: [x: number, y: number],
  dindingEnd: [x: number, y: number],
  ambangMagnetik = 0.25,
): HasilProyeksiDinding {
  const [px, py] = titik;
  const [x1, y1] = dindingStart;
  const [x2, y2] = dindingEnd;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const panjangSq = dx * dx + dy * dy;

  if (panjangSq === 0) {
    const jarak = Math.hypot(px - x1, py - y1);
    return {
      titikSnap: [x1, y1],
      sudutDindingDeg: 0,
      terkunci: jarak <= ambangMagnetik,
      jarakKeDinding: jarak,
    };
  }

  // Parameter proyeksi t terbatasi [0, 1]
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / panjangSq));
  const snapX = x1 + t * dx;
  const snapY = y1 + t * dy;

  const jarak = Math.hypot(px - snapX, py - snapY);
  const sudutRad = Math.atan2(dy, dx);
  const sudutDeg = (sudutRad * 180) / Math.PI;

  return {
    titikSnap: [snapX, snapY],
    sudutDindingDeg: (sudutDeg + 360) % 360,
    terkunci: jarak <= ambangMagnetik,
    jarakKeDinding: jarak,
  };
}

/**
 * Mencari socket utilitas terdekat (air/listrik) dalam radius toleransi magnetik.
 */
export function cariSocketTerdekat(
  posisiObjek: [x: number, y: number, z: number],
  daftarSocket: readonly { id: string; jenis: string; posisi: [number, number, number] }[],
  toleransiRadius = 0.35,
): { socketId?: string; jenis?: string; jarak: number; terhubung: boolean } {
  let jarakMin = Infinity;
  let socketTerpilih: { id: string; jenis: string } | undefined;

  for (const s of daftarSocket) {
    const d = Math.hypot(
      posisiObjek[0] - s.posisi[0],
      posisiObjek[1] - s.posisi[1],
      posisiObjek[2] - s.posisi[2],
    );
    if (d < jarakMin) {
      jarakMin = d;
      socketTerpilih = { id: s.id, jenis: s.jenis };
    }
  }

  return {
    socketId: socketTerpilih?.id,
    jenis: socketTerpilih?.jenis,
    jarak: jarakMin,
    terhubung: jarakMin <= toleransiRadius,
  };
}

/**
 * Mengevaluasi posisi perabot baru secara real-time terhadap batas ruang & ayunan bukaan (F131).
 */
export function evaluasiPenempatan(
  posisi: [x: number, y: number, z: number],
  dimensi: [p: number, l: number, t: number],
  unit: { bukaan: readonly Bukaan[] },
): HasilEvaluasiPenempatan {
  const pelanggaran: string[] = [];
  const [px, py, pz] = posisi;
  const [p, l, t] = dimensi;

  // 1. Batas luar denah rumah subsidi tipe 36 (6.0 x 6.0 m) dengan toleransi presisi dinding
  const minX = px - p / 2;
  const maxX = px + p / 2;
  const minY = py - l / 2;
  const maxY = py + l / 2;

  if (minX < 0.02 || maxX > 5.98 || minY < 0.02 || maxY > 5.98) {
    pelanggaran.push('Perabot keluar dari batas kavling denah 6.0 x 6.0 m');
  }

  // 2. Kotak batas AABB perabot yang diuji
  const kotakPerabot: KotakBatas3D = {
    min: [minX, minY, pz],
    max: [maxX, maxY, pz + t],
  };

  // 3. Tabrakan dengan zona bebas bukaan pintu (F131)
  const pintuList = unit.bukaan.filter((b) => b.tipe === 'pintu');
  const zonaBebas = hitungZonaBebasBukaan(pintuList);

  for (const z of zonaBebas) {
    if (
      adaTumpangTindih3D(kotakPerabot, z.volumeBukaan) ||
      adaTumpangTindih3D(kotakPerabot, z.zonaAkses)
    ) {
      pelanggaran.push(`Perabot menghalangi zona ayunan pintu "${z.bukaanId}"`);
    }
  }

  // 4. Koridor dapur menuju pintu belakang
  const pintuBelakang = unit.bukaan.find((b) => b.id === 'b-pintu-belakang');
  if (pintuBelakang && py >= 4.0 && py <= 6.0) {
    const pX = pintuBelakang.posisi[0];
    const lebarK = Math.max(pintuBelakang.lebarM + 0.35, 1.0);
    const kenaKoridor = minX < pX + lebarK / 2 && maxX > pX - lebarK / 2;
    if (kenaKoridor) {
      pelanggaran.push('Perabot menghalangi koridor evakuasi dapur menuju pintu belakang');
    }
  }

  return {
    aman: pelanggaran.length === 0,
    pelanggaran,
  };
}

export interface HasilSnapPerabot {
  posisiSnap: [x: number, y: number];
  nempelDinding: boolean;
  dindingId?: string;
  jarakKeDinding?: number;
}

/**
 * Snapping magnetik perabot ke permukaan dinding (interior & perimeter).
 * Memungkinkan perabot menempel pas (flush) pada dinding tanpa celah mengambang.
 */
export function magnetikSnapPerabotKeDinding(
  posisi: [x: number, y: number],
  dimensi: [p: number, l: number, t: number],
  rotasiDeg: number,
  semuaTepi: readonly { dari: readonly [number, number]; ke: readonly [number, number]; ruangan: readonly string[] }[],
  ambangMagnetik = 0.22,
  tebalDindingM = 0.12,
): HasilSnapPerabot {
  const normRot = ((rotasiDeg % 360) + 360) % 360;
  const isRotated = normRot === 90 || normRot === 270;
  const halfW = (isRotated ? dimensi[1] : dimensi[0]) / 2;
  const halfD = (isRotated ? dimensi[0] : dimensi[1]) / 2;
  const offsetMuka = tebalDindingM / 2;

  let bestX = posisi[0];
  let bestY = posisi[1];
  let nempel = false;
  let minJarak = Infinity;
  let targetDinding = '';

  for (let i = 0; i < semuaTepi.length; i++) {
    const tepi = semuaTepi[i]!;
    const [x1, y1] = tepi.dari;
    const [x2, y2] = tepi.ke;

    const isHorizontal = Math.abs(y1 - y2) < 0.05;
    const isVertical = Math.abs(x1 - x2) < 0.05;

    if (isHorizontal) {
      const yWall = (y1 + y2) / 2;
      const xMin = Math.min(x1, x2) - 0.1;
      const xMax = Math.max(x1, x2) + 0.1;

      // Apakah posisi X perabot berada dalam jangkauan dinding ini?
      if (bestX >= xMin && bestX <= xMax) {
        // Cek sisi atas perabot menempel muka bawah dinding
        const jarakBawah = Math.abs((bestY - halfD) - (yWall + offsetMuka));
        if (jarakBawah <= ambangMagnetik && jarakBawah < minJarak) {
          bestY = yWall + offsetMuka + halfD;
          nempel = true;
          minJarak = jarakBawah;
          targetDinding = `tepi-h-${i}`;
        }

        // Cek sisi bawah perabot menempel muka atas dinding
        const jarakAtas = Math.abs((bestY + halfD) - (yWall - offsetMuka));
        if (jarakAtas <= ambangMagnetik && jarakAtas < minJarak) {
          bestY = yWall - offsetMuka - halfD;
          nempel = true;
          minJarak = jarakAtas;
          targetDinding = `tepi-h-${i}`;
        }
      }
    } else if (isVertical) {
      const xWall = (x1 + x2) / 2;
      const yMin = Math.min(y1, y2) - 0.1;
      const yMax = Math.max(y1, y2) + 0.1;

      // Apakah posisi Y perabot berada dalam jangkauan dinding ini?
      if (bestY >= yMin && bestY <= yMax) {
        // Cek sisi kiri perabot menempel muka kanan dinding
        const jarakKanan = Math.abs((bestX - halfW) - (xWall + offsetMuka));
        if (jarakKanan <= ambangMagnetik && jarakKanan < minJarak) {
          bestX = xWall + offsetMuka + halfW;
          nempel = true;
          minJarak = jarakKanan;
          targetDinding = `tepi-v-${i}`;
        }

        // Cek sisi kanan perabot menempel muka kiri dinding
        const jarakKiri = Math.abs((bestX + halfW) - (xWall - offsetMuka));
        if (jarakKiri <= ambangMagnetik && jarakKiri < minJarak) {
          bestX = xWall - offsetMuka - halfW;
          nempel = true;
          minJarak = jarakKiri;
          targetDinding = `tepi-v-${i}`;
        }
      }
    }
  }

  return {
    posisiSnap: [Math.round(bestX * 1000) / 1000, Math.round(bestY * 1000) / 1000],
    nempelDinding: nempel,
    dindingId: targetDinding || undefined,
    jarakKeDinding: minJarak < Infinity ? minJarak : undefined,
  };
}
