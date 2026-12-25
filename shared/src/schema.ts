/**
 * F001 - Skema Data Rumah
 * Fondasi tunggal. Twin, mesin anomali, overlay, dan chatbot membaca bentuk ini.
 *
 * Aturan (lihat docs/features/F001-skema-data-rumah.md):
 *  1. Satuan selalu meter dan derajat. Tidak ada satuan campur.
 *  2. Koordinat relatif terhadap titik [0,0] unit, bukan koordinat bumi.
 *  3. Setiap id unik dalam satu unit, berprefiks tipe.
 *  4. schemaVersion wajib.
 *  5. Field belum diisi bernilai null, bukan dihilangkan.
 */

export const SCHEMA_VERSION = '1.0.0' as const;

/** Prefiks id per jenis entitas. Aturan 3. */
export const ID_PREFIX = {
  ruangan: 'r-',
  bukaan: 'b-',
  sirkuit: 'c-',
  pipa: 'p-',
  slot: 's-',
  aset: 'a-',
  titikBeban: 't-',
  keluaranAir: 'o-',
  septic: 'st-',
  kamera: 'cam-',
  tandon: 'tk-',
} as const;

export type IdPrefixKind = keyof typeof ID_PREFIX;

/** Titik 2D pada denah, satuan meter. */
export type Titik2D = readonly [x: number, y: number];
/**
 * Titik 3D, satuan meter.
 * x dan y adalah koordinat DENAH, sama artinya dengan Titik2D.
 * z adalah KETINGGIAN dari lantai.
 * Konvensi ini dipilih supaya koordinat denah tidak berubah arti antara 2D dan 3D.
 */
export type Titik3D = readonly [x: number, y: number, z: number];

export type FungsiRuangan =
  | 'living' | 'kamar' | 'dapur' | 'kamar_mandi'
  | 'teras' | 'garasi' | 'gudang' | 'luar';

export interface Ruangan {
  id: string;
  nama: string;
  fungsi: FungsiRuangan;
  /** Polygon lantai, urutan berlawanan arah jarum jam. Satuan meter. */
  polygon: readonly Titik2D[];
  tinggiM: number;
}

export type JenisBukaan = 'pintu' | 'jendela' | 'ventilasi' | 'pintu_garasi';

export interface Bukaan {
  id: string;
  tipe: JenisBukaan;
  /** 'luar' bila menghadap ke luar bangunan. */
  dariRuangan: string;
  keRuangan: string;
  posisi: Titik2D;
  lebarM: number;
  tinggiM: number;
  /** Ketinggian ambang dari lantai. Jendela biasanya 0.9, pintu 0. */
  ambangM: number;
  /**
   * F126 - "Applicable" vs "non-applicable": `slotId` dari SlotPerangkat
   * berkapabilitas `aktuator_servo` yang BENAR-BENAR menggerakkan bukaan ini.
   * `null` berarti bukaan ini murni arsitektur -- tergambar di twin karena
   * memang ada di rumah, tapi tidak ada aktuator yang terhubung. Memerintah
   * membukanya tetap "berhasil" di tampilan (klien tidak punya cara menahannya),
   * tapi UI WAJIB mengatakan itu simulasi tampilan, bukan kondisi nyata.
   */
  kontrolSlotId: string | null;
}

export type JalurKabel = 'dinding' | 'plafon' | 'lantai' | 'tanam';

export interface SegmenKabel {
  dari: Titik3D;
  ke: Titik3D;
  jalur: JalurKabel;
  ruangan: string;
}

export type JenisTitikBeban = 'outlet' | 'lampu' | 'sakelar' | 'pompa' | 'tetap';

export interface TitikBeban {
  id: string;
  jenis: JenisTitikBeban;
  posisi: Titik3D;
  ruangan: string;
  vaNominal: number;
  /**
   * F126: `slotId` dari SlotPerangkat berkapabilitas `aktuator_relay` yang
   * bisa memutus titik beban INI SENDIRI (smart plug). `null` berarti titik
   * ini hanya bisa dipengaruhi lewat MCB sirkuit (matikan_sirkuit) -- yang
   * realistis untuk hampir semua stop kontak di rumah subsidi.
   */
  kontrolSlotId: string | null;
}

export interface SpesifikasiKabel {
  tipe: 'NYM' | 'NYA' | 'NYY';
  luasMm2: number;
}

export interface Sirkuit {
  id: string;
  nama: string;
  mcbAmpere: number;
  kabel: SpesifikasiKabel;
  segmen: readonly SegmenKabel[];
  titikBeban: readonly TitikBeban[];
  /** F027: sirkuit penerangan tidak boleh diputus otomatis. */
  penerangan: boolean;
}

export interface PanelListrik {
  id: string;
  posisi: Titik3D;
  ruangan: string;
  dayaTerpasangVA: number;
  pembumian: boolean;
}

export type JenisPipa = 'air_bersih' | 'air_kotor';
export type JalurPipa = 'dinding' | 'lantai' | 'plafon' | 'tanam';

export interface SegmenPipa {
  dari: Titik3D;
  ke: Titik3D;
  jalur: JalurPipa;
  ruangan: string;
}

export type JenisKeluaranAir = 'keran' | 'shower' | 'kloset' | 'floor_drain';

export interface KeluaranAir {
  id: string;
  jenis: JenisKeluaranAir;
  posisi: Titik3D;
  ruangan: string;
}

export interface Pipa {
  id: string;
  jenis: JenisPipa;
  diameterInci: number;
  bahan: 'PVC' | 'HDPE' | 'besi';
  segmen: readonly SegmenPipa[];
  keluaran: readonly KeluaranAir[];
  /** Hanya untuk jenis air_kotor. */
  menujuSeptic: string | null;
}

export interface TandonAir {
  id: string;
  posisi: Titik3D;
  kapasitasLiter: number;
  bahan: 'polyethylene' | 'stainless';
}

export interface SepticTank {
  id: string;
  /** F063 aturan 5: null bila posisi tidak diketahui. JANGAN diperkirakan. */
  posisi: Titik3D | null;
  volumeM3: number | null;
  jenis: 'konvensional' | 'biofilter' | 'komunal' | null;
}

export type JenisSumberAir = 'sumur_gali' | 'sumur_bor' | 'pdam';

export interface SumberAir {
  jenis: JenisSumberAir;
  /** null bila tidak diketahui, atau bila PDAM tanpa sumur. */
  posisi: Titik3D | null;
}

export type KapabilitasPerangkat =
  | 'gas' | 'suhu' | 'kelembapan' | 'asap' | 'co' | 'pm25'
  | 'listrik' | 'gerak' | 'kontak' | 'aliran_air'
  | 'aktuator_servo' | 'aktuator_relay' | 'buzzer';

export interface SlotPerangkat {
  slotId: string;
  ruangan: string;
  posisi: Titik3D;
  kapabilitas: readonly KapabilitasPerangkat[];
}

/**
 * F125 - Kamera Keamanan Privat.
 *
 * 'luar': mengawasi perimeter/halaman, selalu di ruangan sentinel 'luar'.
 * 'dalam': HANYA diizinkan di ruang ber-fungsi 'living' (ruang tamu/lobi) --
 * area bersama, bukan kamar atau kamar mandi. Ditegakkan di kamera.ts, bukan
 * sekadar konvensi data, supaya tidak ada jalan untuk menaruhnya di kamar
 * walau penghuni sendiri yang minta.
 */
export type JenisKamera = 'luar' | 'dalam';

export interface KameraKeamanan {
  id: string;
  jenis: JenisKamera;
  ruangan: string;
  posisi: Titik3D;
  /** Derajat dari sumbu +x denah menuju +y, arah hadap lensa. */
  arahDerajat: number;
  fovDerajat: number;
  /**
   * F126: dudukan kamera sudah terpasang DAN terhubung ke sistem (bisa
   * dilihat feednya). `false` = baru rencana/dudukan developer, belum ada
   * feed -- "non-applicable", bukan rusak.
   */
  terhubungSistem: boolean;
  /** Menyala/tidak. Hanya relevan bila `terhubungSistem` true. */
  aktif: boolean;
}

export type StatusSubsidi = 'FLPP' | 'KPP' | 'komersial' | null;

export interface Kepemilikan {
  statusSubsidi: StatusSubsidi;
  tanggalAkad: string | null;
  lockTahun: number | null;
  jumlahPenghuni: number | null;
}

export interface Alamat {
  cluster: string;
  blok: string;
  nomor: number;
  kota: string;
  lintang: number | null;
  bujur: number | null;
}

/** Unit rumah lengkap: hasil resolve template + override (F003). */
export interface UnitRumah {
  schemaVersion: string;
  unitId: string;
  templateId: string;
  templateVersi: string;
  alamat: Alamat;
  /** Arah hadap. Properti UNIT, bukan template (F002 aturan 4). */
  orientasiUtaraDerajat: number;
  cermin: boolean;
  luasBangunanM2: number;
  luasTanahM2: number;
  ruangan: readonly Ruangan[];
  bukaan: readonly Bukaan[];
  panel: PanelListrik | null;
  sirkuitListrik: readonly Sirkuit[];
  jalurPipa: readonly Pipa[];
  septicTank: SepticTank | null;
  sumberAir: SumberAir | null;
  tandonAir?: TandonAir | null;
  slotPerangkat: readonly SlotPerangkat[];
  /** F125: kosong pada varian tanpa kamera (lihat fiturVarian di kamera.ts). */
  kamera: readonly KameraKeamanan[];
  kepemilikan: Kepemilikan;
  catatanPenyimpangan: string | null;
}
