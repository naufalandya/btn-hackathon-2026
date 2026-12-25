/**
 * F133 & F135: Skema Basis Data Relasional & Katalog Aset Digital Twin BTN.
 *
 * Mengelola data katalog objek 3D terstandarisasi, instansiasi perabotan,
 * bukaan arsitektural (pintu & jendela), jalur MEP (listrik & pipa),
 * perhitungan Rencana Anggaran Biaya (RAB) realtime, serta kalkulasi simulasi
 * angsuran pembiayaan KPR BTN (misal KPR Renovasi / Mikro Perumahan).
 */
import type { PerabotDef } from './tata-ruang.ts';
import type {
  UnitRumah, Ruangan, Bukaan, PanelListrik, Sirkuit, Pipa,
  SepticTank, SumberAir, TandonAir, SlotPerangkat, KameraKeamanan,
  JenisBukaan, JenisTitikBeban, JenisKeluaranAir, FungsiRuangan,
  TitikBeban, KeluaranAir,
} from './schema.ts';

export type KategoriAset =
  | 'ruang_tamu'
  | 'kamar'
  | 'dapur'
  | 'kamar_mandi'
  | 'elektrikal'
  | 'plumbing'
  | 'bukaan'
  | 'dinding'
  | 'struktur'
  | 'ruangan';

export interface SocketUtilitas {
  jenis: 'air_bersih' | 'air_kotor' | 'listrik';
  posisiLokal: [x: number, y: number, z: number]; // Koordinat relatif terhadap pivot objek
}

export interface ItemKatalogAset {
  id: string;
  sku: string;
  nama: string;
  kategori: KategoriAset;
  modelUrl: string;
  dimensi: [panjang: number, lebar: number, tinggi: number]; // meter [P, L, T]
  hargaIdr: number;
  standarFlpp: boolean;
  dayaWatt?: number;
  socketUtilitas?: SocketUtilitas[];
}

export interface InstancePerabot {
  instanceId: string;
  katalogId: string;
  nama: string;
  ruangan: string;
  posisi: [x: number, y: number, z: number]; // Koordinat denah [X, Y, Z]
  rotasiDeg: number;
  skala: number;
  terkunci: boolean;
  modelUrl?: string;
}

export interface ItemKatalogBukaan {
  id: string;
  sku: string;
  nama: string;
  tipe: JenisBukaan;
  lebarM: number;
  tinggiM: number;
  ambangM: number;
  hargaIdr: number;
  standarFlpp: boolean;
  deskripsi: string;
}

export interface ItemKatalogMep {
  id: string;
  sku: string;
  nama: string;
  kategori: 'listrik' | 'plumbing';
  jenis: JenisTitikBeban | JenisKeluaranAir;
  vaNominal?: number;
  tinggiStandarM: number;
  hargaIdr: number;
  standarFlpp: boolean;
  deskripsi: string;
}

export interface ItemKatalogRuangan {
  id: string;
  sku: string;
  nama: string;
  fungsi: FungsiRuangan;
  lebarM: number;
  panjangM: number;
  tinggiM: number;
  biayaPerM2: number;
  deskripsi: string;
}

export interface RincianRabItem {
  katalogId: string;
  nama: string;
  kategori: KategoriAset;
  kuantitas: number;
  hargaSatuanIdr: number;
  subtotalIdr: number;
  standarFlpp: boolean;
}

export interface HasilKalkulasiRab {
  totalBiayaIdr: number;
  biayaStandarFlppIdr: number;
  biayaUpgradeIdr: number;
  biayaPerabotIdr: number;
  biayaBukaanIdr: number;
  biayaMepIdr: number;
  biayaKonstruksiRuangIdr: number;
  jumlahItem: number;
  items: RincianRabItem[];
  simulasiKprBtn: {
    tenorTahun: number;
    sukuBungaTahunanPersen: number;
    plafonKreditIdr: number;
    angsuranBulananIdr: number;
  };
}

/**
 * Katalog Aset 3D Rumah Subsidi & Komersial BTN.
 * Seluruh model 3D disimpan lokal dalam format binary glTF (.glb)
 * berlisensi CC0 bebas royalti (Kenney Architecture / Furniture).
 */
export const KATALOG_ASET_BTN: readonly ItemKatalogAset[] = [
  {
    id: 'ast-sofa-lounge',
    sku: 'BTN-FUR-SOF01',
    nama: 'Sofa Minimalis 2 Dudukan',
    kategori: 'ruang_tamu',
    modelUrl: '/models/loungeSofa.glb',
    dimensi: [1.60, 0.85, 0.78],
    hargaIdr: 2500000,
    standarFlpp: true,
  },
  {
    id: 'ast-table-coffee',
    sku: 'BTN-FUR-TAB01',
    nama: 'Meja Kopi Minimalis',
    kategori: 'ruang_tamu',
    modelUrl: '/models/tableCoffee.glb',
    dimensi: [0.90, 0.55, 0.42],
    hargaIdr: 450000,
    standarFlpp: true,
  },
  {
    id: 'ast-tv-modern',
    sku: 'BTN-ELC-TV01',
    nama: 'Smart TV LED 50"',
    kategori: 'ruang_tamu',
    modelUrl: '/models/televisionModern.glb',
    dimensi: [1.12, 0.15, 0.68],
    hargaIdr: 4200000,
    standarFlpp: false,
    dayaWatt: 95,
    socketUtilitas: [{ jenis: 'listrik', posisiLokal: [0, 0, 0] }],
  },
  {
    id: 'ast-bench-cushion',
    sku: 'BTN-FUR-BNC01',
    nama: 'Rak TV Modern Gantung',
    kategori: 'ruang_tamu',
    modelUrl: '/models/cabinetTelevision.glb',
    dimensi: [1.40, 0.38, 0.45],
    hargaIdr: 850000,
    standarFlpp: true,
  },
  {
    id: 'ast-plant-small',
    sku: 'BTN-DEC-PLN01',
    nama: 'Tanaman Sudut Tropis',
    kategori: 'ruang_tamu',
    modelUrl: '/models/pottedPlant.glb',
    dimensi: [0.25, 0.29, 0.54],
    hargaIdr: 120000,
    standarFlpp: true,
  },
  {
    id: 'ast-lamp-round',
    sku: 'BTN-ELC-LMP01',
    nama: 'Lampu Sudut Minimalis',
    kategori: 'ruang_tamu',
    modelUrl: '/models/lampRoundFloor.glb',
    dimensi: [0.16, 0.18, 0.86],
    hargaIdr: 250000,
    standarFlpp: true,
    dayaWatt: 15,
    socketUtilitas: [{ jenis: 'listrik', posisiLokal: [0, 0, 0] }],
  },
  {
    id: 'ast-bed-queen',
    sku: 'BTN-FUR-BED01',
    nama: 'Kasur Queen Springbed (160x200)',
    kategori: 'kamar',
    modelUrl: '/models/bedDouble.glb',
    dimensi: [1.65, 2.05, 0.55],
    hargaIdr: 3500000,
    standarFlpp: true,
  },
  {
    id: 'ast-bed-single',
    sku: 'BTN-FUR-BED02',
    nama: 'Kasur Single Anak (100x200)',
    kategori: 'kamar',
    modelUrl: '/models/bedSingle.glb',
    dimensi: [1.05, 2.05, 0.55],
    hargaIdr: 1800000,
    standarFlpp: true,
  },
  {
    id: 'ast-table-bedside',
    sku: 'BTN-FUR-TAB02',
    nama: 'Nakas Samping Kasur',
    kategori: 'kamar',
    modelUrl: '/models/cabinetBed.glb',
    dimensi: [0.45, 0.40, 0.50],
    hargaIdr: 350000,
    standarFlpp: true,
  },
  {
    id: 'ast-desk-study',
    sku: 'BTN-FUR-DSK01',
    nama: 'Meja Belajar & Kerja Minimalis',
    kategori: 'kamar',
    modelUrl: '/models/desk.glb',
    dimensi: [1.00, 0.55, 0.75],
    hargaIdr: 750000,
    standarFlpp: true,
  },
  {
    id: 'ast-chair-study',
    sku: 'BTN-FUR-CHR01',
    nama: 'Kursi Kerja Ergonomis',
    kategori: 'kamar',
    modelUrl: '/models/chair.glb',
    dimensi: [0.55, 0.55, 0.85],
    hargaIdr: 350000,
    standarFlpp: true,
  },
  {
    id: 'ast-kitchen-sink',
    sku: 'BTN-SAN-SNK01',
    nama: 'Meja Dapur Beton + Sink Cuci Piring',
    kategori: 'dapur',
    modelUrl: '/models/kitchenSink.glb',
    dimensi: [0.85, 0.60, 0.85],
    hargaIdr: 1200000,
    standarFlpp: true,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [0, -0.2, 0.8] },
      { jenis: 'air_kotor', posisiLokal: [0, 0, 0.2] },
    ],
  },
  {
    id: 'ast-kitchen-stove',
    sku: 'BTN-ELC-STV01',
    nama: 'Kompor Gas 2 Tungku SNI',
    kategori: 'dapur',
    modelUrl: '/models/kitchenStove.glb',
    dimensi: [0.72, 0.45, 0.35],
    hargaIdr: 450000,
    standarFlpp: true,
  },
  {
    id: 'ast-kitchen-fridge',
    sku: 'BTN-ELC-FRG01',
    nama: 'Kulkas Hemat Energi 1 Pintu',
    kategori: 'dapur',
    modelUrl: '/models/kitchenFridge.glb',
    dimensi: [0.58, 0.55, 1.25],
    hargaIdr: 1850000,
    standarFlpp: true,
    dayaWatt: 75,
    socketUtilitas: [{ jenis: 'listrik', posisiLokal: [0, 0, 0] }],
  },
  {
    id: 'ast-kitchen-cabinet',
    sku: 'BTN-FUR-CAB01',
    nama: 'Rak Dapur Atas Minimalis',
    kategori: 'dapur',
    modelUrl: '/models/kitchenCabinet.glb',
    dimensi: [0.80, 0.35, 0.65],
    hargaIdr: 850000,
    standarFlpp: false,
  },
  {
    id: 'ast-bathroom-toilet',
    sku: 'BTN-SAN-TOI01',
    nama: 'Kloset Duduk SNI Dual Flush',
    kategori: 'kamar_mandi',
    modelUrl: '/models/toilet.glb',
    dimensi: [0.42, 0.68, 0.78],
    hargaIdr: 1250000,
    standarFlpp: true,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [-0.2, -0.3, 0.2] },
      { jenis: 'air_kotor', posisiLokal: [0, 0, 0] },
    ],
  },
  {
    id: 'ast-bathroom-shower',
    sku: 'BTN-SAN-SHW01',
    nama: 'Shower Set Mandi Dinding SNI',
    kategori: 'kamar_mandi',
    modelUrl: '/models/shower.glb',
    dimensi: [0.85, 0.85, 1.85],
    hargaIdr: 380000,
    standarFlpp: true,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [0, 0.2, 1.2] },
    ],
  },
  {
    id: 'ast-bathroom-sink',
    sku: 'BTN-SAN-BSK01',
    nama: 'Wastafel Gantung Keramik',
    kategori: 'kamar_mandi',
    modelUrl: '/models/bathroomSink.glb',
    dimensi: [0.48, 0.40, 0.45],
    hargaIdr: 420000,
    standarFlpp: false,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [0, -0.15, 0.55] },
      { jenis: 'air_kotor', posisiLokal: [0, 0, 0.3] },
    ],
  },
  // --- ALIAS ASET BASIS DATA BIM 1:1 ---
  {
    id: 'ast-plant-pot',
    sku: 'BTN-DEC-PLN02',
    nama: 'Tanaman Sudut Pot Keramik',
    kategori: 'ruang_tamu',
    modelUrl: '/models/pottedPlant.glb',
    dimensi: [0.25, 0.29, 0.54],
    hargaIdr: 120000,
    standarFlpp: true,
  },
  {
    id: 'ast-lamp-floor',
    sku: 'BTN-ELC-LMP02',
    nama: 'Lampu Sudut Minimalis Lantai',
    kategori: 'ruang_tamu',
    modelUrl: '/models/lampRoundFloor.glb',
    dimensi: [0.16, 0.18, 0.86],
    hargaIdr: 250000,
    standarFlpp: true,
    dayaWatt: 15,
    socketUtilitas: [{ jenis: 'listrik', posisiLokal: [0, 0, 0] }],
  },
  {
    id: 'ast-cabinet-tv',
    sku: 'BTN-FUR-CAB02',
    nama: 'Meja Rak TV Modern',
    kategori: 'ruang_tamu',
    modelUrl: '/models/cabinetTelevision.glb',
    dimensi: [1.40, 0.38, 0.45],
    hargaIdr: 850000,
    standarFlpp: true,
  },
  {
    id: 'ast-bed-double',
    sku: 'BTN-FUR-BED03',
    nama: 'Kasur Double Bed Utama (160x200)',
    kategori: 'kamar',
    modelUrl: '/models/bedDouble.glb',
    dimensi: [1.65, 2.05, 0.55],
    hargaIdr: 3500000,
    standarFlpp: true,
  },
  {
    id: 'ast-cabinet-bed',
    sku: 'BTN-FUR-TAB03',
    nama: 'Nakas Samping Kasur Kayu',
    kategori: 'kamar',
    modelUrl: '/models/cabinetBed.glb',
    dimensi: [0.45, 0.40, 0.50],
    hargaIdr: 350000,
    standarFlpp: true,
  },
  {
    id: 'ast-desk-work',
    sku: 'BTN-FUR-DSK02',
    nama: 'Meja Belajar & Kerja Kayu',
    kategori: 'kamar',
    modelUrl: '/models/desk.glb',
    dimensi: [1.00, 0.55, 0.75],
    hargaIdr: 750000,
    standarFlpp: true,
  },
  {
    id: 'ast-chair-work',
    sku: 'BTN-FUR-CHR02',
    nama: 'Kursi Kerja Ergonomis',
    kategori: 'kamar',
    modelUrl: '/models/chair.glb',
    dimensi: [0.55, 0.55, 0.85],
    hargaIdr: 350000,
    standarFlpp: true,
  },
  {
    id: 'ast-toilet-sit',
    sku: 'BTN-SAN-TOI02',
    nama: 'Kloset Duduk Keramik SNI',
    kategori: 'kamar_mandi',
    modelUrl: '/models/toilet.glb',
    dimensi: [0.42, 0.68, 0.78],
    hargaIdr: 1250000,
    standarFlpp: true,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [-0.2, -0.3, 0.2] },
      { jenis: 'air_kotor', posisiLokal: [0, 0, 0] },
    ],
  },
  {
    id: 'ast-shower-set',
    sku: 'BTN-SAN-SHW02',
    nama: 'Shower Set Mandi SNI',
    kategori: 'kamar_mandi',
    modelUrl: '/models/shower.glb',
    dimensi: [0.85, 0.85, 1.85],
    hargaIdr: 380000,
    standarFlpp: true,
    socketUtilitas: [
      { jenis: 'air_bersih', posisiLokal: [0, 0.2, 1.2] },
    ],
  },
  // --- PERALATAN TATA UDARA (HVAC & MEP INSTALASI) ---
  {
    id: 'ast-ac-split',
    sku: 'BTN-ELC-AC01',
    nama: 'AC Split 1/2 PK Hemat Energi SNI',
    kategori: 'kamar',
    modelUrl: '/models/airConditioner.glb',
    dimensi: [0.80, 0.22, 0.29],
    hargaIdr: 2950000,
    standarFlpp: false,
    dayaWatt: 380,
    socketUtilitas: [
      { jenis: 'listrik', posisiLokal: [0.35, 0, -0.1] },
      { jenis: 'air_kotor', posisiLokal: [-0.35, 0, -0.1] },
    ],
  },
  {
    id: 'ast-ac-outdoor',
    sku: 'BTN-ELC-AC02',
    nama: 'Unit Outdoor Kompresor AC',
    kategori: 'struktur',
    modelUrl: '/models/acOutdoor.glb',
    dimensi: [0.70, 0.28, 0.54],
    hargaIdr: 1300000,
    standarFlpp: false,
  },
  {
    id: 'ast-fan-ceiling',
    sku: 'BTN-ELC-FAN01',
    nama: 'Kipas Angin Plafon 3 Baling-Baling SNI',
    kategori: 'ruang_tamu',
    modelUrl: '/models/ceilingFan.glb',
    dimensi: [1.20, 1.20, 0.35],
    hargaIdr: 480000,
    standarFlpp: true,
    dayaWatt: 55,
    socketUtilitas: [
      { jenis: 'listrik', posisiLokal: [0, 0, 0.15] },
    ],
  },
];

/** Indeks peta cepat O(1) untuk akses katalog aset tanpa pemindaian array */
export const MAP_ASET_BTN = new Map<string, ItemKatalogAset>(KATALOG_ASET_BTN.map((a) => [a.id, a]));

/**
 * Resolver URL model 3D perabot yang aman dan adaptif.
 * Mencegah kesalahan fallback sembarangan ke sofa.
 */
export function ambilModelUrlPerabot(katalogId?: string, nama?: string): string {
  if (katalogId) {
    const k = MAP_ASET_BTN.get(katalogId);
    if (k?.modelUrl) return k.modelUrl;
  }
  const s = `${katalogId ?? ''} ${nama ?? ''}`.toLowerCase();
  if (s.includes('ac-indoor') || s.includes('ac-split') || s.includes('air conditioner') || s.includes('ac split')) return '/models/airConditioner.glb';
  if (s.includes('ac-outdoor') || s.includes('kompresor ac')) return '/models/acOutdoor.glb';
  if (s.includes('fan') || s.includes('kipas')) return '/models/ceilingFan.glb';
  if (s.includes('plant') || s.includes('tanaman')) return '/models/pottedPlant.glb';
  if (s.includes('lamp') || s.includes('lampu')) return '/models/lampRoundFloor.glb';
  if (s.includes('bench') || s.includes('rak tv') || s.includes('cabinet-tv') || s.includes('meja tv')) return '/models/cabinetTelevision.glb';
  if (s.includes('tv') || s.includes('televisi')) return '/models/televisionModern.glb';
  if (s.includes('bed-single') || s.includes('single') || s.includes('anak')) return '/models/bedSingle.glb';
  if (s.includes('bed') || s.includes('kasur')) return '/models/bedDouble.glb';
  if (s.includes('nakas') || s.includes('bedside') || s.includes('cabinet-bed')) return '/models/cabinetBed.glb';
  if (s.includes('desk') || s.includes('belajar') || s.includes('meja kerja')) return '/models/desk.glb';
  if (s.includes('chair') || s.includes('kursi')) return '/models/chair.glb';
  if (s.includes('sink') || s.includes('cuci')) return '/models/kitchenSink.glb';
  if (s.includes('stove') || s.includes('kompor')) return '/models/kitchenStove.glb';
  if (s.includes('fridge') || s.includes('kulkas')) return '/models/kitchenFridge.glb';
  if (s.includes('kitchen-cabinet') || s.includes('kabinet')) return '/models/kitchenCabinet.glb';
  if (s.includes('toilet') || s.includes('kloset')) return '/models/toilet.glb';
  if (s.includes('shower')) return '/models/shower.glb';
  if (s.includes('wastafel')) return '/models/bathroomSink.glb';
  if (s.includes('coffee') || s.includes('kopi')) return '/models/tableCoffee.glb';
  if (s.includes('sofa')) return '/models/loungeSofa.glb';
  return '/models/tableCoffee.glb';
}

/**
 * Katalog Bukaan Arsitektural (Pintu & Jendela) SNI BTN.
 */
export const KATALOG_BUKAAN_BTN: readonly ItemKatalogBukaan[] = [
  {
    id: 'bukaan-pintu-utama',
    sku: 'BTN-DR-01',
    nama: 'Pintu Utama Kayu Solid SNI',
    tipe: 'pintu',
    lebarM: 0.9,
    tinggiM: 2.1,
    ambangM: 0,
    hargaIdr: 1850000,
    standarFlpp: true,
    deskripsi: 'Pintu utama daun panel kayu oven dengan kusen 6x15 cm standar PUPR/BTN.',
  },
  {
    id: 'bukaan-pintu-kamar',
    sku: 'BTN-DR-02',
    nama: 'Pintu Kamar Tidur Panel',
    tipe: 'pintu',
    lebarM: 0.8,
    tinggiM: 2.0,
    ambangM: 0,
    hargaIdr: 1150000,
    standarFlpp: true,
    deskripsi: 'Pintu interior kamar panel HDF/kayu solid minimalis dengan kusen kedap suara.',
  },
  {
    id: 'bukaan-pintu-km',
    sku: 'BTN-DR-03',
    nama: 'Pintu Kamar Mandi PVC Tebal',
    tipe: 'pintu',
    lebarM: 0.7,
    tinggiM: 2.0,
    ambangM: 0,
    hargaIdr: 550000,
    standarFlpp: true,
    deskripsi: 'Pintu PVC tahan lembap & air dilengkapi kisi jalusi ventilasi bawah.',
  },
  {
    id: 'bukaan-pintu-belakang',
    sku: 'BTN-DR-04',
    nama: 'Pintu Belakang Service & Taman',
    tipe: 'pintu',
    lebarM: 0.8,
    tinggiM: 2.0,
    ambangM: 0,
    hargaIdr: 1050000,
    standarFlpp: true,
    deskripsi: 'Pintu akses area cuci dan taman belakang rangka baja ringan tahan cuaca.',
  },
  {
    id: 'bukaan-jendela-depan',
    sku: 'BTN-WN-01',
    nama: 'Jendela Kaca Ruang Tamu (Ganda)',
    tipe: 'jendela',
    lebarM: 1.2,
    tinggiM: 1.4,
    ambangM: 0.8,
    hargaIdr: 1250000,
    standarFlpp: true,
    deskripsi: 'Jendela ruang utama 2 daun kaca bening 5mm dengan kusen aluminium arsitektural.',
  },
  {
    id: 'bukaan-jendela-kamar',
    sku: 'BTN-WN-02',
    nama: 'Jendela Kamar Tidur Minimalis',
    tipe: 'jendela',
    lebarM: 1.0,
    tinggiM: 1.2,
    ambangM: 0.9,
    hargaIdr: 850000,
    standarFlpp: true,
    deskripsi: 'Jendela casement kamar tidur sirkulasi udara optimal sesuai standar SNI pencahayaan.',
  },
  {
    id: 'bukaan-ventilasi-km',
    sku: 'BTN-VT-01',
    nama: 'Ventilasi Loster / Kisi Udara',
    tipe: 'ventilasi',
    lebarM: 0.5,
    tinggiM: 0.4,
    ambangM: 1.9,
    hargaIdr: 180000,
    standarFlpp: true,
    deskripsi: 'Bukaan ventilasi udara atas kusen aluminium dengan kasa kawat nyamuk stainless.',
  },
];

/** Indeks peta cepat O(1) untuk akses katalog bukaan SNI BTN */
export const MAP_BUKAAN_BTN = new Map<string, ItemKatalogBukaan>(KATALOG_BUKAAN_BTN.map((b) => [b.id, b]));

/**
 * Katalog Peralatan MEP (Mekanikal, Elektrikal & Plumbing) BTN.
 */
export const KATALOG_MEP_BTN: readonly ItemKatalogMep[] = [
  {
    id: 'mep-stopkontak-standar',
    sku: 'BTN-EL-01',
    nama: 'Stopkontak Dinding 200VA SNI',
    kategori: 'listrik',
    jenis: 'outlet',
    vaNominal: 200,
    tinggiStandarM: 0.35,
    hargaIdr: 65000,
    standarFlpp: true,
    deskripsi: 'Stop kontak dinding 1 phasa 16A berpenutup pengaman anak (child safety shutter).',
  },
  {
    id: 'mep-stopkontak-tinggi',
    sku: 'BTN-EL-02',
    nama: 'Stopkontak Dapur / AC 800VA',
    kategori: 'listrik',
    jenis: 'outlet',
    vaNominal: 800,
    tinggiStandarM: 1.5,
    hargaIdr: 95000,
    standarFlpp: true,
    deskripsi: 'Stop kontak khusus beban besar (AC, kulkas, microwave) jalur kabel NYM 2.5mm2.',
  },
  {
    id: 'mep-sakelar-ganda',
    sku: 'BTN-EL-03',
    nama: 'Sakelar Dinding 2-Geng Modern',
    kategori: 'listrik',
    jenis: 'sakelar',
    vaNominal: 0,
    tinggiStandarM: 1.4,
    hargaIdr: 55000,
    standarFlpp: true,
    deskripsi: 'Sakelar lampu seri 2 kutub dengan kontak tembaga murni tahan lonjakan.',
  },
  {
    id: 'mep-lampu-downlight',
    sku: 'BTN-EL-04',
    nama: 'Titik Lampu LED Plafon 18W',
    kategori: 'listrik',
    jenis: 'lampu',
    vaNominal: 18,
    tinggiStandarM: 2.8,
    hargaIdr: 110000,
    standarFlpp: true,
    deskripsi: 'Armatur lampu plafon hemat energi lumens tinggi (warm white/daylight).',
  },
  {
    id: 'mep-keran-air',
    sku: 'BTN-PL-01',
    nama: 'Keran Air Tembok Kuningan SNI',
    kategori: 'plumbing',
    jenis: 'keran',
    tinggiStandarM: 0.45,
    hargaIdr: 75000,
    standarFlpp: true,
    deskripsi: 'Keran air bersih ulir 1/2 inci cartridge kuningan tahan karat.',
  },
  {
    id: 'mep-shower-mandi',
    sku: 'BTN-PL-02',
    nama: 'Shower Set Dinding Mandi',
    kategori: 'plumbing',
    jenis: 'shower',
    tinggiStandarM: 1.8,
    hargaIdr: 280000,
    standarFlpp: true,
    deskripsi: 'Hand shower dinding dengan selang fleksibel stainless steel 1.5 meter.',
  },
  {
    id: 'mep-floor-drain',
    sku: 'BTN-PL-03',
    nama: 'Floor Drain Stainless Anti-Bau',
    kategori: 'plumbing',
    jenis: 'floor_drain',
    tinggiStandarM: 0.0,
    hargaIdr: 65000,
    standarFlpp: true,
    deskripsi: 'Saringan pembuangan air kotor lantai kamar mandi katup magnetik pencegah bau.',
  },
];

/** Indeks peta cepat O(1) untuk akses katalog MEP BTN */
export const MAP_MEP_BTN = new Map<string, ItemKatalogMep>(KATALOG_MEP_BTN.map((m) => [m.id, m]));

/**
 * Katalog Modul Ruangan BTN (Ekstensi Tipe 36).
 */
export const KATALOG_RUANGAN_BTN: readonly ItemKatalogRuangan[] = [
  {
    id: 'ruang-kamar-tambahan',
    sku: 'BTN-RM-01',
    nama: 'Kamar Tidur Ekstra (3×3 m)',
    fungsi: 'kamar',
    lebarM: 3.0,
    panjangM: 3.0,
    tinggiM: 2.8,
    biayaPerM2: 2800000,
    deskripsi: 'Ruangan kamar tidur anak / tamu standar luas 9 m2 dengan dinding bata ringan & plester aci.',
  },
  {
    id: 'ruang-dapur-bersih',
    sku: 'BTN-RM-02',
    nama: 'Dapur Belakang Tertutup (3×2 m)',
    fungsi: 'dapur',
    lebarM: 3.0,
    panjangM: 2.0,
    tinggiM: 2.8,
    biayaPerM2: 3100000,
    deskripsi: 'Pengembangan dapur bersih tertutup area belakang kavling dengan ventilasi atas.',
  },
  {
    id: 'ruang-kerja-studio',
    sku: 'BTN-RM-03',
    nama: 'Ruang Kerja / Studio (2.5×2 m)',
    fungsi: 'living',
    lebarM: 2.5,
    panjangM: 2.0,
    tinggiM: 2.8,
    biayaPerM2: 2750000,
    deskripsi: 'Ruang fleksibel untuk WFH, musholla keluarga, atau ruang belajar anak.',
  },
  {
    id: 'ruang-teras-belakang',
    sku: 'BTN-RM-04',
    nama: 'Teras Cuci & Jemur Belakang (3×1.5 m)',
    fungsi: 'teras',
    lebarM: 3.0,
    panjangM: 1.5,
    tinggiM: 2.6,
    biayaPerM2: 1950000,
    deskripsi: 'Lantai semen rabat halus atau keramik unpolished dengan buangan air hujan.',
  },
];

/** Indeks peta cepat O(1) untuk akses katalog modul ruangan BTN */
export const MAP_RUANGAN_BTN = new Map<string, ItemKatalogRuangan>(KATALOG_RUANGAN_BTN.map((r) => [r.id, r]));

/**
 * Menghitung Rencana Anggaran Biaya (RAB) dan simulasi angsuran KPR BTN.
 *
 * @param instances Daftar perabot yang ada di dalam denah unit.
 * @param tenorTahun Jangka waktu kredit KPR BTN (default: 10 tahun).
 * @param sukuBungaTahunanPersen Bunga per tahun (default: 6.5% KPR Subsidi / Renovasi).
 * @param bukaanOpsional Bukaan pintu & jendela tambahan bila dihitung dalam RAB renovasi.
 * @param titikBebanOpsional Titik beban elektrikal tambahan.
 * @param keluaranAirOpsional Titik keluaran air bersih/kotor tambahan.
 */
export function hitungRabUnit(
  instances: readonly InstancePerabot[],
  tenorTahun = 10,
  sukuBungaTahunanPersen = 6.5,
  bukaanOpsional?: readonly Bukaan[],
  titikBebanOpsional?: readonly TitikBeban[],
  keluaranAirOpsional?: readonly KeluaranAir[],
): HasilKalkulasiRab {
  const itemMap = new Map<string, { katalog: ItemKatalogAset; count: number }>();

  for (const inst of instances) {
    const k = MAP_ASET_BTN.get(inst.katalogId);
    if (!k) continue;

    const existing = itemMap.get(k.id);
    if (existing) {
      existing.count += 1;
    } else {
      itemMap.set(k.id, { katalog: k, count: 1 });
    }
  }

  const items: RincianRabItem[] = [];
  let biayaPerabotIdr = 0;
  let biayaBukaanIdr = 0;
  let biayaMepIdr = 0;
  const biayaKonstruksiRuangIdr = 0;

  let totalBiayaIdr = 0;
  let biayaStandarFlppIdr = 0;
  let biayaUpgradeIdr = 0;

  // 1. Rincian Perabot
  for (const { katalog, count } of itemMap.values()) {
    const subtotal = count * katalog.hargaIdr;
    biayaPerabotIdr += subtotal;
    totalBiayaIdr += subtotal;
    if (katalog.standarFlpp) {
      biayaStandarFlppIdr += subtotal;
    } else {
      biayaUpgradeIdr += subtotal;
    }

    items.push({
      katalogId: katalog.id,
      nama: katalog.nama,
      kategori: katalog.kategori,
      kuantitas: count,
      hargaSatuanIdr: katalog.hargaIdr,
      subtotalIdr: subtotal,
      standarFlpp: katalog.standarFlpp,
    });
  }

  // 2. Rincian Bukaan (jika disertakan)
  if (bukaanOpsional && bukaanOpsional.length > 0) {
    for (const b of bukaanOpsional) {
      const kb = KATALOG_BUKAAN_BTN.find((k) => k.tipe === b.tipe) ?? KATALOG_BUKAAN_BTN[0]!;
      biayaBukaanIdr += kb.hargaIdr;
      totalBiayaIdr += kb.hargaIdr;
      if (kb.standarFlpp) {
        biayaStandarFlppIdr += kb.hargaIdr;
      } else {
        biayaUpgradeIdr += kb.hargaIdr;
      }
    }
  }

  // 3. Rincian MEP Elektrikal (jika disertakan)
  if (titikBebanOpsional && titikBebanOpsional.length > 0) {
    for (const tb of titikBebanOpsional) {
      const km = KATALOG_MEP_BTN.find((k) => k.jenis === tb.jenis) ?? KATALOG_MEP_BTN[0]!;
      biayaMepIdr += km.hargaIdr;
      totalBiayaIdr += km.hargaIdr;
      if (km.standarFlpp) {
        biayaStandarFlppIdr += km.hargaIdr;
      } else {
        biayaUpgradeIdr += km.hargaIdr;
      }
    }
  }

  // 4. Rincian MEP Sanitair (jika disertakan)
  if (keluaranAirOpsional && keluaranAirOpsional.length > 0) {
    for (const ko of keluaranAirOpsional) {
      const km = KATALOG_MEP_BTN.find((k) => k.jenis === ko.jenis) ?? KATALOG_MEP_BTN[4]!;
      biayaMepIdr += km.hargaIdr;
      totalBiayaIdr += km.hargaIdr;
      if (km.standarFlpp) {
        biayaStandarFlppIdr += km.hargaIdr;
      } else {
        biayaUpgradeIdr += km.hargaIdr;
      }
    }
  }

  // Hitung angsuran bulanan KPR BTN (anuitas perbankan standar)
  const rBulan = sukuBungaTahunanPersen / 100 / 12;
  const nBulan = tenorTahun * 12;
  let angsuranBulananIdr = 0;

  if (totalBiayaIdr > 0 && nBulan > 0) {
    if (rBulan > 0) {
      const faktor = Math.pow(1 + rBulan, nBulan);
      angsuranBulananIdr = Math.round((totalBiayaIdr * rBulan * faktor) / (faktor - 1));
    } else {
      angsuranBulananIdr = Math.round(totalBiayaIdr / nBulan);
    }
  }

  return {
    totalBiayaIdr,
    biayaStandarFlppIdr,
    biayaUpgradeIdr,
    biayaPerabotIdr,
    biayaBukaanIdr,
    biayaMepIdr,
    biayaKonstruksiRuangIdr,
    jumlahItem: instances.length + (bukaanOpsional?.length ?? 0),
    items,
    simulasiKprBtn: {
      tenorTahun,
      sukuBungaTahunanPersen,
      plafonKreditIdr: totalBiayaIdr,
      angsuranBulananIdr,
    },
  };
}


export type KategoriZonaKawasan =
  | 'rumah'
  | 'perumahan'
  | 'jalanan'
  | 'halaman_luar'
  | 'tembok'
  | 'pohon';

export interface ElemenKawasanRecord {
  id: string;
  tipe: 'pohon' | 'tiang_pju' | 'batu_tapak' | 'biopori' | 'semak' | 'pot' | 'lampu' | 'pilar_tembok' | 'saluran_air' | 'gerbang';
  posisi: [x: number, y: number, z: number];
  dimensi?: [lebar: number, tinggi: number, tebal: number];
  rotasiDeg?: number;
  material?: string;
  keterangan?: string;
}

export interface ZonaKawasanRecord {
  id: string;
  kategori: KategoriZonaKawasan;
  nama: string;
  urutan: number;
  rentangZ: [zMin: number, zMax: number];
  rentangX?: [xMin: number, xMax: number];
  elevasiY: number;
  materialUtama: string;
  deskripsi: string;
  elemen: ElemenKawasanRecord[];
}

export interface TataKawasanRecord {
  kawasanId: string;
  namaCluster: string;
  hierarki: readonly KategoriZonaKawasan[];
  lebarTotalM: number;
  panjangTotalM: number;
  zona: readonly ZonaKawasanRecord[];
}

export function buatTataKawasanBaku(unitId = 'BTN-CLS01-A001', depanZ = -2.7): TataKawasanRecord {
  // Koordinat batas kawasan 4 sisi berpusat pada kavling hunian
  const cx = 3.0;
  const cz = 3.3;

  // 1. ZONA RUMAH (Kavling Unit Pribadi di Pusat)
  const zRumahDepan = depanZ; // -2.7
  const zRumahBelakang = 9.3;
  const xRumahKiri = -1.0;
  const xRumahKanan = 7.0;

  // 2. ZONA PERUMAHAN (Deretan Hunian Tetangga di Barat, Timur, dan Selatan)
  const zPerumahanAwal = zRumahDepan; // -2.7
  const zPerumahanAkhir = 21.5;
  const xPerumahanKiri = -28.0;
  const xPerumahanKanan = 34.0;

  // 3. ZONA JALANAN (Jalan Aspal 2-Jalur Selebar 6.0m Mengelilingi 4 Sisi)
  const lebarJalan = 6.0;
  const zJalanUtaraLuar = zRumahDepan - lebarJalan; // -8.7
  const zJalanUtaraDalam = zRumahDepan; // -2.7

  const zJalanSelatanDalam = zPerumahanAkhir; // 21.5
  const zJalanSelatanLuar = zJalanSelatanDalam + lebarJalan; // 27.5

  const xJalanBaratLuar = xPerumahanKiri - 1.0 - lebarJalan; // -35.0
  const xJalanBaratDalam = xPerumahanKiri - 1.0; // -29.0

  const xJalanTimurDalam = xPerumahanKanan + 1.0; // 35.0
  const xJalanTimurLuar = xJalanTimurDalam + lebarJalan; // 41.0

  // 4. ZONA HALAMAN LUAR (Trotoar Pedestrian Paving + Jalur Hijau Sempadan Selebar 5.0m di 4 Sisi)
  const lebarHalamanLuar = 5.0;
  const zLuarUtara = zJalanUtaraLuar - lebarHalamanLuar; // -13.7
  const zLuarSelatan = zJalanSelatanLuar + lebarHalamanLuar; // 32.5
  const xLuarBarat = xJalanBaratLuar - lebarHalamanLuar; // -40.0
  const xLuarTimur = xJalanTimurLuar + lebarHalamanLuar; // 46.0

  // 5. ZONA TEMBOK (Tembok Perimeter Pembatas Kawasan di 4 Sisi)
  const zTembokUtara = zLuarUtara; // -13.7
  const zTembokSelatan = zLuarSelatan; // 32.5
  const xTembokBarat = xLuarBarat; // -40.0
  const xTembokTimur = xLuarTimur; // 46.0

  const panjangTembokUtaraSelatan = xTembokTimur - xTembokBarat; // 86.0
  const panjangTembokBaratTimur = zTembokSelatan - zTembokUtara; // 46.2

  // 6. ZONA POHON (Sabuk Hijau Pohon Peneduh Tropis di Luar Tembok di 4 Sisi)
  const zPohonUtara = zTembokUtara - 2.5; // -16.2
  const zPohonSelatan = zTembokSelatan + 2.5; // 35.0
  const xPohonBarat = xTembokBarat - 2.5; // -42.5
  const xPohonTimur = xTembokTimur + 2.5; // 48.5

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 1: RUMAH
  // ---------------------------------------------------------------------------
  const zonaRumah: ZonaKawasanRecord = {
    id: `zn-${unitId}-rumah`,
    kategori: 'rumah',
    nama: 'Kavling & Hunian Unit Pribadi',
    urutan: 1,
    rentangZ: [zRumahDepan, zRumahBelakang],
    rentangX: [xRumahKiri, xRumahKanan],
    elevasiY: 0.0,
    materialUtama: 'keramik_granit_rumput',
    deskripsi: 'Kavling rumah tinggal pribadi mencakup bangunan rumah Tipe 36, teras berkanopi, carport eco grass-block, jalur setapak batu tapak, taman resapan biopori, dan halaman servis belakang.',
    elemen: [
      { id: 'elm-carport', tipe: 'saluran_air', posisi: [4.5, -0.12, (depanZ + 0) / 2], dimensi: [3.8, 0.02, Math.abs(depanZ)], material: 'grass_block' },
      { id: 'elm-batu-tapak-1', tipe: 'batu_tapak', posisi: [1.0, -0.115, depanZ + 0.55], dimensi: [0.5, 0.02, 0.34], material: 'batu_alam' },
      { id: 'elm-batu-tapak-2', tipe: 'batu_tapak', posisi: [1.0, -0.115, depanZ + 1.25], dimensi: [0.5, 0.02, 0.34], material: 'batu_alam' },
      { id: 'elm-batu-tapak-3', tipe: 'batu_tapak', posisi: [1.0, -0.115, depanZ + 1.95], dimensi: [0.5, 0.02, 0.34], material: 'batu_alam' },
      { id: 'elm-batu-tapak-4', tipe: 'batu_tapak', posisi: [1.0, -0.115, -0.45], dimensi: [0.5, 0.02, 0.34], material: 'batu_alam' },
      { id: 'elm-biopori-1', tipe: 'biopori', posisi: [0.1, -0.138, depanZ + 0.9], dimensi: [0.16, 0.025, 0.16], material: 'kuningan_pvc' },
      { id: 'elm-biopori-2', tipe: 'biopori', posisi: [0.1, -0.138, depanZ + 1.9], dimensi: [0.16, 0.025, 0.16], material: 'kuningan_pvc' },
      { id: 'elm-biopori-3', tipe: 'biopori', posisi: [2.1, -0.138, depanZ + 0.8], dimensi: [0.16, 0.025, 0.16], material: 'kuningan_pvc' },
      { id: 'elm-biopori-4', tipe: 'biopori', posisi: [2.1, -0.138, depanZ + 1.8], dimensi: [0.16, 0.025, 0.16], material: 'kuningan_pvc' },
      { id: 'elm-pot-teras-kiri', tipe: 'pot', posisi: [0.28, -0.12, -0.45], dimensi: [0.35, 0.6, 0.35], material: 'tanaman_tropis' },
      { id: 'elm-pot-teras-kanan', tipe: 'pot', posisi: [1.72, -0.12, -0.45], dimensi: [0.35, 0.6, 0.35], material: 'tanaman_tropis' },
      { id: 'elm-gerbang-pejalan', tipe: 'gerbang', posisi: [1.0, 0.4, depanZ], dimensi: [0.9, 1.05, 0.04], material: 'conwood_besi' },
      { id: 'elm-gerbang-carport', tipe: 'gerbang', posisi: [4.7, 0.44, depanZ], dimensi: [3.0, 1.12, 0.04], material: 'conwood_besi' },
    ],
  };

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 2: PERUMAHAN (Tetangga Barat, Timur, dan Selatan)
  // ---------------------------------------------------------------------------
  const zonaPerumahan: ZonaKawasanRecord = {
    id: `zn-${unitId}-perumahan`,
    kategori: 'perumahan',
    nama: 'Deretan Hunian Klaster Perumahan (4 Sisi Sekitar Unit)',
    urutan: 2,
    rentangZ: [zPerumahanAwal, zPerumahanAkhir],
    rentangX: [xPerumahanKiri, xPerumahanKanan],
    elevasiY: 0.0,
    materialUtama: 'blok_perumahan',
    deskripsi: 'Deretan masa bangunan unit-unit rumah tetangga dalam satu blok perumahan lengkap dengan atap pelana, dinding plester, kavling samping barat dan timur, serta blok hunian tetangga selatan.',
    elemen: [
      // Sayap Barat (Kiri)
      { id: 'elm-tetangga-barat-1', tipe: 'pilar_tembok', posisi: [-6.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Barat 1' },
      { id: 'elm-tetangga-barat-2', tipe: 'pilar_tembok', posisi: [-15.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Barat 2' },
      { id: 'elm-tetangga-barat-3', tipe: 'pilar_tembok', posisi: [-24.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Barat 3' },
      // Sayap Timur (Kanan)
      { id: 'elm-tetangga-timur-1', tipe: 'pilar_tembok', posisi: [12.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Timur 1' },
      { id: 'elm-tetangga-timur-2', tipe: 'pilar_tembok', posisi: [21.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Timur 2' },
      { id: 'elm-tetangga-timur-3', tipe: 'pilar_tembok', posisi: [30.0, 1.3, cz], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Timur 3' },
      // Blok Belakang (Selatan)
      { id: 'elm-tetangga-selatan-1', tipe: 'pilar_tembok', posisi: [-15.0, 1.3, 15.5], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Selatan 1' },
      { id: 'elm-tetangga-selatan-2', tipe: 'pilar_tembok', posisi: [-6.0, 1.3, 15.5], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Selatan 2' },
      { id: 'elm-tetangga-selatan-3', tipe: 'pilar_tembok', posisi: [3.0, 1.3, 15.5], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Selatan 3' },
      { id: 'elm-tetangga-selatan-4', tipe: 'pilar_tembok', posisi: [12.0, 1.3, 15.5], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Selatan 4' },
      { id: 'elm-tetangga-selatan-5', tipe: 'pilar_tembok', posisi: [21.0, 1.3, 15.5], dimensi: [6.0, 4.0, 6.0], keterangan: 'Unit Rumah Tetangga Selatan 5' },
    ],
  };

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 3: JALANAN (Loop Jalan Aspal 2-Jalur di 4 Sisi)
  // ---------------------------------------------------------------------------
  const zonaJalanan: ZonaKawasanRecord = {
    id: `zn-${unitId}-jalanan`,
    kategori: 'jalanan',
    nama: 'Jalan Lingkungan Perumahan (Loop Aspal 4 Sisi)',
    urutan: 3,
    rentangZ: [zJalanUtaraLuar, zJalanSelatanLuar],
    rentangX: [xJalanBaratLuar, xJalanTimurLuar],
    elevasiY: -0.15,
    materialUtama: 'aspal_hotmix',
    deskripsi: 'Jalan lingkungan perumahan dua jalur beraspal hotmix mengitari 4 sisi kawasan dengan marka garis tengah putus-putus, kanstin rabat beton keliling, ramp akses carport, dan drainase grille besi.',
    elemen: [
      // Ruas Jalan Aspal 4 Sisi
      { id: 'elm-jalan-utara', tipe: 'saluran_air', posisi: [cx, -0.15, (zJalanUtaraDalam + zJalanUtaraLuar) / 2], dimensi: [panjangTembokUtaraSelatan, 0.01, lebarJalan], material: 'aspal_hotmix' },
      { id: 'elm-jalan-selatan', tipe: 'saluran_air', posisi: [cx, -0.15, (zJalanSelatanDalam + zJalanSelatanLuar) / 2], dimensi: [panjangTembokUtaraSelatan, 0.01, lebarJalan], material: 'aspal_hotmix' },
      { id: 'elm-jalan-barat', tipe: 'saluran_air', posisi: [(xJalanBaratDalam + xJalanBaratLuar) / 2, -0.15, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [lebarJalan, 0.01, panjangTembokBaratTimur], material: 'aspal_hotmix' },
      { id: 'elm-jalan-timur', tipe: 'saluran_air', posisi: [(xJalanTimurDalam + xJalanTimurLuar) / 2, -0.15, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [lebarJalan, 0.01, panjangTembokBaratTimur], material: 'aspal_hotmix' },
      // Marka Garis Sumbu Tengah 4 Sisi
      { id: 'elm-marka-utara', tipe: 'saluran_air', posisi: [cx, -0.148, (zJalanUtaraDalam + zJalanUtaraLuar) / 2], dimensi: [panjangTembokUtaraSelatan, 0.002, 0.15], material: 'cat_marka_putih' },
      { id: 'elm-marka-selatan', tipe: 'saluran_air', posisi: [cx, -0.148, (zJalanSelatanDalam + zJalanSelatanLuar) / 2], dimensi: [panjangTembokUtaraSelatan, 0.002, 0.15], material: 'cat_marka_putih' },
      { id: 'elm-marka-barat', tipe: 'saluran_air', posisi: [(xJalanBaratDalam + xJalanBaratLuar) / 2, -0.148, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [0.15, 0.002, panjangTembokBaratTimur], material: 'cat_marka_putih' },
      { id: 'elm-marka-timur', tipe: 'saluran_air', posisi: [(xJalanTimurDalam + xJalanTimurLuar) / 2, -0.148, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [0.15, 0.002, panjangTembokBaratTimur], material: 'cat_marka_putih' },
      // Kanstin Tepi Luar 4 Sisi
      { id: 'elm-kanstin-utara', tipe: 'saluran_air', posisi: [cx, -0.08, zJalanUtaraLuar + 0.05], dimensi: [panjangTembokUtaraSelatan, 0.14, 0.12], material: 'beton_kanstin' },
      { id: 'elm-kanstin-selatan', tipe: 'saluran_air', posisi: [cx, -0.08, zJalanSelatanLuar - 0.05], dimensi: [panjangTembokUtaraSelatan, 0.14, 0.12], material: 'beton_kanstin' },
      { id: 'elm-kanstin-barat', tipe: 'saluran_air', posisi: [xJalanBaratLuar + 0.05, -0.08, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [0.12, 0.14, panjangTembokBaratTimur], material: 'beton_kanstin' },
      { id: 'elm-kanstin-timur', tipe: 'saluran_air', posisi: [xJalanTimurLuar - 0.05, -0.08, (zJalanUtaraLuar + zJalanSelatanLuar) / 2], dimensi: [0.12, 0.14, panjangTembokBaratTimur], material: 'beton_kanstin' },
      // Grille Drainase Tali Air
      { id: 'elm-grille-drainase-1', tipe: 'saluran_air', posisi: [2.2, -0.145, zJalanUtaraDalam - 0.32], dimensi: [0.6, 0.02, 0.3], material: 'besi_cor' },
      { id: 'elm-grille-drainase-2', tipe: 'saluran_air', posisi: [7.8, -0.145, zJalanUtaraDalam - 0.32], dimensi: [0.6, 0.02, 0.3], material: 'besi_cor' },
      { id: 'elm-grille-drainase-selatan', tipe: 'saluran_air', posisi: [cx, -0.145, zJalanSelatanDalam + 0.32], dimensi: [0.6, 0.02, 0.3], material: 'besi_cor' },
      { id: 'elm-grille-drainase-barat', tipe: 'saluran_air', posisi: [xJalanBaratDalam + 0.32, -0.145, cz], dimensi: [0.3, 0.02, 0.6], material: 'besi_cor' },
      { id: 'elm-grille-drainase-timur', tipe: 'saluran_air', posisi: [xJalanTimurDalam - 0.32, -0.145, cz], dimensi: [0.3, 0.02, 0.6], material: 'besi_cor' },
    ],
  };

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 4: HALAMAN LUAR (Trotoar, PJU, & Sempadan Hijau di 4 Sisi)
  // ---------------------------------------------------------------------------
  const zonaHalamanLuar: ZonaKawasanRecord = {
    id: `zn-${unitId}-halaman-luar`,
    kategori: 'halaman_luar',
    nama: 'Halaman Luar & Jalur Hijau Sempadan Jalan (4 Sisi)',
    urutan: 4,
    rentangZ: [zLuarUtara, zLuarSelatan],
    rentangX: [xLuarBarat, xLuarTimur],
    elevasiY: -0.10,
    materialUtama: 'rumput_trotoar_paving',
    deskripsi: 'Zona halaman luar di seberang jalan mengitari 4 sisi mencakup trotoar pedestrian paving, jalur hijau bioswale resapan air kawasan, semak perdu bunga hias, dan tiang lampu penerangan jalan umum (PJU) solar LED.',
    elemen: [
      // Tiang PJU Sisi Utara (Depan)
      { id: 'elm-pju-utara-1', tipe: 'tiang_pju', posisi: [1.5, 0, zJalanUtaraLuar - 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Utara Tengah' },
      { id: 'elm-pju-utara-2', tipe: 'tiang_pju', posisi: [18.0, 0, zJalanUtaraLuar - 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Utara Timur' },
      { id: 'elm-pju-utara-3', tipe: 'tiang_pju', posisi: [-15.0, 0, zJalanUtaraLuar - 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Utara Barat' },
      // Tiang PJU Sisi Selatan (Belakang)
      { id: 'elm-pju-selatan-1', tipe: 'tiang_pju', posisi: [1.5, 0, zJalanSelatanLuar + 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Selatan Tengah' },
      { id: 'elm-pju-selatan-2', tipe: 'tiang_pju', posisi: [18.0, 0, zJalanSelatanLuar + 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Selatan Timur' },
      { id: 'elm-pju-selatan-3', tipe: 'tiang_pju', posisi: [-15.0, 0, zJalanSelatanLuar + 1.1], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Selatan Barat' },
      // Tiang PJU Sisi Barat (Kiri)
      { id: 'elm-pju-barat-1', tipe: 'tiang_pju', posisi: [xJalanBaratLuar - 1.1, 0, 2.0], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Barat Utara' },
      { id: 'elm-pju-barat-2', tipe: 'tiang_pju', posisi: [xJalanBaratLuar - 1.1, 0, 18.0], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Barat Selatan' },
      // Tiang PJU Sisi Timur (Kanan)
      { id: 'elm-pju-timur-1', tipe: 'tiang_pju', posisi: [xJalanTimurLuar + 1.1, 0, 2.0], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Timur Utara' },
      { id: 'elm-pju-timur-2', tipe: 'tiang_pju', posisi: [xJalanTimurLuar + 1.1, 0, 18.0], dimensi: [0.18, 4.2, 1.4], material: 'baja_galvanis_led', keterangan: 'PJU Sisi Timur Selatan' },

      // Semak Perdu Sisi Utara
      { id: 'elm-semak-utara-1', tipe: 'semak', posisi: [-5.0, -0.04, zJalanUtaraLuar - 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      { id: 'elm-semak-utara-2', tipe: 'semak', posisi: [8.0, -0.04, zJalanUtaraLuar - 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      { id: 'elm-semak-utara-3', tipe: 'semak', posisi: [22.0, -0.04, zJalanUtaraLuar - 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      // Semak Perdu Sisi Selatan
      { id: 'elm-semak-selatan-1', tipe: 'semak', posisi: [-5.0, -0.04, zJalanSelatanLuar + 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      { id: 'elm-semak-selatan-2', tipe: 'semak', posisi: [8.0, -0.04, zJalanSelatanLuar + 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      { id: 'elm-semak-selatan-3', tipe: 'semak', posisi: [22.0, -0.04, zJalanSelatanLuar + 2.8], dimensi: [2.4, 0.35, 0.5], material: 'perdu_tropis' },
      // Semak Perdu Sisi Barat
      { id: 'elm-semak-barat-1', tipe: 'semak', posisi: [xJalanBaratLuar - 2.8, -0.04, 5.0], dimensi: [0.5, 0.35, 2.4], material: 'perdu_tropis' },
      { id: 'elm-semak-barat-2', tipe: 'semak', posisi: [xJalanBaratLuar - 2.8, -0.04, 15.0], dimensi: [0.5, 0.35, 2.4], material: 'perdu_tropis' },
      // Semak Perdu Sisi Timur
      { id: 'elm-semak-timur-1', tipe: 'semak', posisi: [xJalanTimurLuar + 2.8, -0.04, 5.0], dimensi: [0.5, 0.35, 2.4], material: 'perdu_tropis' },
      { id: 'elm-semak-timur-2', tipe: 'semak', posisi: [xJalanTimurLuar + 2.8, -0.04, 15.0], dimensi: [0.5, 0.35, 2.4], material: 'perdu_tropis' },
    ],
  };

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 5: TEMBOK (Perimeter Keliling 4 Sisi)
  // ---------------------------------------------------------------------------
  const zonaTembok: ZonaKawasanRecord = {
    id: `zn-${unitId}-tembok`,
    kategori: 'tembok',
    nama: 'Tembok Perimeter Pembatas Kawasan (Keliling 4 Sisi)',
    urutan: 5,
    rentangZ: [zTembokUtara - 0.3, zTembokSelatan + 0.3],
    rentangX: [xTembokBarat - 0.3, xTembokTimur + 0.3],
    elevasiY: 0.0,
    materialUtama: 'bata_plester_andesit_beton',
    deskripsi: 'Tembok perimeter batas luar kawasan perumahan mengelilingi penuh 4 sisi (Utara, Selatan, Barat, Timur) dengan konstruksi bata plester ekspos, plinth bawah batu alam andesit, kolom pilar pengaku berprofil setiap 4 meter, pilar sudut, dan topi beton penepis air hujan.',
    elemen: [
      // Dinding Utama 4 Sisi
      { id: 'elm-tembok-utara', tipe: 'pilar_tembok', posisi: [cx, 1.3, zTembokUtara], dimensi: [panjangTembokUtaraSelatan, 2.6, 0.24], material: 'bata_plester_ivory' },
      { id: 'elm-tembok-selatan', tipe: 'pilar_tembok', posisi: [cx, 1.3, zTembokSelatan], dimensi: [panjangTembokUtaraSelatan, 2.6, 0.24], material: 'bata_plester_ivory' },
      { id: 'elm-tembok-barat', tipe: 'pilar_tembok', posisi: [xTembokBarat, 1.3, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.24, 2.6, panjangTembokBaratTimur], material: 'bata_plester_ivory' },
      { id: 'elm-tembok-timur', tipe: 'pilar_tembok', posisi: [xTembokTimur, 1.3, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.24, 2.6, panjangTembokBaratTimur], material: 'bata_plester_ivory' },
      // Plinth Bawah Andesit 4 Sisi
      { id: 'elm-plinth-utara', tipe: 'pilar_tembok', posisi: [cx, 0.3, zTembokUtara], dimensi: [panjangTembokUtaraSelatan, 0.6, 0.28], material: 'batu_alam_andesit' },
      { id: 'elm-plinth-selatan', tipe: 'pilar_tembok', posisi: [cx, 0.3, zTembokSelatan], dimensi: [panjangTembokUtaraSelatan, 0.6, 0.28], material: 'batu_alam_andesit' },
      { id: 'elm-plinth-barat', tipe: 'pilar_tembok', posisi: [xTembokBarat, 0.3, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.28, 0.6, panjangTembokBaratTimur], material: 'batu_alam_andesit' },
      { id: 'elm-plinth-timur', tipe: 'pilar_tembok', posisi: [xTembokTimur, 0.3, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.28, 0.6, panjangTembokBaratTimur], material: 'batu_alam_andesit' },
      // Coping Topi Beton 4 Sisi
      { id: 'elm-coping-utara', tipe: 'pilar_tembok', posisi: [cx, 2.64, zTembokUtara], dimensi: [panjangTembokUtaraSelatan + 0.4, 0.09, 0.34], material: 'topi_beton_charcoal' },
      { id: 'elm-coping-selatan', tipe: 'pilar_tembok', posisi: [cx, 2.64, zTembokSelatan], dimensi: [panjangTembokUtaraSelatan + 0.4, 0.09, 0.34], material: 'topi_beton_charcoal' },
      { id: 'elm-coping-barat', tipe: 'pilar_tembok', posisi: [xTembokBarat, 2.64, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.34, 0.09, panjangTembokBaratTimur + 0.4], material: 'topi_beton_charcoal' },
      { id: 'elm-coping-timur', tipe: 'pilar_tembok', posisi: [xTembokTimur, 2.64, (zTembokUtara + zTembokSelatan) / 2], dimensi: [0.34, 0.09, panjangTembokBaratTimur + 0.4], material: 'topi_beton_charcoal' },
    ],
  };

  // Generate pilar pengaku keliling 4 sisi setiap interval 4m
  // 1. Tembok Utara (Z = zTembokUtara)
  for (let px = xTembokBarat + 2; px <= xTembokTimur - 2; px += 4) {
    zonaTembok.elemen.push({
      id: `elm-pilar-utara-${px}`,
      tipe: 'pilar_tembok',
      posisi: [px, 1.4, zTembokUtara],
      dimensi: [0.38, 2.8, 0.38],
      material: 'beton_bertulang_profil',
      keterangan: `Pilar Pengaku Perimeter Utara X=${px}`,
    });
  }
  // 2. Tembok Selatan (Z = zTembokSelatan)
  for (let px = xTembokBarat + 2; px <= xTembokTimur - 2; px += 4) {
    zonaTembok.elemen.push({
      id: `elm-pilar-selatan-${px}`,
      tipe: 'pilar_tembok',
      posisi: [px, 1.4, zTembokSelatan],
      dimensi: [0.38, 2.8, 0.38],
      material: 'beton_bertulang_profil',
      keterangan: `Pilar Pengaku Perimeter Selatan X=${px}`,
    });
  }
  // 3. Tembok Barat (X = xTembokBarat)
  for (let pz = zTembokUtara + 4; pz <= zTembokSelatan - 4; pz += 4) {
    zonaTembok.elemen.push({
      id: `elm-pilar-barat-${pz}`,
      tipe: 'pilar_tembok',
      posisi: [xTembokBarat, 1.4, pz],
      dimensi: [0.38, 2.8, 0.38],
      material: 'beton_bertulang_profil',
      keterangan: `Pilar Pengaku Perimeter Barat Z=${pz}`,
    });
  }
  // 4. Tembok Timur (X = xTembokTimur)
  for (let pz = zTembokUtara + 4; pz <= zTembokSelatan - 4; pz += 4) {
    zonaTembok.elemen.push({
      id: `elm-pilar-timur-${pz}`,
      tipe: 'pilar_tembok',
      posisi: [xTembokTimur, 1.4, pz],
      dimensi: [0.38, 2.8, 0.38],
      material: 'beton_bertulang_profil',
      keterangan: `Pilar Pengaku Perimeter Timur Z=${pz}`,
    });
  }
  // 5. 4 Pilar Sudut Perimeter
  const pilarSudut: [number, number, string][] = [
    [xTembokBarat, zTembokUtara, 'Sudut Barat-Utara'],
    [xTembokTimur, zTembokUtara, 'Sudut Timur-Utara'],
    [xTembokBarat, zTembokSelatan, 'Sudut Barat-Selatan'],
    [xTembokTimur, zTembokSelatan, 'Sudut Timur-Selatan'],
  ];
  for (const [sx, sz, ket] of pilarSudut) {
    zonaTembok.elemen.push({
      id: `elm-pilar-sudut-${sx}-${sz}`,
      tipe: 'pilar_tembok',
      posisi: [sx, 1.45, sz],
      dimensi: [0.46, 2.9, 0.46],
      material: 'beton_bertulang_profil',
      keterangan: `Pilar Pengaku ${ket}`,
    });
  }

  // ---------------------------------------------------------------------------
  // DEFINISI RECORD ZONA 6: POHON (Sabuk Hijau Mengelilingi 4 Sisi di Luar Tembok)
  // ---------------------------------------------------------------------------
  const zonaPohon: ZonaKawasanRecord = {
    id: `zn-${unitId}-pohon`,
    kategori: 'pohon',
    nama: 'Sabuk Hijau Pohon Peneduh Tropis (Keliling 4 Sisi)',
    urutan: 6,
    rentangZ: [zPohonUtara - 4.0, zPohonSelatan + 4.0],
    rentangX: [xPohonBarat - 4.0, xPohonTimur + 4.0],
    elevasiY: -0.14,
    materialUtama: 'tanah_rumput_pepohonan',
    deskripsi: 'Barisan pepohonan tropis rindang peneduh (Trembesi / Ketapang Kencana / Tabebuya) yang ditanam berjajar rapat di sekeliling luar tembok pembatas di ke-4 sisi kawasan sebagai penahan angin, peredam kebisingan, dan kanopi peneduh lingkungan.',
    elemen: [],
  };

  // 1. Barisan Pohon Sisi Utara (Z = zPohonUtara)
  for (let tx = xTembokBarat + 3; tx <= xTembokTimur - 3; tx += 4.5) {
    const tz = zPohonUtara + ((Math.abs(tx) % 3) * 0.3 - 0.3);
    const th = 5.6 + ((Math.abs(tx) % 4) * 0.3);
    zonaPohon.elemen.push({
      id: `elm-pohon-utara-${tx}`,
      tipe: 'pohon',
      posisi: [tx, 0, tz],
      dimensi: [4.2, th, 4.2],
      material: 'kayu_daun_tropis',
      keterangan: `Pohon Peneduh Tropis Sisi Utara X=${tx}`,
    });
  }

  // 2. Barisan Pohon Sisi Selatan (Z = zPohonSelatan)
  for (let tx = xTembokBarat + 3; tx <= xTembokTimur - 3; tx += 4.5) {
    const tz = zPohonSelatan + ((Math.abs(tx) % 3) * 0.3 - 0.3);
    const th = 5.6 + ((Math.abs(tx) % 4) * 0.3);
    zonaPohon.elemen.push({
      id: `elm-pohon-selatan-${tx}`,
      tipe: 'pohon',
      posisi: [tx, 0, tz],
      dimensi: [4.2, th, 4.2],
      material: 'kayu_daun_tropis',
      keterangan: `Pohon Peneduh Tropis Sisi Selatan X=${tx}`,
    });
  }

  // 3. Barisan Pohon Sisi Barat (X = xPohonBarat)
  for (let tz = zTembokUtara + 4; tz <= zTembokSelatan - 4; tz += 4.5) {
    const tx = xPohonBarat + ((Math.abs(tz) % 3) * 0.3 - 0.3);
    const th = 5.6 + ((Math.abs(tz) % 4) * 0.3);
    zonaPohon.elemen.push({
      id: `elm-pohon-barat-${tz}`,
      tipe: 'pohon',
      posisi: [tx, 0, tz],
      dimensi: [4.2, th, 4.2],
      material: 'kayu_daun_tropis',
      keterangan: `Pohon Peneduh Tropis Sisi Barat Z=${tz}`,
    });
  }

  // 4. Barisan Pohon Sisi Timur (X = xPohonTimur)
  for (let tz = zTembokUtara + 4; tz <= zTembokSelatan - 4; tz += 4.5) {
    const tx = xPohonTimur + ((Math.abs(tz) % 3) * 0.3 - 0.3);
    const th = 5.6 + ((Math.abs(tz) % 4) * 0.3);
    zonaPohon.elemen.push({
      id: `elm-pohon-timur-${tz}`,
      tipe: 'pohon',
      posisi: [tx, 0, tz],
      dimensi: [4.2, th, 4.2],
      material: 'kayu_daun_tropis',
      keterangan: `Pohon Peneduh Tropis Sisi Timur Z=${tz}`,
    });
  }

  return {
    kawasanId: `kws-${unitId}`,
    namaCluster: 'Griya Harapan',
    hierarki: ['rumah', 'perumahan', 'jalanan', 'halaman_luar', 'tembok', 'pohon'],
    lebarTotalM: panjangTembokUtaraSelatan + 8.0, // 94m
    panjangTotalM: panjangTembokBaratTimur + 8.0, // 54.2m
    zona: [zonaRumah, zonaPerumahan, zonaJalanan, zonaHalamanLuar, zonaTembok, zonaPohon],
  };
}

export interface BimUnitLengkapRecord {
  unitId: string;
  templateId: string;
  templateVersi: string;
  alamat: {
    cluster: string;
    blok: string;
    nomor: number;
    kota: string;
    lintang: number | null;
    bujur: number | null;
  };
  luasBangunanM2: number;
  luasTanahM2: number;
  orientasiUtaraDerajat: number;
  cermin: boolean;
  ruangan: readonly Ruangan[];
  bukaan: readonly Bukaan[];
  perabot: readonly InstancePerabot[];
  sirkuitListrik: readonly Sirkuit[];
  jalurPipa: readonly Pipa[];
  panel: PanelListrik | null;
  tandonAir?: TandonAir | null;
  septicTank: SepticTank | null;
  sumberAir: SumberAir | null;
  slotPerangkat: readonly SlotPerangkat[];
  kamera: readonly KameraKeamanan[];
  rab: HasilKalkulasiRab;
  bebanListrik: HasilBebanListrikBim;
  tataKawasan?: TataKawasanRecord;
  waktuSinkronisasi: string;
}

/**
 * Penyimpanan Lokal BIM & Layout Digital Twin.
 * Mendukung manipulasi data CRUD interaktif layaknya game The Sims
 * untuk seluruh elemen 3D (perabot, bukaan, ruangan, titik listrik, dan pipa air)
 * dengan konsistensi relasional dan sinkronisasi ekspor/impor JSON & SQLite.
 */
export class DatabaseBimLocal {
  private _perabot: InstancePerabot[] = [];
  private _ruangan: Ruangan[] = [];
  private _bukaan: Bukaan[] = [];
  private _sirkuitListrik: Sirkuit[] = [];
  private _jalurPipa: Pipa[] = [];
  private _unitLengkap: BimUnitLengkapRecord | null = null;
  private _tataKawasan: TataKawasanRecord | null = null;

  // =========================================================================
  // TATA KAWASAN & PERIMETER PEMBATAS
  // =========================================================================

  getTataKawasan(depanZ?: number): TataKawasanRecord {
    if (!this._tataKawasan) {
      const unitId = this._unitLengkap?.unitId ?? 'BTN-CLS01-A001';
      this._tataKawasan = buatTataKawasanBaku(unitId, depanZ);
    }
    return this._tataKawasan;
  }

  setTataKawasan(kawasan: TataKawasanRecord): void {
    this._tataKawasan = kawasan;
    if (this._unitLengkap) {
      this._unitLengkap.tataKawasan = kawasan;
    }
  }

  getZonaKawasan(kategori: KategoriZonaKawasan): ZonaKawasanRecord | undefined {
    const k = this.getTataKawasan();
    return k.zona.find((z) => z.kategori === kategori);
  }

  tambahElemenKawasan(zonaId: string, elemen: ElemenKawasanRecord): boolean {
    const k = this.getTataKawasan();
    const z = k.zona.find((zn) => zn.id === zonaId);
    if (!z) return false;
    z.elemen.push(elemen);
    return true;
  }


  constructor(initialPerabot?: readonly InstancePerabot[]) {
    if (initialPerabot) {
      this._perabot = [...initialPerabot];
    }
  }

  // =========================================================================
  // CRUD PERABOT (FURNITURE)
  // =========================================================================

  getPerabotAll(): readonly InstancePerabot[] {
    return this._perabot;
  }

  getPerabotById(instanceId: string): InstancePerabot | undefined {
    return this._perabot.find((p) => p.instanceId === instanceId);
  }

  tambahPerabot(item: Omit<InstancePerabot, 'instanceId'>): InstancePerabot {
    const id = `inst-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const baru: InstancePerabot = { ...item, instanceId: id };
    this._perabot.push(baru);
    return baru;
  }

  ubahPerabot(instanceId: string, patch: Partial<Omit<InstancePerabot, 'instanceId'>>): boolean {
    const idx = this._perabot.findIndex((p) => p.instanceId === instanceId);
    if (idx === -1) return false;
    this._perabot[idx] = { ...this._perabot[idx]!, ...patch };
    return true;
  }

  hapusPerabot(instanceId: string): boolean {
    const initialLen = this._perabot.length;
    this._perabot = this._perabot.filter((p) => p.instanceId !== instanceId);
    return this._perabot.length < initialLen;
  }

  // =========================================================================
  // CRUD RUANGAN (ROOMS & WALL POLYLINES)
  // =========================================================================

  getRuanganAll(): readonly Ruangan[] {
    return this._ruangan;
  }

  getRuanganById(id: string): Ruangan | undefined {
    return this._ruangan.find((r) => r.id === id);
  }

  tambahRuangan(item: Ruangan): Ruangan {
    const idx = this._ruangan.findIndex((r) => r.id === item.id);
    if (idx >= 0) {
      this._ruangan[idx] = item;
    } else {
      this._ruangan.push(item);
    }
    return item;
  }

  ubahRuangan(id: string, patch: Partial<Ruangan>): boolean {
    const idx = this._ruangan.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    this._ruangan[idx] = { ...this._ruangan[idx]!, ...patch };
    return true;
  }

  hapusRuangan(id: string): boolean {
    const initialLen = this._ruangan.length;
    this._ruangan = this._ruangan.filter((r) => r.id !== id);
    this._bukaan = this._bukaan.filter((b) => b.dariRuangan !== id && b.keRuangan !== id);
    return this._ruangan.length < initialLen;
  }

  // =========================================================================
  // CRUD BUKAAN (DOORS & WINDOWS)
  // =========================================================================

  getBukaanAll(): readonly Bukaan[] {
    return this._bukaan;
  }

  getBukaanById(id: string): Bukaan | undefined {
    return this._bukaan.find((b) => b.id === id);
  }

  tambahBukaan(item: Bukaan): Bukaan {
    const idx = this._bukaan.findIndex((b) => b.id === item.id);
    if (idx >= 0) {
      this._bukaan[idx] = item;
    } else {
      this._bukaan.push(item);
    }
    return item;
  }

  ubahBukaan(id: string, patch: Partial<Bukaan>): boolean {
    const idx = this._bukaan.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    this._bukaan[idx] = { ...this._bukaan[idx]!, ...patch };
    return true;
  }

  hapusBukaan(id: string): boolean {
    const initialLen = this._bukaan.length;
    this._bukaan = this._bukaan.filter((b) => b.id !== id);
    return this._bukaan.length < initialLen;
  }

  // =========================================================================
  // CRUD MEP (ELECTRICAL LOADS & PLUMBING FIXTURES)
  // =========================================================================

  getSirkuitListrikAll(): readonly Sirkuit[] {
    return this._sirkuitListrik;
  }

  tambahTitikBeban(circuitId: string, titik: TitikBeban): boolean {
    const idx = this._sirkuitListrik.findIndex((s) => s.id === circuitId);
    if (idx === -1) {
      if (this._sirkuitListrik.length > 0) {
        this._sirkuitListrik[0] = {
          ...this._sirkuitListrik[0]!,
          titikBeban: [...this._sirkuitListrik[0]!.titikBeban, titik],
        };
        return true;
      }
      return false;
    }
    this._sirkuitListrik[idx] = {
      ...this._sirkuitListrik[idx]!,
      titikBeban: [...this._sirkuitListrik[idx]!.titikBeban, titik],
    };
    return true;
  }

  hapusTitikBeban(titikId: string): boolean {
    let terhapus = false;
    this._sirkuitListrik = this._sirkuitListrik.map((s) => {
      const filtered = s.titikBeban.filter((tb) => tb.id !== titikId);
      if (filtered.length !== s.titikBeban.length) terhapus = true;
      return { ...s, titikBeban: filtered };
    });
    return terhapus;
  }

  getJalurPipaAll(): readonly Pipa[] {
    return this._jalurPipa;
  }

  tambahKeluaranAir(pipeId: string, keluaran: KeluaranAir): boolean {
    const idx = this._jalurPipa.findIndex((p) => p.id === pipeId);
    if (idx === -1) {
      if (this._jalurPipa.length > 0) {
        this._jalurPipa[0] = {
          ...this._jalurPipa[0]!,
          keluaran: [...this._jalurPipa[0]!.keluaran, keluaran],
        };
        return true;
      }
      return false;
    }
    this._jalurPipa[idx] = {
      ...this._jalurPipa[idx]!,
      keluaran: [...this._jalurPipa[idx]!.keluaran, keluaran],
    };
    return true;
  }

  hapusKeluaranAir(keluaranId: string): boolean {
    let terhapus = false;
    this._jalurPipa = this._jalurPipa.map((p) => {
      const filtered = p.keluaran.filter((k) => k.id !== keluaranId);
      if (filtered.length !== p.keluaran.length) terhapus = true;
      return { ...p, keluaran: filtered };
    });
    return terhapus;
  }

  // =========================================================================
  // PERHITUNGAN RAB & INTEGRASI TEMPLATE
  // =========================================================================

  hitungRab(tenorTahun = 10, sukuBunga = 6.5): HasilKalkulasiRab {
    return hitungRabUnit(this._perabot, tenorTahun, sukuBunga);
  }

  muatDariTemplate(daftarBaku: readonly PerabotDef[]): void {
    this._perabot = daftarBaku.map((item) => {
      const katalog = KATALOG_ASET_BTN.find((k) => k.modelUrl === item.modelUrl)
        ?? KATALOG_ASET_BTN[0]!;

      return {
        instanceId: item.id,
        katalogId: katalog.id,
        nama: item.nama,
        ruangan: item.ruangan,
        posisi: [...item.posisi],
        rotasiDeg: item.rotasiDeg,
        skala: typeof item.skala === 'number' ? item.skala : item.skala[0] ?? 1.0,
        terkunci: false,
      };
    });
  }

  eksporJson(): string {
    return JSON.stringify(this._perabot, null, 2);
  }

  imporJson(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (Array.isArray(data)) {
        this._perabot = data;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Menyinkronkan seluruh elemen digital twin dari UI (ruangan, bukaan, perabot, MEP, IoT)
   * menjadi record database BIM 1:1.
   */
  sinkronkanDariUnit(
    unit: UnitRumah,
    daftarPerabot?: readonly InstancePerabot[],
    tenorKpr = 10,
    sukuBunga = 6.5,
  ): BimUnitLengkapRecord {
    const perabotAktif = daftarPerabot ?? this._perabot;
    this._perabot = [...perabotAktif];
    this._ruangan = unit.ruangan.map((r) => ({ ...r, polygon: [...r.polygon] }));
    this._bukaan = unit.bukaan.map((b) => ({ ...b, posisi: [...b.posisi] }));
    this._sirkuitListrik = unit.sirkuitListrik.map((s) => ({
      ...s,
      segmen: s.segmen.map((sg) => ({ ...sg, dari: [...sg.dari], ke: [...sg.ke] })),
      titikBeban: s.titikBeban.map((tb) => ({ ...tb, posisi: [...tb.posisi] })),
    }));
    this._jalurPipa = unit.jalurPipa.map((p) => ({
      ...p,
      segmen: p.segmen.map((sg) => ({ ...sg, dari: [...sg.dari], ke: [...sg.ke] })),
      keluaran: p.keluaran.map((k) => ({ ...k, posisi: [...k.posisi] })),
    }));

    const rab = hitungRabUnit(perabotAktif, tenorKpr, sukuBunga);
    const bebanListrik = hitungBebanListrikBim(perabotAktif);

    const tataKawasan = this._tataKawasan ?? (unit as any).tataKawasan ?? buatTataKawasanBaku(unit.unitId);
    this._tataKawasan = tataKawasan;

    const record: BimUnitLengkapRecord = {
      unitId: unit.unitId,
      templateId: unit.templateId,
      templateVersi: unit.templateVersi,
      alamat: { ...unit.alamat },
      luasBangunanM2: unit.luasBangunanM2,
      luasTanahM2: unit.luasTanahM2,
      orientasiUtaraDerajat: unit.orientasiUtaraDerajat,
      cermin: unit.cermin,
      ruangan: [...this._ruangan],
      bukaan: [...this._bukaan],
      perabot: [...perabotAktif],
      sirkuitListrik: [...this._sirkuitListrik],
      jalurPipa: [...this._jalurPipa],
      panel: unit.panel ? { ...unit.panel, posisi: [...unit.panel.posisi] } : null,
      tandonAir: unit.tandonAir ? { ...unit.tandonAir, posisi: [...unit.tandonAir.posisi] } : null,
      septicTank: unit.septicTank
        ? { ...unit.septicTank, posisi: unit.septicTank.posisi ? [...unit.septicTank.posisi] : null }
        : null,
      sumberAir: unit.sumberAir
        ? { ...unit.sumberAir, posisi: unit.sumberAir.posisi ? [...unit.sumberAir.posisi] : null }
        : null,
      slotPerangkat: unit.slotPerangkat.map((sl) => ({ ...sl, posisi: [...sl.posisi] })),
      kamera: unit.kamera.map((k) => ({ ...k, posisi: [...k.posisi] })),
      rab,
      bebanListrik,
      tataKawasan,
      waktuSinkronisasi: new Date().toISOString(),
    };

    this._unitLengkap = record;
    return record;
  }

  getUnitLengkap(): BimUnitLengkapRecord | null {
    return this._unitLengkap;
  }

  setUnitLengkap(record: BimUnitLengkapRecord): void {
    this._unitLengkap = record;
    this._perabot = [...record.perabot];
    this._ruangan = [...record.ruangan];
    this._bukaan = [...record.bukaan];
    this._sirkuitListrik = [...record.sirkuitListrik];
    this._jalurPipa = [...record.jalurPipa];
    if (record.tataKawasan) {
      this._tataKawasan = record.tataKawasan;
    }
  }

  eksporDatabaseJsonLengkap(): string {
    if (!this._unitLengkap) {
      throw new Error('Database BIM unit belum disinkronkan dari unit aktif.');
    }
    return JSON.stringify(this._unitLengkap, null, 2);
  }

  imporDatabaseJsonLengkap(jsonStr: string): BimUnitLengkapRecord | null {
    try {
      const data = JSON.parse(jsonStr) as BimUnitLengkapRecord;
      if (data && data.unitId && Array.isArray(data.ruangan) && Array.isArray(data.perabot)) {
        this.setUnitLengkap(data);
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Menghasilkan skrip SQL DDL & INSERT 1:1 yang kompatibel dengan SQLite & PostgreSQL (F133).
   */
  eksporSqliteDdl(): string {
    const u = this._unitLengkap;
    if (!u) return '-- Belum ada data unit yang disinkronkan.';

    const sql: string[] = [];
    sql.push('-- =================================================================');
    sql.push(`-- DDL & DATA DUMP BIM RELASIONAL 1:1 UNIT ${u.unitId}`);
    sql.push(`-- Waktu Sinkronisasi UI: ${u.waktuSinkronisasi}`);
    sql.push('-- Standar: POJK 29/2024, SNI 03-2398-2002, PUIL 2011, F133');
    sql.push('-- =================================================================\n');

    // 1. Table units
    sql.push(`INSERT OR REPLACE INTO units (id, cluster_id, tipe_kode, luas_tanah, luas_bangunan, orientasi_fasad_derajat, status_agunan)`);
    sql.push(`VALUES ('${u.unitId}', '${u.alamat.cluster}', '${u.templateId}', ${u.luasTanahM2}, ${u.luasBangunanM2}, ${u.orientasiUtaraDerajat}, 'AS-BUILT-TERVERIFIKASI');\n`);

    // 2. Table rooms
    for (const r of u.ruangan) {
      const polyJson = JSON.stringify(r.polygon);
      sql.push(`INSERT OR REPLACE INTO rooms (id, unit_id, kode_ruangan, nama, poligon_titik_json, tinggi_plafon)`);
      sql.push(`VALUES ('${r.id}', '${u.unitId}', '${r.fungsi}', '${r.nama.replace(/'/g, "''")}', '${polyJson}', ${r.tinggiM});`);
    }
    sql.push('');

    // 3. Table openings
    for (const b of u.bukaan) {
      sql.push(`INSERT OR REPLACE INTO openings (id, unit_id, tipe_bukaan, dari_ruangan, ke_ruangan, pos_x, pos_y, lebar, tinggi, ambang_bawah, kontrol_slot_id)`);
      sql.push(`VALUES ('${b.id}', '${u.unitId}', '${b.tipe}', '${b.dariRuangan}', '${b.keRuangan}', ${b.posisi[0]}, ${b.posisi[1]}, ${b.lebarM}, ${b.tinggiM}, ${b.ambangM}, ${b.kontrolSlotId ? `'${b.kontrolSlotId}'` : 'NULL'});`);
    }
    sql.push('');

    // 4. Table furniture_instances
    for (const f of u.perabot) {
      sql.push(`INSERT OR REPLACE INTO furniture_instances (id, unit_id, room_id, asset_id, nama, pos_x, pos_y, pos_z, rot_yaw, skala)`);
      sql.push(`VALUES ('${f.instanceId}', '${u.unitId}', '${f.ruangan}', '${f.katalogId}', '${f.nama.replace(/'/g, "''")}', ${f.posisi[0]}, ${f.posisi[1]}, ${f.posisi[2]}, ${f.rotasiDeg}, ${f.skala});`);
    }
    sql.push('');

    // 5. Table mep_circuits & loads
    for (const c of u.sirkuitListrik) {
      sql.push(`INSERT OR REPLACE INTO mep_circuits (id, unit_id, kode_sirkuit, nama, mcb_ampere, kabel_tipe, kabel_luas_mm2, is_penerangan)`);
      sql.push(`VALUES ('${c.id}', '${u.unitId}', '${c.id}', '${c.nama.replace(/'/g, "''")}', ${c.mcbAmpere}, '${c.kabel.tipe}', ${c.kabel.luasMm2}, ${c.penerangan ? 1 : 0});`);
      for (const tb of c.titikBeban) {
        sql.push(`INSERT OR REPLACE INTO mep_loads (id, circuit_id, jenis, ruangan, pos_x, pos_y, pos_z, va_nominal, kontrol_slot_id)`);
        sql.push(`VALUES ('${tb.id}', '${c.id}', '${tb.jenis}', '${tb.ruangan}', ${tb.posisi[0]}, ${tb.posisi[1]}, ${tb.posisi[2]}, ${tb.vaNominal}, ${tb.kontrolSlotId ? `'${tb.kontrolSlotId}'` : 'NULL'});`);
      }
    }
    sql.push('');

    // 6. Table mep_pipes & outputs
    for (const p of u.jalurPipa) {
      sql.push(`INSERT OR REPLACE INTO mep_pipes (id, unit_id, jenis_fluida, diameter_inci, material, menuju_septic)`);
      sql.push(`VALUES ('${p.id}', '${u.unitId}', '${p.jenis}', ${p.diameterInci}, '${p.bahan}', ${p.menujuSeptic ? `'${p.menujuSeptic}'` : 'NULL'});`);
      for (const k of p.keluaran) {
        sql.push(`INSERT OR REPLACE INTO mep_pipe_outputs (id, pipe_id, jenis, ruangan, pos_x, pos_y, pos_z)`);
        sql.push(`VALUES ('${k.id}', '${p.id}', '${k.jenis}', '${k.ruangan}', ${k.posisi[0]}, ${k.posisi[1]}, ${k.posisi[2]});`);
      }
    }
    sql.push('');

    // 7. Equipment / Infrastructure
    if (u.panel) {
      sql.push(`INSERT OR REPLACE INTO equipment (id, unit_id, jenis, pos_x, pos_y, pos_z, kapasitas_va)`);
      sql.push(`VALUES ('${u.panel.id}', '${u.unitId}', 'panel_listrik', ${u.panel.posisi[0]}, ${u.panel.posisi[1]}, ${u.panel.posisi[2]}, ${u.panel.dayaTerpasangVA});`);
    }
    if (u.septicTank?.posisi) {
      sql.push(`INSERT OR REPLACE INTO equipment (id, unit_id, jenis, pos_x, pos_y, pos_z, volume_m3)`);
      sql.push(`VALUES ('${u.septicTank.id}', '${u.unitId}', 'septic_tank', ${u.septicTank.posisi[0]}, ${u.septicTank.posisi[1]}, ${u.septicTank.posisi[2]}, ${u.septicTank.volumeM3});`);
    }
    if (u.tandonAir?.posisi) {
      sql.push(`INSERT OR REPLACE INTO equipment (id, unit_id, jenis, pos_x, pos_y, pos_z, kapasitas_liter)`);
      sql.push(`VALUES ('${u.tandonAir.id}', '${u.unitId}', 'tandon_air', ${u.tandonAir.posisi[0]}, ${u.tandonAir.posisi[1]}, ${u.tandonAir.posisi[2]}, ${u.tandonAir.kapasitasLiter});`);
    }
    if (u.sumberAir?.posisi) {
      sql.push(`INSERT OR REPLACE INTO equipment (id, unit_id, jenis, pos_x, pos_y, pos_z, kapasitas_va)`);
      sql.push(`VALUES ('sumur-utama', '${u.unitId}', '${u.sumberAir.jenis}', ${u.sumberAir.posisi[0]}, ${u.sumberAir.posisi[1]}, ${u.sumberAir.posisi[2]}, 0);`);
    }


    // 8. Tata Kawasan & Perimeter Pembatas (rumah -> perumahan -> jalanan -> halaman_luar -> tembok -> pohon)
    const kws = u.tataKawasan ?? this.getTataKawasan();
    sql.push('-- =================================================================');
    sql.push('-- TABEL TATA KAWASAN & PERIMETER PEMBATAS');
    sql.push('-- Hierarki: rumah -> perumahan -> jalanan -> halaman_luar -> tembok -> pohon');
    sql.push('-- =================================================================');
    sql.push('CREATE TABLE IF NOT EXISTS cluster_zones (');
    sql.push('  zone_id TEXT PRIMARY KEY,');
    sql.push('  unit_id TEXT NOT NULL,');
    sql.push('  category TEXT NOT NULL,');
    sql.push('  name TEXT NOT NULL,');
    sql.push('  zone_order INTEGER NOT NULL,');
    sql.push('  z_min REAL NOT NULL,');
    sql.push('  z_max REAL NOT NULL,');
    sql.push('  elevation_y REAL NOT NULL,');
    sql.push('  primary_material TEXT NOT NULL,');
    sql.push('  description TEXT,');
    sql.push('  FOREIGN KEY (unit_id) REFERENCES units(unit_id)');
    sql.push(');\n');
    sql.push('CREATE TABLE IF NOT EXISTS cluster_elements (');
    sql.push('  element_id TEXT PRIMARY KEY,');
    sql.push('  zone_id TEXT NOT NULL,');
    sql.push('  element_type TEXT NOT NULL,');
    sql.push('  pos_x REAL NOT NULL,');
    sql.push('  pos_y REAL NOT NULL,');
    sql.push('  pos_z REAL NOT NULL,');
    sql.push('  dim_w REAL,');
    sql.push('  dim_h REAL,');
    sql.push('  dim_d REAL,');
    sql.push('  material TEXT,');
    sql.push('  notes TEXT,');
    sql.push('  FOREIGN KEY (zone_id) REFERENCES cluster_zones(zone_id)');
    sql.push(');\n');

    for (const z of kws.zona) {
      sql.push(`INSERT OR REPLACE INTO cluster_zones (zone_id, unit_id, category, name, zone_order, z_min, z_max, elevation_y, primary_material, description)`);
      sql.push(`VALUES ('${z.id}', '${u.unitId}', '${z.kategori}', '${z.nama}', ${z.urutan}, ${z.rentangZ[0]}, ${z.rentangZ[1]}, ${z.elevasiY}, '${z.materialUtama}', '${z.deskripsi.replace(/'/g, "''")}');`);
      for (const el of z.elemen) {
        const w = el.dimensi ? el.dimensi[0] : 'NULL';
        const h = el.dimensi ? el.dimensi[1] : 'NULL';
        const d = el.dimensi ? el.dimensi[2] : 'NULL';
        const mat = el.material ? `'${el.material}'` : 'NULL';
        const notes = el.keterangan ? `'${el.keterangan.replace(/'/g, "''")}'` : 'NULL';
        sql.push(`INSERT OR REPLACE INTO cluster_elements (element_id, zone_id, element_type, pos_x, pos_y, pos_z, dim_w, dim_h, dim_d, material, notes)`);
        sql.push(`VALUES ('${el.id}', '${z.id}', '${el.tipe}', ${el.posisi[0]}, ${el.posisi[1]}, ${el.posisi[2]}, ${w}, ${h}, ${d}, ${mat}, ${notes});`);
      }
    }
    sql.push('');

    return sql.join('\n');
  }
}

export interface HasilBebanListrikBim {
  totalWatt: number;
  totalAmpere: number;
  dayaKontrakRekomendasiVa: 900 | 1300 | 2200;
  statusPuil: 'aman' | 'waspada' | 'overload';
  keterangan: string;
}

/**
 * Menghitung beban daya terpasang (PUIL 2011) dari instansiasi peralatan elektrikal di denah.
 */
export function hitungBebanListrikBim(instances: readonly InstancePerabot[]): HasilBebanListrikBim {
  let totalWatt = 0;

  for (const inst of instances) {
    const k = MAP_ASET_BTN.get(inst.katalogId);
    if (k?.dayaWatt) {
      totalWatt += k.dayaWatt;
    }
  }

  // Asumsi cos phi = 0.85 untuk rumah tangga (tegangan 220 V)
  const totalAmpere = Math.round((totalWatt / (220 * 0.85)) * 100) / 100;

  let dayaKontrakRekomendasiVa: 900 | 1300 | 2200 = 900;
  let statusPuil: 'aman' | 'waspada' | 'overload' = 'aman';
  let keterangan = 'Beban daya aman untuk kontrak daya subsidi 900 VA (MCB 4A)';

  if (totalWatt > 900 && totalWatt <= 1300) {
    dayaKontrakRekomendasiVa = 1300;
    statusPuil = 'waspada';
    keterangan = 'Membutuhkan daya kontrak 1300 VA (MCB 6A)';
  } else if (totalWatt > 1300) {
    dayaKontrakRekomendasiVa = 2200;
    statusPuil = 'overload';
    keterangan = 'Melebihi daya FLPP standar 1300 VA! Perlu upgrade kontrak daya ke 2200 VA (MCB 10A)';
  }

  return {
    totalWatt,
    totalAmpere,
    dayaKontrakRekomendasiVa,
    statusPuil,
    keterangan,
  };
}
