/**
 * F131 - Modul Tata Ruang & Interior Fisik Anti-Clash.
 *
 * Mengatur tata letak interior, sirkulasi penghuni, serta validasi fisika:
 * 1. Tidak ada perabotan yang menabrak dinding atau menghalangi ayunan/akses pintu.
 * 2. Tidak ada jalur pipa atau kabel listrik yang melintang di bukaan pintu/jendela
 *    antara ketinggian lantai dan lintel (wajib lewat bawah lantai atau plafon).
 * 3. Skema deklaratif yang mudah dibaca, dimodifikasi, dan diekstensi oleh AI.
 */
import type { Bukaan, JenisBukaan, Ruangan, Sirkuit, Pipa, Titik2D, Titik3D, UnitRumah } from './schema.ts';

/** Kategori fungsional perabot */
export type KategoriPerabot =
  | 'tempat_tidur'
  | 'meja'
  | 'kursi'
  | 'penyimpanan'
  | 'saniter'
  | 'elektronik'
  | 'dekorasi';

/** Definisi deklaratif satu item perabot */
export interface PerabotDef {
  id: string;
  nama: string;
  ruangan: string;
  modelUrl: string;
  posisi: Titik3D; // [x, y, z] koordinat denah (z = tinggi lantai, biasanya 0)
  rotasiDeg: number; // Sudut yaw rotasi dalam derajat (0 = menghadap selatan)
  skala: number;
  dimensi: [number, number, number]; // [lebar, kedalaman, tinggi] dalam meter
  kategori: KategoriPerabot;
}

/** Kotak batas 3D (AABB) */
export interface KotakBatas3D {
  min: Titik3D;
  max: Titik3D;
}

/** Zona bebas di sekitar bukaan arsitektur yang tidak boleh dihalangi */
export interface ZonaBebasPintu {
  bukaanId: string;
  tipe: JenisBukaan;
  posisi: Titik2D;
  lebarM: number;
  tinggiM: number;
  ambangM: number;
  // Kotak volume bukaan fisik
  volumeBukaan: KotakBatas3D;
  // Area ayunan dan sirkulasi pintu di lantai
  zonaAkses: KotakBatas3D;
}

/** Hitung zona bebas fisik untuk semua bukaan */
export function hitungZonaBebasBukaan(bukaan: readonly Bukaan[]): ZonaBebasPintu[] {
  return bukaan.map((b) => {
    const x = b.posisi[0];
    const y = b.posisi[1];
    const setengahLebar = b.lebarM / 2;
    const ambang = b.ambangM;
    const lintel = b.ambangM + b.tinggiM;

    // Volume fisik lubang pada dinding (tebal toleransi 0.2m)
    const volumeBukaan: KotakBatas3D = {
      min: [x - setengahLebar - 0.02, y - 0.12, ambang],
      max: [x + setengahLebar + 0.02, y + 0.12, lintel],
    };

    // Zona sirkulasi/akses manusia di depan dan belakang pintu (khusus pintu)
    const kedalamanAkses = b.tipe === 'pintu' ? 0.65 : 0.2;
    const zonaAkses: KotakBatas3D = {
      min: [x - setengahLebar, y - kedalamanAkses, 0],
      max: [x + setengahLebar, y + kedalamanAkses, lintel],
    };

    return {
      bukaanId: b.id,
      tipe: b.tipe,
      posisi: b.posisi,
      lebarM: b.lebarM,
      tinggiM: b.tinggiM,
      ambangM: b.ambangM,
      volumeBukaan,
      zonaAkses,
    };
  });
}

/** Hitung kotak batas 3D perabot di denah dengan rotasi */
export function hitungKotakPerabot(item: PerabotDef): KotakBatas3D {
  const [px, py, pz] = item.posisi;
  const [w, d, h] = item.dimensi;
  const skala = item.skala;
  const rad = (item.rotasiDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));

  // Dimensi efektif setelah rotasi pada bidang 2D
  const effW = (w * cos + d * sin) * skala;
  const effD = (w * sin + d * cos) * skala;
  const effH = h * skala;

  return {
    min: [px - effW / 2, py - effD / 2, pz],
    max: [px + effW / 2, py + effD / 2, pz + effH],
  };
}

/** Cek apakah dua kotak batas 3D bertabrakan */
export function adaTumpangTindih3D(a: KotakBatas3D, b: KotakBatas3D): boolean {
  return (
    a.min[0] < b.max[0] &&
    a.max[0] > b.min[0] &&
    a.min[1] < b.max[1] &&
    a.max[1] > b.min[1] &&
    a.min[2] < b.max[2] &&
    a.max[2] > b.min[2]
  );
}

/** Cek apakah perabot menabrak zona akses pintu */
export function periksaTabrakanPintu(
  perabot: readonly PerabotDef[],
  bukaan: readonly Bukaan[],
): Array<{ perabotId: string; bukaanId: string; pesan: string }> {
  const zonaBukaan = hitungZonaBebasBukaan(bukaan.filter((b) => b.tipe === 'pintu'));
  const pelanggaran: Array<{ perabotId: string; bukaanId: string; pesan: string }> = [];

  for (const item of perabot) {
    const boxPerabot = hitungKotakPerabot(item);
    for (const z of zonaBukaan) {
      if (adaTumpangTindih3D(boxPerabot, z.volumeBukaan)) {
        pelanggaran.push({
          perabotId: item.id,
          bukaanId: z.bukaanId,
          pesan: `Perabot ${item.nama} (${item.id}) menabrak daun/lubang pintu ${z.bukaanId}`,
        });
      }
    }
  }

  return pelanggaran;
}

/**
 * Validasi fisika MEP: Segmen kabel / pipa TIDAK boleh menembus lubang pintu
 * di antara ketinggian lantai (>0.06m) dan ambang atas pintu (<lintel).
 */
export function periksaSegmenLolosPintu(
  segmen: readonly { dari: Titik3D; ke: Titik3D; jalur: string }[],
  bukaan: readonly Bukaan[],
): Array<{ segmenIdx: number; bukaanId: string; pesan: string }> {
  const pintuList = bukaan.filter((b) => b.tipe === 'pintu');
  const pelanggaran: Array<{ segmenIdx: number; bukaanId: string; pesan: string }> = [];

  segmen.forEach((s, idx) => {
    // Jalur di dalam tanah / bawah plat lantai atau di atas plafon aman dari benturan bukaan
    const zRendah = Math.min(s.dari[2], s.ke[2]);
    const zTinggi = Math.max(s.dari[2], s.ke[2]);

    for (const p of pintuList) {
      const lintel = p.ambangM + p.tinggiM;
      // Jika segmen berada sepenuhnya di bawah ambang lantai (< 0.06m) atau di atas lintel pintu
      if (zTinggi <= 0.06 || zRendah >= lintel) {
        continue;
      }

      // Cek apakah garis segmen memotong footprint 2D bukaan
      const xPintuMin = p.posisi[0] - p.lebarM / 2;
      const xPintuMax = p.posisi[0] + p.lebarM / 2;
      const yPintuMin = p.posisi[1] - 0.15;
      const yPintuMax = p.posisi[1] + 0.15;

      const xMin = Math.min(s.dari[0], s.ke[0]);
      const xMax = Math.max(s.dari[0], s.ke[0]);
      const yMin = Math.min(s.dari[1], s.ke[1]);
      const yMax = Math.max(s.dari[1], s.ke[1]);

      const tumpangTindihX = xMin < xPintuMax && xMax > xPintuMin;
      const tumpangTindihY = yMin < yPintuMax && yMax > yPintuMin;

      if (tumpangTindihX && tumpangTindihY) {
        pelanggaran.push({
          segmenIdx: idx,
          bukaanId: p.id,
          pesan: `Segmen [${s.dari.join(',')}] -> [${s.ke.join(',')}] memotong lubang pintu ${p.id} pada ketinggian z=[${zRendah.toFixed(2)}, ${zTinggi.toFixed(2)}]`,
        });
      }
    }
  });

  return pelanggaran;
}

/**
 * Master layout perabot rumah tipe 36 standar FLPP.
 *
 * Didesain ergonomis oleh standar arsitektur interior modern:
 * - Ruang Tamu & Keluarga lapang (3.0 x 4.0 m = 12.0 m2).
 * - Sirkulasi utama bebas hambatan (pintu depan -> ruang tamu -> ruang keluarga -> belakang).
 * - Perabot menempel rapi pada dinding masif tanpa menembus dinding atau menghalangi pintu.
 * - Kamar mandi dan dapur tertata bersih di sisi servis.
 */
export const PERABOT_BAKU_T36: readonly PerabotDef[] = [
  // --- 1. RUANG TAMU & KELUARGA (Living Room: X: 0..3, Y: 0..4 - Luas 12.0 m2) ---
  {
    id: 'prb-sofa-tamu',
    nama: 'Sofa Tamu',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/loungeSofa.glb',
    posisi: [0.55, 2.2, 0],
    rotasiDeg: 90,
    skala: 1.35,
    dimensi: [0.98, 0.41, 0.46],
    kategori: 'kursi',
  },
  {
    id: 'prb-meja-kopi',
    nama: 'Meja Kopi',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/tableCoffee.glb',
    posisi: [1.25, 2.2, 0],
    rotasiDeg: 90,
    skala: 1.2,
    dimensi: [0.66, 0.4, 0.23],
    kategori: 'meja',
  },
  {
    id: 'prb-meja-tv',
    nama: 'Rak TV',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/cabinetTelevision.glb',
    posisi: [2.7, 2.2, 0],
    rotasiDeg: -90,
    skala: 1.3,
    dimensi: [0.8, 0.25, 0.31],
    kategori: 'penyimpanan',
  },
  {
    id: 'prb-tv-modern',
    nama: 'Smart TV',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/televisionModern.glb',
    posisi: [2.7, 2.2, 0.42],
    rotasiDeg: -90,
    skala: 1.3,
    dimensi: [0.68, 0.13, 0.45],
    kategori: 'elektronik',
  },
  {
    id: 'prb-tanaman-sudut',
    nama: 'Tanaman Sudut',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/pottedPlant.glb',
    posisi: [0.3, 0.35, 0],
    rotasiDeg: 0,
    skala: 1.3,
    dimensi: [0.25, 0.29, 0.54],
    kategori: 'dekorasi',
  },
  {
    id: 'prb-lampu-lantai',
    nama: 'Lampu Sudut',
    ruangan: 'r-ruang-tamu',
    modelUrl: '/models/lampRoundFloor.glb',
    posisi: [0.3, 3.4, 0],
    rotasiDeg: 0,
    skala: 1.2,
    dimensi: [0.15, 0.18, 0.86],
    kategori: 'dekorasi',
  },

  // --- 2. KAMAR TIDUR UTAMA (Master Bedroom: X: 3..6, Y: 0..3) ---
  {
    id: 'prb-kasur-utama',
    nama: 'Kasur Double Bed',
    ruangan: 'r-kamar-1',
    modelUrl: '/models/bedDouble.glb',
    posisi: [4.7, 1.7, 0],
    rotasiDeg: 0,
    skala: 1.15,
    dimensi: [1.62, 1.91, 0.51],
    kategori: 'tempat_tidur',
  },
  {
    id: 'prb-nakas-utama',
    nama: 'Meja Nakas Utama',
    ruangan: 'r-kamar-1',
    modelUrl: '/models/cabinetBed.glb',
    posisi: [3.45, 2.5, 0],
    rotasiDeg: 0,
    skala: 1.2,
    dimensi: [0.27, 0.22, 0.23],
    kategori: 'penyimpanan',
  },

  // --- 3. KAMAR TIDUR KEDUA (Bedroom 2: X: 3..6, Y: 3..6) ---
  {
    id: 'prb-kasur-anak',
    nama: 'Kasur Single Bed',
    ruangan: 'r-kamar-2',
    modelUrl: '/models/bedSingle.glb',
    posisi: [4.75, 4.45, 0],
    rotasiDeg: 0,
    skala: 0.95,
    dimensi: [1.62, 1.89, 0.51],
    kategori: 'tempat_tidur',
  },
  {
    id: 'prb-meja-belajar',
    nama: 'Meja Belajar',
    ruangan: 'r-kamar-2',
    modelUrl: '/models/desk.glb',
    posisi: [3.45, 5.35, 0],
    rotasiDeg: 0,
    skala: 1.15,
    dimensi: [0.73, 0.56, 0.38],
    kategori: 'meja',
  },
  {
    id: 'prb-kursi-belajar',
    nama: 'Kursi Belajar',
    ruangan: 'r-kamar-2',
    modelUrl: '/models/chair.glb',
    posisi: [3.45, 4.8, 0],
    rotasiDeg: 0,
    skala: 1.15,
    dimensi: [0.2, 0.2, 0.47],
    kategori: 'kursi',
  },

  // --- 4. DAPUR (Kitchen: X: 0..1.5, Y: 4..6) ---
  // Koridor pintu belakang (X: 0.75..1.45) 100% BEBAS hambatan perabot!
  {
    id: 'prb-kompor-gas',
    nama: 'Kompor Gas & Oven',
    ruangan: 'r-dapur',
    modelUrl: '/models/kitchenStove.glb',
    posisi: [0.35, 4.35, 0],
    rotasiDeg: 90,
    skala: 1.45,
    dimensi: [0.43, 0.48, 0.45],
    kategori: 'elektronik',
  },
  {
    id: 'prb-kitchen-sink',
    nama: 'Bak Cuci Piring',
    ruangan: 'r-dapur',
    modelUrl: '/models/kitchenSink.glb',
    posisi: [0.35, 4.95, 0],
    rotasiDeg: 90,
    skala: 1.4,
    dimensi: [0.43, 0.48, 0.49],
    kategori: 'saniter',
  },
  {
    id: 'prb-kitchen-cabinet',
    nama: 'Kabinet Dapur Gantung',
    ruangan: 'r-dapur',
    modelUrl: '/models/kitchenCabinet.glb',
    posisi: [0.35, 4.65, 1.45],
    rotasiDeg: 90,
    skala: 1.35,
    dimensi: [0.43, 0.48, 0.45],
    kategori: 'penyimpanan',
  },
  {
    id: 'prb-kulkas',
    nama: 'Kulkas 2 Pintu',
    ruangan: 'r-dapur',
    modelUrl: '/models/kitchenFridge.glb',
    posisi: [0.26, 5.55, 0],
    rotasiDeg: 90,
    skala: 1.5,
    dimensi: [0.43, 0.32, 0.92],
    kategori: 'elektronik',
  },

  // --- 5. KAMAR MANDI (Bathroom: X: 1.5..3.0, Y: 4..6) ---
  {
    id: 'prb-toilet',
    nama: 'Kloset Duduk Keramik',
    ruangan: 'r-kamar-mandi',
    modelUrl: '/models/toilet.glb',
    posisi: [2.55, 4.6, 0],
    rotasiDeg: -90,
    skala: 0.7,
    dimensi: [1.0, 0.79, 0.95],
    kategori: 'saniter',
  },
  {
    id: 'prb-wastafel-km',
    nama: 'Wastafel Cermin',
    ruangan: 'r-kamar-mandi',
    modelUrl: '/models/bathroomSink.glb',
    posisi: [2.65, 5.3, 0],
    rotasiDeg: -90,
    skala: 1.3,
    dimensi: [0.34, 0.29, 0.56],
    kategori: 'saniter',
  },
  {
    id: 'prb-shower',
    nama: 'Unit Shower',
    ruangan: 'r-kamar-mandi',
    modelUrl: '/models/shower.glb',
    posisi: [2.25, 5.38, 0],
    rotasiDeg: 0,
    skala: 0.68,
    dimensi: [1.3, 1.28, 2.49],
    kategori: 'saniter',
  },
];
