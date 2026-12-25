/**
 * Sirkuit listrik dan jalur pipa as-built untuk template tipe36-v1.
 *
 * F021: setiap segmen punya koordinat 3D nyata, bukan garis skematik.
 * F130: segmen dinding menempel dinding masif (jarak < 0.16m).
 * F131: anti-clash bukaan pintu -- tidak ada kabel atau pipa yang melintang
 * di lubang pintu di antara z=0.06m dan z=2.1m (wajib lewat bawah lantai atau plafon).
 *
 * Koordinat: [x, y, z]. z = ketinggian dari lantai.
 * Panel ada di [0.08, 2.0, 1.5] di dinding barat ruang tamu.
 */
import type { Pipa, Sirkuit } from '../shared/src/schema.ts';

const P: readonly [number, number, number] = [0.08, 2.0, 1.5];

export const SIRKUIT_BAKU_T36: readonly Sirkuit[] = [
  {
    id: 'c-penerangan',
    nama: 'Penerangan',
    mcbAmpere: 6,
    kabel: { tipe: 'NYM', luasMm2: 1.5 },
    penerangan: true,
    segmen: [
      { dari: P, ke: [0.08, 2.0, 2.75], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
      { dari: [0.08, 2.0, 2.75], ke: [1.5, 2.0, 2.75], jalur: 'plafon', ruangan: 'r-ruang-tamu' },
      { dari: [1.5, 2.0, 2.75], ke: [4.5, 1.5, 2.75], jalur: 'plafon', ruangan: 'r-kamar-1' },
      { dari: [1.5, 2.0, 2.75], ke: [4.5, 4.5, 2.75], jalur: 'plafon', ruangan: 'r-kamar-2' },
      { dari: [1.5, 2.0, 2.75], ke: [0.75, 5.0, 2.75], jalur: 'plafon', ruangan: 'r-dapur' },
      { dari: [1.5, 2.0, 2.75], ke: [2.25, 5.0, 2.75], jalur: 'plafon', ruangan: 'r-kamar-mandi' },
      // F129: tap sakelar dari riser utama menuju samping pintu depan
      { dari: [0.08, 2.0, 1.6], ke: [0.4, 0.08, 1.4], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
    ],
    titikBeban: [
      { id: 't-lampu-tamu', jenis: 'lampu', posisi: [1.5, 2.0, 2.75], ruangan: 'r-ruang-tamu', vaNominal: 18, kontrolSlotId: null },
      { id: 't-lampu-kamar-1', jenis: 'lampu', posisi: [4.5, 1.5, 2.75], ruangan: 'r-kamar-1', vaNominal: 12, kontrolSlotId: null },
      { id: 't-lampu-kamar-2', jenis: 'lampu', posisi: [4.5, 4.5, 2.75], ruangan: 'r-kamar-2', vaNominal: 12, kontrolSlotId: null },
      { id: 't-lampu-dapur', jenis: 'lampu', posisi: [0.75, 5.0, 2.75], ruangan: 'r-dapur', vaNominal: 12, kontrolSlotId: null },
      { id: 't-lampu-km', jenis: 'lampu', posisi: [2.25, 5.0, 2.75], ruangan: 'r-kamar-mandi', vaNominal: 9, kontrolSlotId: null },
      { id: 't-sakelar-tamu', jenis: 'sakelar', posisi: [0.4, 0.08, 1.4], ruangan: 'r-ruang-tamu', vaNominal: 0, kontrolSlotId: null },
    ],
  },
  {
    id: 'c-outlet',
    nama: 'Outlet Ruang Tamu dan Kamar',
    mcbAmpere: 10,
    kabel: { tipe: 'NYM', luasMm2: 2.5 },
    penerangan: false,
    segmen: [
      { dari: P, ke: [0.08, 2.0, 0.05], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
      // Trunk lantai di bawah rabat beton (z=0.05) melintasi ruang tamu ke dinding timur
      { dari: [0.08, 2.0, 0.05], ke: [2.9, 2.0, 0.05], jalur: 'lantai', ruangan: 'r-ruang-tamu' },
      // Tap ke kamar 1 menyusuri dinding masif (x=2.5 pada trunk)
      { dari: [2.5, 2.0, 0.05], ke: [3.1, 2.0, 0.35], jalur: 'dinding', ruangan: 'r-kamar-1' },
      // Tap ke kamar 2 menyusuri dinding masif (x=2.7 pada trunk, selisih 0.2m sesuai F026)
      { dari: [2.7, 2.0, 0.05], ke: [3.1, 3.1, 0.35], jalur: 'dinding', ruangan: 'r-kamar-2' },
      // Outlet ruang tamu menempel dinding timur (sejajar meja TV)
      { dari: [2.9, 2.0, 0.05], ke: [2.9, 2.2, 0.05], jalur: 'lantai', ruangan: 'r-ruang-tamu' },
      { dari: [2.9, 2.2, 0.05], ke: [2.9, 2.2, 0.35], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
    ],
    titikBeban: [
      { id: 't-outlet-tamu-1', jenis: 'outlet', posisi: [2.9, 2.2, 0.35], ruangan: 'r-ruang-tamu', vaNominal: 350, kontrolSlotId: null },
      { id: 't-outlet-kamar-1', jenis: 'outlet', posisi: [3.1, 2.0, 0.35], ruangan: 'r-kamar-1', vaNominal: 350, kontrolSlotId: null },
      { id: 't-outlet-kamar-2', jenis: 'outlet', posisi: [3.1, 3.1, 0.35], ruangan: 'r-kamar-2', vaNominal: 350, kontrolSlotId: null },
    ],
  },
  {
    id: 'c-dapur',
    nama: 'Dapur',
    mcbAmpere: 10,
    kabel: { tipe: 'NYM', luasMm2: 2.5 },
    penerangan: false,
    segmen: [
      // F131: Dari panel turun ke bawah lantai (z=0.05), melintas ke dapur
      { dari: P, ke: [0.08, 2.0, 0.05], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
      { dari: [0.08, 2.0, 0.05], ke: [0.08, 4.2, 0.05], jalur: 'lantai', ruangan: 'r-ruang-tamu' },
      // Naik ke dinding barat dapur di atas meja kerja (z=1.1)
      { dari: [0.08, 4.2, 0.05], ke: [0.08, 4.2, 1.1], jalur: 'dinding', ruangan: 'r-dapur' },
      { dari: [0.08, 4.2, 1.1], ke: [0.08, 4.6, 1.1], jalur: 'dinding', ruangan: 'r-dapur' },
      // Stop kontak rice cooker di meja dapur
      { dari: [0.08, 4.6, 1.1], ke: [0.08, 5.2, 1.1], jalur: 'dinding', ruangan: 'r-dapur' },
      // Stop kontak kulkas
      { dari: [0.08, 5.2, 1.1], ke: [0.08, 5.6, 1.1], jalur: 'dinding', ruangan: 'r-dapur' },
      { dari: [0.08, 5.6, 1.1], ke: [0.08, 5.6, 0.4], jalur: 'dinding', ruangan: 'r-dapur' },
    ],
    titikBeban: [
      { id: 't-outlet-dapur-1', jenis: 'outlet', posisi: [0.08, 4.6, 1.1], ruangan: 'r-dapur', vaNominal: 450, kontrolSlotId: null },
      { id: 't-outlet-kulkas', jenis: 'outlet', posisi: [0.08, 5.6, 0.4], ruangan: 'r-dapur', vaNominal: 150, kontrolSlotId: null },
      { id: 't-outlet-dapur-ricecooker', jenis: 'outlet', posisi: [0.08, 5.2, 1.1], ruangan: 'r-dapur', vaNominal: 300, kontrolSlotId: 's-plug-ricecooker' },
    ],
  },
  {
    id: 'c-pompa',
    nama: 'Pompa Air dan Kamar Mandi',
    mcbAmpere: 6,
    kabel: { tipe: 'NYM', luasMm2: 2.5 },
    penerangan: false,
    segmen: [
      // F131: Jalur lantai dari panel melintasi ruang tamu langsung ke sudut kamar mandi
      { dari: P, ke: [0.08, 2.0, 0.05], jalur: 'dinding', ruangan: 'r-ruang-tamu' },
      { dari: [0.08, 2.0, 0.05], ke: [2.9, 2.0, 0.05], jalur: 'lantai', ruangan: 'r-ruang-tamu' },
      { dari: [2.9, 2.0, 0.05], ke: [2.9, 5.85, 0.05], jalur: 'lantai', ruangan: 'r-kamar-mandi' },
      { dari: [2.9, 5.85, 0.05], ke: [2.9, 5.85, 0.6], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
    ],
    titikBeban: [
      { id: 't-pompa', jenis: 'pompa', posisi: [2.9, 5.85, 0.6], ruangan: 'r-kamar-mandi', vaNominal: 250, kontrolSlotId: null },
    ],
  },
];

export const PIPA_BAKU_T36: readonly Pipa[] = [
  {
    id: 'p-bersih-utama',
    jenis: 'air_bersih',
    diameterInci: 0.5,
    bahan: 'PVC',
    menujuSeptic: null,
    segmen: [
      // 1. Riser dari pompa air di sudut timur kamar mandi (x=2.9, y=5.85)
      { dari: [2.9, 5.85, 0.6], ke: [2.9, 5.85, 0.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      // 2. Ke wastafel kamar mandi (sejajar wastafel di x=2.65, y=5.3)
      { dari: [2.9, 5.85, 0.85], ke: [2.9, 5.3, 0.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      { dari: [2.9, 5.3, 0.85], ke: [2.65, 5.3, 0.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      // 3. Ke unit shower mandi
      { dari: [2.9, 5.85, 0.85], ke: [2.25, 5.85, 0.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      { dari: [2.25, 5.85, 0.85], ke: [2.25, 5.85, 1.9], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      // 4. Menyusuri dinding selatan ke dapur (di bawah lantai z=0.05 agar lolos bukaan)
      { dari: [2.25, 5.85, 0.85], ke: [2.25, 5.85, 0.05], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      { dari: [2.25, 5.85, 0.05], ke: [0.35, 5.85, 0.05], jalur: 'lantai', ruangan: 'r-dapur' },
      // 5. Naik di dalam dinding ke keran bak cuci piring (z=0.95, sejajar bak di y=4.95)
      { dari: [0.35, 5.85, 0.05], ke: [0.35, 4.95, 0.05], jalur: 'lantai', ruangan: 'r-dapur' },
      { dari: [0.35, 4.95, 0.05], ke: [0.35, 4.95, 0.95], jalur: 'dinding', ruangan: 'r-dapur' },
    ],
    keluaran: [
      { id: 'o-keran-dapur', jenis: 'keran', posisi: [0.35, 4.95, 0.95], ruangan: 'r-dapur' },
      { id: 'o-keran-km', jenis: 'keran', posisi: [2.65, 5.3, 0.85], ruangan: 'r-kamar-mandi' },
      { id: 'o-shower-km', jenis: 'shower', posisi: [2.25, 5.85, 1.9], ruangan: 'r-kamar-mandi' },
    ],
  },
  {
    id: 'p-kotor-km',
    jenis: 'air_kotor',
    diameterInci: 4,
    bahan: 'PVC',
    menujuSeptic: 'st-01',
    segmen: [
      // Kloset turun vertikal ke bawah plat lantai (sejajar kloset x=2.55)
      { dari: [2.55, 4.6, 0.0], ke: [2.55, 4.6, -0.4], jalur: 'tanam', ruangan: 'r-kamar-mandi' },
      // Floor drain kamar mandi
      { dari: [2.25, 5.85, 0.0], ke: [2.25, 5.85, -0.4], jalur: 'tanam', ruangan: 'r-kamar-mandi' },
      { dari: [2.55, 4.6, -0.4], ke: [2.25, 5.85, -0.4], jalur: 'tanam', ruangan: 'r-kamar-mandi' },
      // Tembus keluar dinding belakang
      { dari: [2.25, 5.85, -0.4], ke: [2.25, 6.2, -0.4], jalur: 'tanam', ruangan: 'r-kamar-mandi' },
      // Jalur tanam luar ke septic tank
      { dari: [2.25, 6.2, -0.4], ke: [4.5, 8.2, -1.0], jalur: 'tanam', ruangan: 'luar' },
    ],
    keluaran: [
      { id: 'o-kloset', jenis: 'kloset', posisi: [2.55, 4.6, 0.0], ruangan: 'r-kamar-mandi' },
      { id: 'o-fd-km', jenis: 'floor_drain', posisi: [2.25, 5.85, 0.0], ruangan: 'r-kamar-mandi' },
    ],
  },
  {
    id: 'p-kotor-dapur',
    jenis: 'air_kotor',
    diameterInci: 2,
    bahan: 'PVC',
    menujuSeptic: null,
    segmen: [
      { dari: [0.35, 4.95, 0.0], ke: [0.35, 4.95, -0.3], jalur: 'tanam', ruangan: 'r-dapur' },
      { dari: [0.35, 4.95, -0.3], ke: [0.35, 6.4, -0.3], jalur: 'tanam', ruangan: 'r-dapur' },
    ],
    keluaran: [
      { id: 'o-fd-dapur', jenis: 'floor_drain', posisi: [0.35, 4.95, 0.0], ruangan: 'r-dapur' },
    ],
  },
  {
    id: 'p-isap-sumur',
    jenis: 'air_bersih',
    diameterInci: 1,
    bahan: 'PVC',
    menujuSeptic: null,
    segmen: [
      // Dari dasar sumur gali z=-2.0m naik vertikal ke leher sumur bawah tanah z=-0.4m
      { dari: [1.2, 9.0, -2.0], ke: [1.2, 9.0, -0.4], jalur: 'tanam', ruangan: 'luar' },
      // Pipa tanam bawah tanah melintasi halaman belakang ke pompa
      { dari: [1.2, 9.0, -0.4], ke: [2.9, 9.0, -0.4], jalur: 'tanam', ruangan: 'luar' },
      { dari: [2.9, 9.0, -0.4], ke: [2.9, 5.85, -0.4], jalur: 'tanam', ruangan: 'luar' },
      // Naik menembus plat lantai ke inlet pompa air
      { dari: [2.9, 5.85, -0.4], ke: [2.9, 5.85, 0.6], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
    ],
    keluaran: [],
  },
  {
    id: 'p-tandon-atap',
    jenis: 'air_bersih',
    diameterInci: 0.75,
    bahan: 'PVC',
    menujuSeptic: null,
    segmen: [
      // Riser pengisi: dari pompa air z=0.6m naik vertikal menempel dinding ke plafon z=2.85m
      { dari: [2.9, 5.85, 0.6], ke: [2.9, 5.85, 2.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
      // Melintasi struktur atap menuju toren di atas [4.8, 5.2]
      { dari: [2.9, 5.85, 2.85], ke: [4.8, 5.2, 2.85], jalur: 'plafon', ruangan: 'r-kamar-mandi' },
      // Naik ke puncak tandon air (inlet toren di z=4.15m)
      { dari: [4.8, 5.2, 2.85], ke: [4.8, 5.2, 4.15], jalur: 'plafon', ruangan: 'r-kamar-mandi' },
      // Pipa distribusi gravitasi (downcomer): dari dasar tandon z=3.15m turun ke plafon z=2.4m
      { dari: [4.8, 5.2, 3.15], ke: [4.8, 5.2, 2.4], jalur: 'plafon', ruangan: 'r-kamar-mandi' },
      // Terhubung ke manifold distribusi air bersih kamar mandi & dapur
      { dari: [4.8, 5.2, 2.4], ke: [2.9, 5.85, 2.4], jalur: 'plafon', ruangan: 'r-kamar-mandi' },
      { dari: [2.9, 5.85, 2.4], ke: [2.9, 5.85, 0.85], jalur: 'dinding', ruangan: 'r-kamar-mandi' },
    ],
    keluaran: [],
  },
];
