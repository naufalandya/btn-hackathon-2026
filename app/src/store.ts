/** State twin di sisi klien. Sengaja ringan: Zustand, bukan Redux. */
import { create } from 'zustand';
import {
  generateGeometri, instansiasiUnit, type GeometriUnit, type Metrik, type UnitRumah,
  type ModeRumah, type HasilEvaluasiIntrusi,
  terapkanFiturVarian, validasiPenempatanKamera, idKameraBaru, kameraDefaultTipe36,
  periksaPagar, type Peran, type JenisKamera, type KameraKeamanan, type StatusSubsidi,
  layoutGridBaku, idKelompokBaru, type PosisiUnit, type KelompokUnit,
  DatabaseBimLocal, KATALOG_ASET_BTN, KATALOG_BUKAAN_BTN, KATALOG_MEP_BTN, KATALOG_RUANGAN_BTN,
  hitungRabUnit, snapKeGrid, snapKeSudut,
  PERABOT_BAKU_T36, hitungBebanListrikBim,
  type InstancePerabot, type HasilKalkulasiRab, type HasilBebanListrikBim, type ItemKatalogAset,
  type ItemKatalogBukaan, type ItemKatalogMep, type ItemKatalogRuangan,
  type BimUnitLengkapRecord, type Bukaan, type Ruangan, type TitikBeban, type KeluaranAir, type TataKawasanRecord,
  type JenisTitikBeban, type JenisKeluaranAir,
  type EventLinimasa, type InsidenTerkelompok,
} from '@sigap/shared';
import { PUSTAKA_SKENARIO, spesifikasiCluster, spesifikasiClusterB, TIPE36_V1 } from '@sigap/fixtures';
import databaseBimFixture from '../../fixtures/database-bim-tipe36.json';
import type { Skenario } from '@sigap/shared';
import type { RingkasanHunian } from '@sigap/server';
import {
  Asisten, Hub,
  type DiagnosaSegmen, type Jawaban, type RingkasanPerangkat, type RingkasanTermal,
  type StatusBeban, type Temuan, type TingkatBahaya,
} from '@sigap/server';
import type { HierarkiCluster } from '@sigap/shared';

/** F014: layer overlay. Maksimal 3 aktif (tidak termasuk 'perangkat'). */
export type Layer =
  | 'kelistrikan' | 'beban' | 'keselamatan' | 'keamanan' | 'termal'
  | 'udara' | 'air' | 'energi' | 'perawatan' | 'perangkat';

export const BATAS_LAYER_AKTIF = 3;

export const PRESET_LAYER: Record<string, Layer[]> = {
  keselamatan: ['keselamatan', 'perangkat'],
  kelistrikan: ['kelistrikan', 'beban', 'perangkat'],
  kelayakhunian: ['termal', 'udara', 'perangkat'],
  sanitasi: ['air', 'perangkat'],
};

export type ModeKamera = 'first-person' | 'dollhouse';

export interface BacaanMetrik { metrik: Metrik; nilai: number; mutu: string; ts: number }

interface StateTwin {
  unit: UnitRumah;
  geometri: GeometriUnit;
  daftarUnitId: string[];
  mode: ModeKamera;
  /**
   * F128: 'rumah' = tampilan ramah, dinding solid. 'jalur' = dinding/lantai
   * tembus pandang supaya jalur kabel (F022) dan pipa (F063) yang sudah
   * digambar lewat dinding benar-benar kelihatan, bukan terkubur di dalam
   * mesh solid.
   */
  modeVisual: 'rumah' | 'jalur';
  toggleModeVisual: () => void;
  /** Fitur Atap: Menampilkan atap pelana 3D tropis */
  tampilkanAtap: boolean;
  toggleAtap: () => void;
  layerAktif: Set<Layer>;
  pesanLayer: string | null;
  /** Ruangan tujuan teleport. Dikonsumsi oleh kontrol kamera. */
  tujuanRuangan: string | null;

  /** F004, F006, F007: bidang perangkat. */
  perangkat: RingkasanPerangkat[];
  slotDipilih: string | null;
  bacaan: Record<string, BacaanMetrik[]>;
  catatanPerintah: string | null;

  /** F031, F034, F111: keselamatan dan skenario. */
  temuan: Temuan[];
  statusRuangan: Map<string, TingkatBahaya>;
  skenarioAktif: Skenario | null;
  /** F026: segmen kabel tersangka + narasinya. */
  diagnosa: DiagnosaSegmen | null;

  /** F051: status termal per ruangan + agregat kelayakhunian. */
  termal: RingkasanTermal | null;

  /** F023 + F024: beban per sirkuit, beban terukur, dan baseline. */
  beban: StatusBeban | null;

  /** F091 + F092: hierarki portofolio 500 unit. */
  hierarki: HierarkiCluster | null;
  tampilKlaster: boolean;
  toggleKlaster: () => void;

  /**
   * F127: peta kompleks + pengelompokan admin. Tata letak TAMPILAN, bukan
   * koordinat bumi -- lihat kamera.ts untuk alasan privasi kamera tidak
   * pernah ikut muncul di sini.
   */
  layoutKompleks: PosisiUnit[];
  kelompokKompleks: KelompokUnit[];
  pindahUnitPeta: (unitId: string, x: number, z: number) => void;
  buatKelompokPeta: (nama: string, anggota: string[]) => KelompokUnit;
  hapusKelompokPeta: (id: string) => void;

  /** F113: percepatan waktu demo. */
  faktorWaktu: number;
  setFaktorWaktu: (f: number) => void;
  isiRiwayat: () => string;

  /** F122: mode pameran -- teks diperbesar untuk jarak 1,5 m. */
  modePameran: boolean;
  toggleModePameran: () => void;

  /** F044: mode rumah aktif dan F041 deteksi intrusi. */
  modeRumah: ModeRumah;
  statusIntrusi: HasilEvaluasiIntrusi | null;
  setModeRumah: (mode: ModeRumah) => void;

  /**
   * Dasbor kondisi rumah: pemakaian listrik dan air per alat, profil 24 jam,
   * dan dugaan kebocoran. Datang dari `MesinHunian` di server, yang
   * menyuntikkannya ke node simulasi -- bukan dikarang di klien.
   */
  hunian: RingkasanHunian | null;

  /**
   * F125: peran yang sedang "melihat" twin ini. Dipakai pagar.ts untuk
   * menggerbangi feed kamera -- sengaja ikut mengubah peran asisten chat,
   * supaya beralih ke admin juga langsung menolak perintah di jalur chat
   * (F104 aturan 5: satu implementasi, tiga pintu).
   */
  peran: Peran;
  setPeran: (p: Peran) => void;
  /** F125: daftar kamera unit aktif + kamera yang sedang dilihat feednya. */
  kameraDipilih: string | null;
  pilihKamera: (id: string | null) => void;
  tambahKamera: (jenis: JenisKamera, ruanganId: string) => { ok: boolean; alasan: string };
  hapusKamera: (id: string) => { ok: boolean; alasan: string };
  /** F125 aturan 3: ganti varian kepemilikan unit yang sedang dilihat (demo). */
  setVarianDemo: (status: StatusSubsidi) => void;

  /**
   * F126: status buka/tutup pintu yang TIDAK punya aktuator (kontrolSlotId
   * null) -- murni visual, disimpan di klien karena tidak ada perangkat
   * yang melaporkan apa pun untuk pintu ini.
   */
  pintuSimulasi: Record<string, boolean>;
  /**
   * Satu pintu jadi (1) perintah aktuator sungguhan lewat hub bila
   * `kontrolSlotId` terisi -- hasilnya bisa "belum terkonfirmasi" (F006),
   * atau (2) toggle lokal + peringatan jujur bila tidak ada aktuator sama
   * sekali. Dua jalur, satu fungsi, supaya panel tidak perlu tahu bedanya.
   */
  togglePintu: (bukaanId: string) => { ok: boolean; alasan: string; nyata: boolean };
  /** F126: smart plug per titik beban -- hanya jalan bila kontrolSlotId terisi. */
  toggleTitikBeban: (titikBebanId: string) => { ok: boolean; alasan: string };
  /** F126: aktifkan/putuskan kamera yang baru DUDUKAN (belum terhubung sistem). */
  toggleKoneksiKamera: (id: string) => { ok: boolean; alasan: string };

  /** F101: satu pertanyaan masuk, satu jawaban keluar. Tanpa internet. */
  tanyaAsisten: (ucapan: string) => Jawaban;

  muatUnit: (unitId: string) => void;
  setMode: (m: ModeKamera) => void;
  toggleLayer: (l: Layer) => void;
  pakaiPreset: (nama: keyof typeof PRESET_LAYER) => void;
  teleport: (ruanganId: string | null) => void;
  pilihSlot: (slotId: string | null) => void;
  segarkanPerangkat: () => void;
  kirimAksi: (deviceId: string, aksi: 'set_servo' | 'set_relay' | 'buzzer', nilai: number | string) => void;
  mulaiSkenario: (skenarioId: string) => void;
  resetDemo: () => void;
  akuiTemuan: (temuanId: string) => void;
  konfirmasiAman: (temuanId: string) => void;
  ambilLembarTukang: () => string;

  /** F045: Jejak aktivitas & linimasa peristiwa. */
  daftarLinimasa: EventLinimasa[];
  putarUlangInsiden: (insiden: InsidenTerkelompok) => void;

  /** F132 / F133 / F135: Mode Bangun ("The Sims" Housing Builder). */
  modeBangunAktif: boolean;
  toggleModeBangun: () => void;
  sedangDragId: string | null;
  setSedangDragId: (id: string | null) => void;
  tabStudio: 'perabot' | 'bukaan' | 'mep' | 'ruangan';
  setTabStudio: (tab: 'perabot' | 'bukaan' | 'mep' | 'ruangan') => void;
  perabotInstances: InstancePerabot[];
  itemTerpilihId: string | null;
  tipeTerpilih: 'perabot' | 'bukaan' | 'mep_listrik' | 'mep_pipa' | 'ruangan' | null;
  pilihItem: (id: string | null, tipe?: 'perabot' | 'bukaan' | 'mep_listrik' | 'mep_pipa' | 'ruangan') => void;
  tambahPerabotKeDenah: (katalogId: string) => void;
  geserPerabot: (id: string, deltaX: number, deltaY: number) => void;
  setPosisiPerabot: (id: string, x: number, y: number) => void;
  putarPerabot: (id: string, deltaDeg?: number) => void;
  hapusPerabotDariDenah: (id: string) => void;
  duplikatPerabot: (id: string) => void;
  pasangPerabotDiKoordinat: (katalogId: string, x: number, y: number) => void;
  modePenempatanKatalog: ItemKatalogAset | null;
  setModePenempatanKatalog: (item: ItemKatalogAset | null) => void;

  // Bukaan (Pintu & Jendela)
  modePenempatanBukaan: ItemKatalogBukaan | null;
  setModePenempatanBukaan: (item: ItemKatalogBukaan | null) => void;
  pasangBukaanDiTembok: (katalogId: string, posisi: [number, number], dariRuangan: string, keRuangan: string) => void;
  ubahBukaan: (id: string, patch: Partial<Bukaan>) => void;
  hapusBukaan: (id: string) => void;

  // MEP (Listrik & Sanitair)
  modePenempatanMep: ItemKatalogMep | null;
  setModePenempatanMep: (item: ItemKatalogMep | null) => void;
  pasangTitikMep: (katalogId: string, posisi: [number, number, number], ruanganId: string) => void;
  hapusTitikMep: (id: string) => void;

  // Ruangan (Room Modules)
  modePenempatanRuangan: ItemKatalogRuangan | null;
  setModePenempatanRuangan: (item: ItemKatalogRuangan | null) => void;
  pasangRuanganDiDenah: (katalogId: string, offset: [number, number]) => void;
  hapusRuanganDariDenah: (id: string) => void;

  posisiKursorLantai: [number, number, number] | null;
  setPosisiKursorLantai: (pos: [number, number, number] | null) => void;
  resetKeTemplate: () => void;
  simpanKeLokal: () => void;
  muatDariLokal: () => boolean;
  tenorKpr: number;
  setTenorKpr: (tahun: number) => void;
  rabBim: HasilKalkulasiRab;
  bebanListrikBim: HasilBebanListrikBim;
  tataKawasan: TataKawasanRecord;
  perbaruiTataKawasan: (kawasan: TataKawasanRecord) => void;
  /** F133: Sinkronisasi 1:1 seluruh elemen denah, ruangan, bukaan, MEP, dan perabot ke basis data BIM */
  sinkronkanKeDb: () => BimUnitLengkapRecord;
  unduhDatabaseJson: () => void;
  unduhDatabaseSql: () => void;
  /** F133: Impor basis data BIM lengkap (JSON) dan regenerasi 1:1 ke 3D */
  imporDatabaseJson: (jsonStr: string) => boolean;
}

const SPESIFIKASI = [...spesifikasiCluster(), ...spesifikasiClusterB()];

/**
 * Hub berjalan di browser dengan node simulasi (F114).
 * Semua perangkat berlabel `simulasi` -- itu jujur, dan badge F007 akan
 * berubah hijau sendiri begitu ESP32 fisik masuk lewat transport yang sama.
 */
let hub: Hub | null = null;
/**
 * Asisten dibuat sekali per unit, bukan per pertanyaan: ia menyimpan
 * permintaan yang sedang menunggu konfirmasi (F104), dan itu harus bertahan
 * antar pesan supaya "ya" punya arti.
 */
let asisten: Asisten | null = null;

const dbBimGlobal = new DatabaseBimLocal();

function inisialisasiPerabotUnit(unit: UnitRumah, paksaTemplate = false): InstancePerabot[] {
  const perabotMaster: InstancePerabot[] = (databaseBimFixture && Array.isArray((databaseBimFixture as any).perabot))
    ? ((databaseBimFixture as any).perabot as InstancePerabot[]).map((p) => ({
        ...p,
        posisi: [...p.posisi] as [number, number, number],
      }))
    : (PERABOT_BAKU_T36 as any);

  if (!paksaTemplate) {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(`sigap_bim_perabot_${unit.unitId}`);
        if (raw && dbBimGlobal.imporJson(raw)) {
          const items = [...dbBimGlobal.getPerabotAll()];
          let adaPerbaikan = false;

          // 1. Sinkronisasi aset baru dari DB master (AC Split, AC Outdoor, Kipas Plafon) jika belum ada di localStorage pengguna
          for (const masterItem of perabotMaster) {
            const ada = items.some(
              (it) => it.instanceId === masterItem.instanceId || it.katalogId === masterItem.katalogId
            );
            if (!ada) {
              items.push({
                ...masterItem,
                posisi: [...masterItem.posisi] as [number, number, number],
              });
              adaPerbaikan = true;
            }
          }

          // 2. Migrasi & sanitasi data usang: perbaiki jika tanaman/lampu sudut pernah tersimpan sebagai sofa
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it) continue;
            if (it.instanceId === 'prb-tanaman-sudut' && it.katalogId !== 'ast-plant-pot') {
              items[i] = { ...it, katalogId: 'ast-plant-pot', nama: 'Tanaman Sudut' };
              adaPerbaikan = true;
            } else if (it.instanceId === 'prb-lampu-lantai' && it.katalogId !== 'ast-lamp-floor') {
              items[i] = { ...it, katalogId: 'ast-lamp-floor', nama: 'Lampu Sudut' };
              adaPerbaikan = true;
            }
          }
          if (adaPerbaikan) {
            dbBimGlobal.imporJson(JSON.stringify(items));
            localStorage.setItem('sigap_bim_perabot_' + unit.unitId, dbBimGlobal.eksporJson());
            localStorage.setItem('sigap_bim_layout', dbBimGlobal.eksporJson());
          }
          return [...dbBimGlobal.getPerabotAll()];
        }
      }
    } catch {
      // Abaikan jika localStorage dibatasi browser
    }
  }

  // Muat dari Basis Data BIM Master (database-bim-tipe36.json)
  if (databaseBimFixture && Array.isArray((databaseBimFixture as any).perabot)) {
    const perabotDb = ((databaseBimFixture as any).perabot as InstancePerabot[]).map((p) => ({
      ...p,
      posisi: [...p.posisi] as [number, number, number],
    }));
    if (unit.cermin) {
      let minX = Infinity, maxX = -Infinity;
      for (const r of unit.ruangan) {
        for (const pt of r.polygon) {
          if (pt[0] < minX) minX = pt[0];
          if (pt[0] > maxX) maxX = pt[0];
        }
      }
      const sumbuX = Number.isFinite(minX) && Number.isFinite(maxX) ? minX + maxX : 6.0;
      const perabotCermin = perabotDb.map((item) => ({
        ...item,
        posisi: [sumbuX - item.posisi[0], item.posisi[1], item.posisi[2]] as [number, number, number],
        rotasiDeg: ((360 - item.rotasiDeg) % 360 + 360) % 360,
      }));
      dbBimGlobal.imporJson(JSON.stringify(perabotCermin));
    } else {
      dbBimGlobal.imporJson(JSON.stringify(perabotDb));
    }
    return [...dbBimGlobal.getPerabotAll()];
  }

  // Jika belum tersimpan di DB lokal, siapkan dari template baku
  if (unit.cermin) {
    let minX = Infinity, maxX = -Infinity;
    for (const r of unit.ruangan) {
      for (const p of r.polygon) {
        if (p[0] < minX) minX = p[0];
        if (p[0] > maxX) maxX = p[0];
      }
    }
    const sumbuX = Number.isFinite(minX) && Number.isFinite(maxX) ? minX + maxX : 6.0;
    const perabotCermin = PERABOT_BAKU_T36.map((item) => ({
      ...item,
      posisi: [sumbuX - item.posisi[0], item.posisi[1], item.posisi[2]] as [number, number, number],
      rotasiDeg: ((360 - item.rotasiDeg) % 360 + 360) % 360,
    }));
    dbBimGlobal.muatDariTemplate(perabotCermin);
  } else {
    dbBimGlobal.muatDariTemplate(PERABOT_BAKU_T36);
  }

  return [...dbBimGlobal.getPerabotAll()];
}

function ambilBatasDenah(geo: GeometriUnit) {
  let minX = 0, minZ = 0, maxX = 6, maxZ = 6;
  if (geo?.amplop && geo.amplop.length >= 3) {
    minX = Infinity; minZ = Infinity; maxX = -Infinity; maxZ = -Infinity;
    for (const [x, z] of geo.amplop) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }
  return { minX, minZ, maxX, maxZ };
}

function titikDiDalamPolygon(x: number, y: number, poly: readonly (readonly [number, number])[]): boolean {
  let diDalam = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]![0], yi = poly[i]![1];
    const xj = poly[j]![0], yj = poly[j]![1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) diDalam = !diDalam;
  }
  return diDalam;
}

function migrasiKameraUnit(kamera: readonly KameraKeamanan[]): KameraKeamanan[] {
  const baku = kameraDefaultTipe36();
  const luarBaku = baku.find((k) => k.id === 'cam-luar-depan');
  const dalamBaku = baku.find((k) => k.id === 'cam-dalam-lobi');

  return kamera.map((k) => {
    // Perbaiki outdoor camera jika masih pakai koordinat/arah lama (180 deg)
    if (k.id === 'cam-luar-depan' && (k.arahDerajat === 180 || (k.posisi[0] === 1.0 && k.posisi[1] === -0.5))) {
      return {
        ...k,
        posisi: luarBaku ? luarBaku.posisi : [1.2, -0.35, 2.4],
        arahDerajat: luarBaku ? luarBaku.arahDerajat : 265,
        fovDerajat: 90,
      };
    }
    // Perbaiki indoor camera jika masih pakai koordinat/arah lama (0 deg)
    if (k.id === 'cam-dalam-lobi' && (k.arahDerajat === 0 || (k.posisi[0] === 1.0 && k.posisi[1] === 0.5))) {
      return {
        ...k,
        posisi: dalamBaku ? dalamBaku.posisi : [0.35, 0.45, 2.5],
        arahDerajat: dalamBaku ? dalamBaku.arahDerajat : 68,
        fovDerajat: 95,
      };
    }
    return k;
  });
}

function bangunUnit(unitId: string, peran: Peran = 'penghuni') {
  const spec = SPESIFIKASI.find((s) => s.unitId === unitId) ?? SPESIFIKASI[0]!;
  const instansiasi = instansiasiUnit(TIPE36_V1, spec);
  // F125 aturan 3: varian KPP/komersial memasang kamera default; FLPP tidak.
  const unitMentah = terapkanFiturVarian(instansiasi.unit);
  let unit = {
    ...unitMentah,
    kamera: migrasiKameraUnit(unitMentah.kamera),
  };

  // Muat geometri, bukaan, dan utilitas MEP dari Basis Data BIM master 1:1
  if (unit.unitId === 'BTN-CLS01-A001' && databaseBimFixture) {
    unit = {
      ...unit,
      ruangan: (databaseBimFixture.ruangan as any) ?? unit.ruangan,
      bukaan: (databaseBimFixture.bukaan as any) ?? unit.bukaan,
      sirkuitListrik: (databaseBimFixture.sirkuitListrik as any) ?? unit.sirkuitListrik,
      jalurPipa: (databaseBimFixture.jalurPipa as any) ?? unit.jalurPipa,
    };
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const savedUnit = localStorage.getItem('sigap_bim_unit_' + unit.unitId);
      if (savedUnit) {
        const parsed = JSON.parse(savedUnit);
        if (parsed && Array.isArray(parsed.ruangan) && Array.isArray(parsed.bukaan)) {
          unit = {
            ...unit,
            ruangan: parsed.ruangan,
            bukaan: parsed.bukaan,
            sirkuitListrik: parsed.sirkuitListrik ?? unit.sirkuitListrik,
            jalurPipa: parsed.jalurPipa ?? unit.jalurPipa,
            luasBangunanM2: parsed.luasBangunanM2 ?? unit.luasBangunanM2,
          };
        }
      }
    }
  } catch {
    // Abaikan jika localStorage dibatasi browser
  }

  hub = new Hub([unit.unitId]);
  hub.isiSlotDenganSimulasi(unit.unitId, { 's-garasi': { servoMacetDi: 90 } });
  asisten = new Asisten(hub, unit.unitId, peran);
  hub.tick();

  if (databaseBimFixture && (databaseBimFixture as any).tataKawasan) {
    dbBimGlobal.setTataKawasan((databaseBimFixture as any).tataKawasan);
  }

  const perabot = inisialisasiPerabotUnit(unit);
  dbBimGlobal.sinkronkanDariUnit(unit, perabot, 10, 6.5);

  return {
    unit, geometri: generateGeometri(unit),
    perangkat: hub.ringkasan(unit.unitId),
    perabotInstances: perabot,
    tataKawasan: dbBimGlobal.getTataKawasan(),
    rabBim: dbBimGlobal.hitungRab(10, 6.5),
    bebanListrikBim: hitungBebanListrikBim(perabot),
    temuan: [], statusRuangan: new Map<string, TingkatBahaya>(), skenarioAktif: null,
    diagnosa: null,
    termal: hub.ringkasanTermal(unit.unitId),
    beban: hub.statusBeban(unit.unitId),
    hierarki: hub.hierarki(),
    modeRumah: hub.modeRumah(unit.unitId),
    statusIntrusi: hub.statusIntrusi(unit.unitId),
    hunian: hub.ringkasanHunian(unit.unitId),
  };
}

export function hubAktif(): Hub | null { return hub; }

/**
 * Unit peraga default: A001, Tipe 36/72 tidak dicerminkan, varian KPP dengan
 * paket instrumentasi lengkap. Unit FLPP murni ada di A002 dan seterusnya --
 * tombol varian di panel bisa memindahkannya kapan saja.
 */
const UNIT_AWAL = 'BTN-CLS01-A001';

const SEKARANG = Date.now();
const LINIMASA_AWAL: EventLinimasa[] = [
  {
    id: 'ev-gas-1',
    ts: SEKARANG - 28 * 60 * 1000,
    kategori: 'keselamatan',
    tingkat: 'waspada',
    sumber: 'simulasi',
    insidenId: 'ins-gas-01',
    ruanganId: 'r-dapur',
    narasi: 'Konsentrasi gas LPG terdeteksi naik ke 320 ppm di Dapur',
    dataSnapshot: { ruanganId: 'r-dapur', gasPpm: 320 },
  },
  {
    id: 'ev-gas-2',
    ts: SEKARANG - 27 * 60 * 1000 - 45 * 1000,
    kategori: 'keselamatan',
    tingkat: 'kritis',
    sumber: 'simulasi',
    insidenId: 'ins-gas-01',
    ruanganId: 'r-dapur',
    narasi: 'Gas LPG mencapai ambang batas kritis 450 ppm! Alarm buzzer aktif',
    dataSnapshot: { ruanganId: 'r-dapur', gasPpm: 450, buzzer: true },
  },
  {
    id: 'ev-gas-3',
    ts: SEKARANG - 27 * 60 * 1000 - 40 * 1000,
    kategori: 'keselamatan',
    tingkat: 'kritis',
    sumber: 'simulasi',
    insidenId: 'ins-gas-01',
    ruanganId: 'r-dapur',
    narasi: 'Mitigasi otomatis: Sirkuit Dapur diputus untuk eliminasi potensi percikan api',
    dataSnapshot: { sirkuitDapurMcb: 0 },
  },
  {
    id: 'ev-gas-4',
    ts: SEKARANG - 26 * 60 * 1000,
    kategori: 'keselamatan',
    tingkat: 'info',
    sumber: 'simulasi',
    insidenId: 'ins-gas-01',
    ruanganId: 'r-dapur',
    narasi: 'Penghuni mengakui temuan gas. Ventilasi dibuka dan situasi kembali aman',
    dataSnapshot: { gasPpm: 45, diakui: true },
  },
  {
    id: 'ev-beban-1',
    ts: SEKARANG - 15 * 60 * 1000,
    kategori: 'kelistrikan',
    tingkat: 'waspada',
    sumber: 'simulasi',
    ruanganId: 'r-dapur',
    narasi: 'Beban Sirkuit Dapur melonjak ke 92% kapasitas MCB 6A (1.180 VA)',
  },
  {
    id: 'ev-pintu-1',
    ts: SEKARANG - 45 * 60 * 1000,
    kategori: 'keamanan',
    tingkat: 'info',
    sumber: 'fisik',
    ruanganId: 'r-ruang-tamu',
    narasi: 'Pintu depan dibuka oleh penghuni',
  },
  {
    id: 'ev-mode-1',
    ts: SEKARANG - 120 * 60 * 1000,
    kategori: 'keamanan',
    tingkat: 'info',
    sumber: 'fisik',
    narasi: 'Mode rumah diubah menjadi di_rumah',
  },
];

const DAFTAR_UNIT_AWAL = SPESIFIKASI.map((s) => s.unitId);

function muatLayoutLocal(defaultDaftar: string[]): PosisiUnit[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('sigap_layout_kompleks') : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return layoutGridBaku(defaultDaftar);
}

function muatKelompokLocal(): KelompokUnit[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('sigap_kelompok_kompleks') : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function simpanLayoutLocal(layout: PosisiUnit[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('sigap_layout_kompleks', JSON.stringify(layout));
    }
  } catch {}
}

function simpanKelompokLocal(kelompok: KelompokUnit[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('sigap_kelompok_kompleks', JSON.stringify(kelompok));
    }
  } catch {}
}

export const useTwin = create<StateTwin>((set, get) => ({
  ...bangunUnit(UNIT_AWAL),
  daftarLinimasa: LINIMASA_AWAL,
  putarUlangInsiden: (insiden) => {
    const layer = new Set(get().layerAktif);
    if (insiden.kategori === 'keselamatan') layer.add('keselamatan');
    if (insiden.kategori === 'kelistrikan') layer.add('kelistrikan');
    layer.add('perangkat');
    const evPertama = insiden.events.find((e) => e.ruanganId);
    if (evPertama?.ruanganId) {
      get().teleport(evPertama.ruanganId);
    }
    set({ layerAktif: layer });
  },
  daftarUnitId: DAFTAR_UNIT_AWAL,
  layoutKompleks: muatLayoutLocal(DAFTAR_UNIT_AWAL),
  kelompokKompleks: muatKelompokLocal(),
  mode: 'dollhouse',
  modeVisual: 'rumah',
  layerAktif: new Set<Layer>(),
  pesanLayer: null,
  tujuanRuangan: null,
  slotDipilih: null,
  bacaan: {},
  catatanPerintah: null,
  temuan: [],
  statusRuangan: new Map<string, TingkatBahaya>(),
  skenarioAktif: null,
  diagnosa: null,
  termal: null,
  beban: null,
  hierarki: null,
  tampilKlaster: false,
  faktorWaktu: 1,
  modePameran: false,
  peran: 'penghuni',
  kameraDipilih: null,

  modeBangunAktif: false,
  sedangDragId: null,
  setSedangDragId: (id) => set({ sedangDragId: id }),
  tabStudio: 'perabot',
  setTabStudio: (tab) => set({
    tabStudio: tab,
    modePenempatanKatalog: null,
    modePenempatanBukaan: null,
    modePenempatanMep: null,
    modePenempatanRuangan: null,
  }),
  perabotInstances: [...dbBimGlobal.getPerabotAll()],
  itemTerpilihId: null,
  tipeTerpilih: null,
  tenorKpr: 10,
  rabBim: dbBimGlobal.hitungRab(10, 6.5),
  modePenempatanKatalog: null,
  modePenempatanBukaan: null,
  modePenempatanMep: null,
  modePenempatanRuangan: null,
  posisiKursorLantai: null,
  bebanListrikBim: hitungBebanListrikBim(dbBimGlobal.getPerabotAll()),
  tataKawasan: dbBimGlobal.getTataKawasan(),
  perbaruiTataKawasan: (kawasan) => {
    dbBimGlobal.setTataKawasan(kawasan);
    set({ tataKawasan: kawasan });
  },

  muatUnit: (unitId) => set((st) => {
    const dataUnit = bangunUnit(unitId, st.peran);
    return {
      ...dataUnit,
      itemTerpilihId: null,
      sedangDragId: null,
      modePenempatanKatalog: null,
      posisiKursorLantai: null,
      tujuanRuangan: null,
      slotDipilih: null,
      bacaan: {},
      catatanPerintah: null,
      kameraDipilih: null,
      pintuSimulasi: {},
    };
  }),

  /**
   * F125: beralih peran mengubah siapa yang boleh melihat feed kamera DAN
   * siapa yang boleh memerintah lewat chat -- asisten dibangun ulang dengan
   * peran baru supaya dua pintu itu memakai satu pagar yang sama persis.
   */
  setPeran: (peran) => {
    const unitId = get().unit.unitId;
    if (hub) asisten = new Asisten(hub, unitId, peran);
    set({ peran, kameraDipilih: null });
  },

  pilihKamera: (kameraDipilih) => set({ kameraDipilih }),

  tambahKamera: (jenis, ruanganId) => {
    const st = get();
    const pagar = periksaPagar(st.peran, 'kelola_kamera');
    if (!pagar.diizinkan) return { ok: false, alasan: pagar.alasan };
    const v = validasiPenempatanKamera(st.unit.ruangan, jenis, ruanganId);
    if (!v.boleh) return { ok: false, alasan: v.alasan };

    const contoh = kameraDefaultTipe36().find((k) => k.jenis === jenis)!;
    const baru: KameraKeamanan = {
      ...contoh, id: idKameraBaru(st.unit.kamera), ruangan: ruanganId,
    };
    set({ unit: { ...st.unit, kamera: [...st.unit.kamera, baru] } });
    return { ok: true, alasan: `${jenis === 'luar' ? 'Kamera luar' : 'Kamera dalam'} ditambahkan.` };
  },

  hapusKamera: (id) => {
    const st = get();
    const pagar = periksaPagar(st.peran, 'kelola_kamera');
    if (!pagar.diizinkan) return { ok: false, alasan: pagar.alasan };
    set({
      unit: { ...st.unit, kamera: st.unit.kamera.filter((k) => k.id !== id) },
      kameraDipilih: st.kameraDipilih === id ? null : st.kameraDipilih,
    });
    return { ok: true, alasan: 'Kamera dihapus.' };
  },

  /**
   * F125 aturan 3: demo switch varian. Mengganti kepemilikan unit yang
   * SEDANG DILIHAT lalu menata ulang kamera sesuai default varian baru --
   * bukti bahwa fitur ini pasang/lepas lewat data, bukan lewat kode baru
   * per tipe hunian.
   */
  setVarianDemo: (statusSubsidi) => {
    const st = get();
    const diset = { ...st.unit, kepemilikan: { ...st.unit.kepemilikan, statusSubsidi }, kamera: [] };
    set({ unit: terapkanFiturVarian(diset), kameraDipilih: null });
  },

  pintuSimulasi: {},

  togglePintu: (bukaanId) => {
    const st = get();
    const b = st.unit.bukaan.find((x) => x.id === bukaanId);
    if (!b) return { ok: false, alasan: 'Bukaan tidak dikenal.', nyata: false };

    // F126 jalur 2: tidak ada aktuator sama sekali -- toggle murni tampilan.
    if (!b.kontrolSlotId) {
      const terbukaBaru = !(st.pintuSimulasi[bukaanId] ?? false);
      set({ pintuSimulasi: { ...st.pintuSimulasi, [bukaanId]: terbukaBaru } });
      return {
        ok: true, nyata: false,
        alasan:
          `Pintu ini hanya ${terbukaBaru ? 'terbuka' : 'tertutup'} di tampilan simulasi -- ` +
          'tidak ada aktuator terpasang, jadi ini bukan kondisi dunia nyata.',
      };
    }

    // F126 jalur 1: aktuator sungguhan -- lewat hub, kena drift/konfirmasi F006.
    if (!hub) return { ok: false, alasan: 'Hub belum siap.', nyata: true };
    const r = st.perangkat.find((p) => p.slotId === b.kontrolSlotId);
    if (!r) return { ok: false, alasan: `Perangkat untuk ${b.kontrolSlotId} belum terdaftar.`, nyata: true };
    const terbukaSekarang = typeof r.reported.set_servo === 'number' && r.reported.set_servo >= 45;
    get().kirimAksi(r.deviceId, 'set_servo', terbukaSekarang ? 0 : 90);
    return { ok: true, nyata: true, alasan: get().catatanPerintah ?? 'Perintah dikirim.' };
  },

  toggleTitikBeban: (titikBebanId) => {
    const st = get();
    const sirkuit = st.unit.sirkuitListrik.find((c) => c.titikBeban.some((t) => t.id === titikBebanId));
    const titik = sirkuit?.titikBeban.find((t) => t.id === titikBebanId);
    if (!titik) return { ok: false, alasan: 'Titik beban tidak dikenal.' };
    if (!titik.kontrolSlotId) {
      return {
        ok: false,
        alasan:
          'Titik ini tidak punya smart plug individual -- hanya bisa dipengaruhi lewat ' +
          `MCB sirkuit ${sirkuit!.nama} (matikan seluruh sirkuit), bukan sendirian.`,
      };
    }
    if (!hub) return { ok: false, alasan: 'Hub belum siap.' };
    const r = st.perangkat.find((p) => p.slotId === titik.kontrolSlotId);
    if (!r) return { ok: false, alasan: `Perangkat untuk ${titik.kontrolSlotId} belum terdaftar.` };
    const nyalaSekarang = r.reported.set_relay === 'on';
    get().kirimAksi(r.deviceId, 'set_relay', nyalaSekarang ? 'off' : 'on');
    return { ok: true, alasan: get().catatanPerintah ?? 'Perintah dikirim.' };
  },

  toggleKoneksiKamera: (id) => {
    const st = get();
    const pagar = periksaPagar(st.peran, 'kelola_kamera');
    if (!pagar.diizinkan) return { ok: false, alasan: pagar.alasan };
    const k = st.unit.kamera.find((x) => x.id === id);
    if (!k) return { ok: false, alasan: 'Kamera tidak dikenal.' };
    const terhubungBaru = !k.terhubungSistem;
    set({
      unit: {
        ...st.unit,
        kamera: st.unit.kamera.map((x) => (x.id === id
          ? { ...x, terhubungSistem: terhubungBaru, aktif: terhubungBaru }
          : x)),
      },
    });
    return {
      ok: true,
      alasan: terhubungBaru
        ? 'Kamera terhubung ke sistem. Feed sekarang tersedia.'
        : 'Kamera diputuskan dari sistem -- dudukan tetap ada, feed tidak lagi tersedia.',
    };
  },

  setMode: (mode) => set({ mode }),

  /**
   * F128: masuk ke mode jalur mengganti layer ke preset kelistrikan+air,
   * karena dinding tembus pandang tanpa overlay itu tidak menunjukkan
   * apa-apa. Diganti (bukan ditambah) supaya tidak diam-diam melanggar
   * batas 3 layer aktif (F014 aturan 1) kalau layer lain sedang menyala.
   */
  toggleModeVisual: () => set((st) => {
    const modeVisual = st.modeVisual === 'rumah' ? 'jalur' : 'rumah';
    if (modeVisual === 'rumah') return { modeVisual };
    return {
      modeVisual, pesanLayer: null,
      layerAktif: new Set<Layer>(['kelistrikan', 'air', 'perangkat']),
    };
  }),

  tampilkanAtap: false,
  toggleAtap: () => set((st) => ({ tampilkanAtap: !st.tampilkanAtap })),
  pilihSlot: (slotDipilih) => set({ slotDipilih, catatanPerintah: null }),

  /** Dipanggil oleh timer di App: satu putaran telemetri lalu segarkan UI. */
  segarkanPerangkat: () => {
    if (!hub) return;
    hub.tick();
    const unitId = get().unit.unitId;
    const bacaan: Record<string, BacaanMetrik[]> = {};
    for (const p of hub.ringkasan(unitId)) {
      const d = hub.registry.ambil(p.deviceId);
      if (!d) continue;
      const daftar: BacaanMetrik[] = [];
      for (const m of d.metrikSah) {
        const e = hub.metrikTerakhir(p.deviceId, m);
        if (e?.nilai !== undefined) {
          daftar.push({ metrik: m, nilai: e.nilai, mutu: e.mutu ?? 'ok', ts: e.ts });
        }
      }
      bacaan[p.deviceId] = daftar;
    }
    set({
      perangkat: hub.ringkasan(unitId),
      bacaan,
      temuan: hub.deteksi.temuanAktif(unitId),
      statusRuangan: hub.statusKeselamatan(unitId),
      skenarioAktif: hub.skenario.skenarioAktif(),
      diagnosa: hub.diagnosaSegmen(unitId),
      termal: hub.ringkasanTermal(unitId),
      beban: hub.statusBeban(unitId),
      hunian: hub.ringkasanHunian(unitId),
      // Hierarki ikut disegarkan: indeks unit aktif bergerak saat sensor
      // melapor, dan dashboard harus menunjukkannya hidup.
      hierarki: hub.hierarki(),
      modeRumah: hub.modeRumah(unitId),
      statusIntrusi: hub.statusIntrusi(unitId),
    });
  },

  setModeRumah: (mode) => {
    if (!hub) return;
    const unitId = get().unit.unitId;
    hub.setModeRumah(unitId, mode, 'Kontrol UI');
    set({ modeRumah: mode, statusIntrusi: hub.statusIntrusi(unitId) });
  },

  /** F111 dan F122: satu hotkey memicu satu skenario. */
  mulaiSkenario: (skenarioId) => {
    if (!hub) return;
    const s = PUSTAKA_SKENARIO.find((x) => x.skenarioId === skenarioId);
    if (!s) return;
    hub.skenario.mulai(s, get().unit.unitId);
    // Layer yang relevan dinyalakan otomatis supaya hasilnya langsung terlihat.
    // Skenario listrik perlu layer KELISTRIKAN: segmen kabel tersangka tidak
    // kelihatan di layer keselamatan, dan di pameran tidak ada waktu untuk
    // mencari-cari layer yang benar.
    const layer = new Set(get().layerAktif);
    layer.add(s.kategori === 'listrik' ? 'kelistrikan' : 'keselamatan');
    layer.add('perangkat');
    set({
      skenarioAktif: s, layerAktif: layer, catatanPerintah: null,
      diagnosa: hub.diagnosaSegmen(get().unit.unitId),
    });
  },

  /** F122 aturan 3: reset demo di bawah 3 detik. Dipakai 50 kali per hari. */
  resetDemo: () => {
    const st = get();
    set({
      ...bangunUnit(st.unit.unitId, st.peran), slotDipilih: null, bacaan: {},
      catatanPerintah: null, kameraDipilih: null, pintuSimulasi: {},
    });
  },

  akuiTemuan: (temuanId) => {
    if (!hub) return;
    hub.deteksi.akui(temuanId, 'penghuni');
    set({ temuan: hub.deteksi.temuanAktif(get().unit.unitId) });
  },

  konfirmasiAman: (temuanId) => {
    if (!hub) return;
    hub.deteksi.konfirmasiAman(temuanId);
    const unitId = get().unit.unitId;
    set({ temuan: hub.deteksi.temuanAktif(unitId), statusRuangan: hub.statusKeselamatan(unitId) });
  },

  /**
   * F043 dan F104: kirim perintah aktuator.
   * F006 aturan 1: laporkan hasil NYATA, bukan asumsi berhasil.
   */
  kirimAksi: (deviceId, aksi, nilai) => {
    if (!hub) return;
    const h = hub.kirimPerintah(deviceId, aksi, nilai, 10);
    if (!h.ok) {
      set({ catatanPerintah: `Gagal: ${h.alasan}` });
      return;
    }
    const r = hub.ringkasan(get().unit.unitId).find((x) => x.deviceId === deviceId);
    const terkonfirmasi = r && r.drift.length === 0 && r.reported[aksi] === nilai;
    set({
      perangkat: hub.ringkasan(get().unit.unitId),
      catatanPerintah: terkonfirmasi
        ? `Terkonfirmasi perangkat: ${aksi} = ${nilai}`
        : `Perintah dikirim, BELUM terkonfirmasi perangkat (${aksi} = ${nilai})`,
    });
  },

  toggleLayer: (l) => {
    const aktif = new Set(get().layerAktif);
    if (aktif.has(l)) {
      aktif.delete(l);
      set({ layerAktif: aktif, pesanLayer: null });
      return;
    }
    // F014 aturan 1 dan 2: batas 3 layer, 'perangkat' tidak dihitung.
    const terhitung = [...aktif].filter((x) => x !== 'perangkat').length;
    if (l !== 'perangkat' && terhitung >= BATAS_LAYER_AKTIF) {
      set({
        pesanLayer:
          `Maksimal ${BATAS_LAYER_AKTIF} layer aktif agar tidak jadi bubur visual. ` +
          `Matikan satu layer, atau pakai preset di bawah.`,
      });
      return;
    }
    aktif.add(l);
    set({ layerAktif: aktif, pesanLayer: null });
  },

  pakaiPreset: (nama) => set({ layerAktif: new Set(PRESET_LAYER[nama]), pesanLayer: null }),
  teleport: (tujuanRuangan) => set({ tujuanRuangan, mode: 'first-person' }),

  /** F092: hotkey 9. Zoom keluar dari satu dapur ke 500 unit. */
  toggleKlaster: () => set((st) => ({ tampilKlaster: !st.tampilKlaster })),

  pindahUnitPeta: (unitId, x, z) => set((st) => {
    const layoutKompleks = st.layoutKompleks.map((p) => (p.unitId === unitId ? { ...p, x, z } : p));
    simpanLayoutLocal(layoutKompleks);
    return { layoutKompleks };
  }),

  buatKelompokPeta: (nama, anggota) => {
    const baru: KelompokUnit = { id: idKelompokBaru(get().kelompokKompleks), nama, anggota };
    const kelompokKompleks = [...get().kelompokKompleks, baru];
    simpanKelompokLocal(kelompokKompleks);
    set({ kelompokKompleks });
    return baru;
  },

  hapusKelompokPeta: (id) => set((st) => {
    const kelompokKompleks = st.kelompokKompleks.filter((k) => k.id !== id);
    simpanKelompokLocal(kelompokKompleks);
    return { kelompokKompleks };
  }),

  /** F122 aturan 4: teks diperbesar -- juri berdiri 1,5 m dari layar. */
  toggleModePameran: () => set((st) => ({ modePameran: !st.modePameran })),

  /**
   * F113: percepatan waktu. Hanya mengubah seberapa jauh satu tick
   * melangkah -- data fisik tidak pernah tersentuh (aturan 1).
   */
  setFaktorWaktu: (faktorWaktu) => {
    hub?.jam.setFaktor(faktorWaktu);
    set({ faktorWaktu });
  },

  /**
   * F113: isi riwayat 24 jam dalam satu klik, supaya `jam_di_atas_30` dan
   * indeks kelayakhunian bisa diperagakan tanpa menunggu sehari.
   */
  isiRiwayat: () => {
    if (!hub) return 'Hub belum siap.';
    const unitId = get().unit.unitId;
    const h = hub.isiRiwayat(unitId, 24);
    if (!h.ok) return h.alasan;
    set({
      termal: hub.ringkasanTermal(unitId),
      beban: hub.statusBeban(unitId),
      hierarki: hub.hierarki(),
    });
    return `${h.sampel} sampel riwayat 24 jam dibangkitkan (simulasi).`;
  },

  /**
   * F101: jalur chat. Tidak ada panggilan jaringan di sini sama sekali --
   * asisten mencocokkan intent lokal lalu membaca state twin lewat alat F103.
   */
  ambilLembarTukang: () => {
    if (!hub) return 'Hub belum siap.';
    return hub.cetakLembarTukang(get().unit.unitId);
  },
  tanyaAsisten: (ucapan) => {
    if (!asisten) {
      return {
        teks: 'Asisten belum siap.', intent: null, alatDipakai: [], ruanganTerkait: [],
        menungguKonfirmasi: null, perluLlm: false, adaAngka: false,
      };
    }
    const j = asisten.jawab(ucapan);
    // Perintah lewat chat mengubah state perangkat, jadi UI disegarkan dari
    // sumber yang sama dengan jalur hotspot. F104 aturan 5: satu implementasi.
    const unitId = get().unit.unitId;
    if (hub) {
      set({
        perangkat: hub.ringkasan(unitId),
        temuan: hub.deteksi.temuanAktif(unitId),
        statusRuangan: hub.statusKeselamatan(unitId),
        diagnosa: hub.diagnosaSegmen(unitId),
      });
    }
    return j;
  },

  toggleModeBangun: () => {
    const s = get();
    const baru = !s.modeBangunAktif;
    set({
      modeBangunAktif: baru,
      mode: baru ? 'dollhouse' : s.mode,
      itemTerpilihId: baru ? s.itemTerpilihId : null,
      sedangDragId: null,
    });
  },
  pilihItem: (id, tipe = "perabot") => set({ itemTerpilihId: id, tipeTerpilih: id ? (tipe || "perabot") : null }),
  tambahPerabotKeDenah: (katalogId) => {
    const k = KATALOG_ASET_BTN.find((a) => a.id === katalogId);
    if (!k) return;
    const baru = dbBimGlobal.tambahPerabot({
      katalogId: k.id,
      nama: k.nama,
      ruangan: 'r-ruang-tamu',
      posisi: [3.0, 1.8, 0],
      rotasiDeg: 0,
      skala: 1.0,
      terkunci: false,
    });
    const perabot = [...dbBimGlobal.getPerabotAll()];
    set({
      perabotInstances: perabot,
      itemTerpilihId: baru.instanceId,
      rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
      bebanListrikBim: hitungBebanListrikBim(perabot),
    });
  },
  geserPerabot: (id, deltaX, deltaY) => {
    const item = dbBimGlobal.getPerabotById(id);
    if (!item) return;
    const b = ambilBatasDenah(get().geometri);
    const nx = Math.max(b.minX + 0.02, Math.min(b.maxX - 0.02, Math.round((item.posisi[0] + deltaX) * 100) / 100));
    const ny = Math.max(b.minZ + 0.02, Math.min(b.maxZ - 0.02, Math.round((item.posisi[1] + deltaY) * 100) / 100));
    dbBimGlobal.ubahPerabot(id, { posisi: [nx, ny, item.posisi[2]] });
    set({ perabotInstances: [...dbBimGlobal.getPerabotAll()] });
  },
  setPosisiPerabot: (id, x, y) => {
    const item = dbBimGlobal.getPerabotById(id);
    if (!item) return;
    const b = ambilBatasDenah(get().geometri);
    const nx = Math.max(b.minX + 0.02, Math.min(b.maxX - 0.02, Math.round(x * 1000) / 1000));
    const ny = Math.max(b.minZ + 0.02, Math.min(b.maxZ - 0.02, Math.round(y * 1000) / 1000));
    dbBimGlobal.ubahPerabot(id, { posisi: [nx, ny, item.posisi[2]] });
    set({ perabotInstances: [...dbBimGlobal.getPerabotAll()] });
  },
  putarPerabot: (id, deltaDeg = 45) => {
    const item = dbBimGlobal.getPerabotById(id);
    if (!item) return;
    const nr = snapKeSudut(item.rotasiDeg + deltaDeg, 45);
    dbBimGlobal.ubahPerabot(id, { rotasiDeg: nr });
    set({ perabotInstances: [...dbBimGlobal.getPerabotAll()] });
  },
  hapusPerabotDariDenah: (id) => {
    dbBimGlobal.hapusPerabot(id);
    const perabot = [...dbBimGlobal.getPerabotAll()];
    set({
      perabotInstances: perabot,
      itemTerpilihId: null,
      rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
      bebanListrikBim: hitungBebanListrikBim(perabot),
    });
  },
  duplikatPerabot: (id) => {
    const item = dbBimGlobal.getPerabotById(id);
    if (!item) return;
    const b = ambilBatasDenah(get().geometri);
    const nx = snapKeGrid(Math.min(b.maxX - 0.2, item.posisi[0] + 0.3), 0.1);
    const ny = snapKeGrid(Math.min(b.maxZ - 0.2, item.posisi[1] + 0.3), 0.1);
    const baru = dbBimGlobal.tambahPerabot({
      ...item,
      posisi: [nx, ny, item.posisi[2]],
    });
    const perabot = [...dbBimGlobal.getPerabotAll()];
    set({
      perabotInstances: perabot,
      itemTerpilihId: baru.instanceId,
      rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
      bebanListrikBim: hitungBebanListrikBim(perabot),
    });
  },
  pasangPerabotDiKoordinat: (katalogId, x, y) => {
    const k = KATALOG_ASET_BTN.find((a) => a.id === katalogId);
    if (!k) return;
    const b = ambilBatasDenah(get().geometri);
    const nx = snapKeGrid(Math.max(b.minX + 0.15, Math.min(b.maxX - 0.15, x)), 0.1);
    const ny = snapKeGrid(Math.max(b.minZ + 0.15, Math.min(b.maxZ - 0.15, y)), 0.1);
    const ruangan = get().unit.ruangan.find((r) => titikDiDalamPolygon(nx, ny, r.polygon));
    const ruanganId = ruangan?.id ?? (get().unit.ruangan[0]?.id ?? 'r-ruang-tamu');
    const baru = dbBimGlobal.tambahPerabot({
      katalogId: k.id,
      nama: k.nama,
      ruangan: ruanganId,
      posisi: [nx, ny, 0],
      rotasiDeg: 0,
      skala: 1.0,
      terkunci: false,
    });
    const perabot = [...dbBimGlobal.getPerabotAll()];
    set({
      perabotInstances: perabot,
      itemTerpilihId: baru.instanceId,
      modePenempatanKatalog: null,
      posisiKursorLantai: null,
      rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
      bebanListrikBim: hitungBebanListrikBim(perabot),
    });
  },
  setModePenempatanKatalog: (item) => set({
    modePenempatanKatalog: item,
    modePenempatanBukaan: null,
    modePenempatanMep: null,
    modePenempatanRuangan: null,
  }),
  setModePenempatanBukaan: (item) => set({
    modePenempatanBukaan: item,
    modePenempatanKatalog: null,
    modePenempatanMep: null,
    modePenempatanRuangan: null,
  }),
  setModePenempatanMep: (item) => set({
    modePenempatanMep: item,
    modePenempatanKatalog: null,
    modePenempatanBukaan: null,
    modePenempatanRuangan: null,
  }),
  setModePenempatanRuangan: (item) => set({
    modePenempatanRuangan: item,
    modePenempatanKatalog: null,
    modePenempatanBukaan: null,
    modePenempatanMep: null,
  }),
  pasangBukaanDiTembok: (katalogId, posisi, dariRuangan, keRuangan) => {
    const k = KATALOG_BUKAAN_BTN.find((a) => a.id === katalogId);
    if (!k) return;
    const bukaanBaru: Bukaan = {
      id: `bukaan-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      tipe: k.tipe,
      posisi: [snapKeGrid(posisi[0], 0.1), snapKeGrid(posisi[1], 0.1)],
      lebarM: k.lebarM,
      tinggiM: k.tinggiM,
      ambangM: k.ambangM,
      dariRuangan: dariRuangan || 'luar',
      keRuangan: keRuangan || (get().unit.ruangan[0]?.id ?? 'r-ruang-tamu'),
      kontrolSlotId: null,
    };
    dbBimGlobal.tambahBukaan(bukaanBaru);
    const unitLama = get().unit;
    const unitBaru: UnitRumah = {
      ...unitLama,
      bukaan: [...unitLama.bukaan, bukaanBaru],
    };
    const geometriBaru = generateGeometri(unitBaru);
    set({
      unit: unitBaru,
      geometri: geometriBaru,
      itemTerpilihId: bukaanBaru.id,
      tipeTerpilih: 'bukaan',
      modePenempatanBukaan: null,
      posisiKursorLantai: null,
    });
    get().sinkronkanKeDb();
  },
  ubahBukaan: (id, patch) => {
    dbBimGlobal.ubahBukaan(id, patch);
    const unitLama = get().unit;
    const unitBaru: UnitRumah = {
      ...unitLama,
      bukaan: unitLama.bukaan.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    };
    const geometriBaru = generateGeometri(unitBaru);
    set({
      unit: unitBaru,
      geometri: geometriBaru,
    });
    get().sinkronkanKeDb();
  },
  hapusBukaan: (id) => {
    dbBimGlobal.hapusBukaan(id);
    const unitLama = get().unit;
    const unitBaru: UnitRumah = {
      ...unitLama,
      bukaan: unitLama.bukaan.filter((b) => b.id !== id),
    };
    const geometriBaru = generateGeometri(unitBaru);
    set({
      unit: unitBaru,
      geometri: geometriBaru,
      itemTerpilihId: null,
      tipeTerpilih: null,
    });
    get().sinkronkanKeDb();
  },
  pasangTitikMep: (katalogId, posisi, ruanganId) => {
    const k = KATALOG_MEP_BTN.find((a) => a.id === katalogId);
    if (!k) return;
    const unitLama = get().unit;
    let unitBaru: UnitRumah = { ...unitLama };

    if (k.kategori === 'listrik') {
      const titikBaru: TitikBeban = {
        id: `tb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        jenis: k.jenis as JenisTitikBeban,
        posisi: [snapKeGrid(posisi[0], 0.1), snapKeGrid(posisi[1], 0.1), posisi[2]],
        ruangan: ruanganId || (unitLama.ruangan[0]?.id ?? 'r-ruang-tamu'),
        vaNominal: k.vaNominal ?? 100,
        kontrolSlotId: null,
      };
      const sirkuitPertama = unitLama.sirkuitListrik[0];
      const sirkuitId = sirkuitPertama?.id ?? 's-utama';
      dbBimGlobal.tambahTitikBeban(sirkuitId, titikBaru);

      unitBaru = {
        ...unitLama,
        sirkuitListrik: unitLama.sirkuitListrik.map((s, idx) =>
          idx === 0 ? { ...s, titikBeban: [...s.titikBeban, titikBaru] } : s
        ),
      };
      set({
        unit: unitBaru,
        itemTerpilihId: titikBaru.id,
        tipeTerpilih: 'mep_listrik',
        modePenempatanMep: null,
        posisiKursorLantai: null,
      });
    } else {
      const keluaranBaru: KeluaranAir = {
        id: `out-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        jenis: k.jenis as JenisKeluaranAir,
        posisi: [snapKeGrid(posisi[0], 0.1), snapKeGrid(posisi[1], 0.1), posisi[2]],
        ruangan: ruanganId || (unitLama.ruangan[0]?.id ?? 'r-kamar-mandi'),
      };
      const pipaPertama = unitLama.jalurPipa[0];
      const pipaId = pipaPertama?.id ?? 'p-utama';
      dbBimGlobal.tambahKeluaranAir(pipaId, keluaranBaru);

      unitBaru = {
        ...unitLama,
        jalurPipa: unitLama.jalurPipa.map((p, idx) =>
          idx === 0 ? { ...p, keluaran: [...p.keluaran, keluaranBaru] } : p
        ),
      };
      set({
        unit: unitBaru,
        itemTerpilihId: keluaranBaru.id,
        tipeTerpilih: 'mep_pipa',
        modePenempatanMep: null,
        posisiKursorLantai: null,
      });
    }
    get().sinkronkanKeDb();
  },
  hapusTitikMep: (id) => {
    dbBimGlobal.hapusTitikBeban(id);
    dbBimGlobal.hapusKeluaranAir(id);
    const unitLama = get().unit;
    const unitBaru: UnitRumah = {
      ...unitLama,
      sirkuitListrik: unitLama.sirkuitListrik.map((s) => ({
        ...s,
        titikBeban: s.titikBeban.filter((tb) => tb.id !== id),
      })),
      jalurPipa: unitLama.jalurPipa.map((p) => ({
        ...p,
        keluaran: p.keluaran.filter((k) => k.id !== id),
      })),
    };
    set({
      unit: unitBaru,
      itemTerpilihId: null,
      tipeTerpilih: null,
    });
    get().sinkronkanKeDb();
  },
  pasangRuanganDiDenah: (katalogId, offset) => {
    const k = KATALOG_RUANGAN_BTN.find((a) => a.id === katalogId);
    if (!k) return;
    const ox = snapKeGrid(offset[0], 0.5);
    const oy = snapKeGrid(offset[1], 0.5);
    const id = `ruang-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const ruanganBaru: Ruangan = {
      id,
      nama: k.nama.split(' (')[0] ?? k.nama,
      fungsi: k.fungsi,
      tinggiM: k.tinggiM,
      polygon: [
        [ox, oy],
        [ox + k.lebarM, oy],
        [ox + k.lebarM, oy + k.panjangM],
        [ox, oy + k.panjangM],
      ],
    };
    dbBimGlobal.tambahRuangan(ruanganBaru);
    const unitLama = get().unit;
    const unitBaru: UnitRumah = {
      ...unitLama,
      ruangan: [...unitLama.ruangan, ruanganBaru],
      luasBangunanM2: unitLama.luasBangunanM2 + (k.lebarM * k.panjangM),
    };
    const geometriBaru = generateGeometri(unitBaru);
    set({
      unit: unitBaru,
      geometri: geometriBaru,
      itemTerpilihId: ruanganBaru.id,
      tipeTerpilih: 'ruangan',
      modePenempatanRuangan: null,
      posisiKursorLantai: null,
    });
    get().sinkronkanKeDb();
  },
  hapusRuanganDariDenah: (id) => {
    dbBimGlobal.hapusRuangan(id);
    const unitLama = get().unit;
    const ruanganDihapus = unitLama.ruangan.find((r) => r.id === id);
    const luasDihapus = ruanganDihapus ? ruanganDihapus.polygon.length * 2 : 0;
    const unitBaru: UnitRumah = {
      ...unitLama,
      ruangan: unitLama.ruangan.filter((r) => r.id !== id),
      bukaan: unitLama.bukaan.filter((b) => b.dariRuangan !== id && b.keRuangan !== id),
      luasBangunanM2: Math.max(21, unitLama.luasBangunanM2 - luasDihapus),
    };
    const geometriBaru = generateGeometri(unitBaru);
    set({
      unit: unitBaru,
      geometri: geometriBaru,
      itemTerpilihId: null,
      tipeTerpilih: null,
    });
    get().sinkronkanKeDb();
  },
  setPosisiKursorLantai: (pos) => set({ posisiKursorLantai: pos }),
  resetKeTemplate: () => {
    const unit = get().unit;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(`sigap_bim_perabot_${unit.unitId}`);
        localStorage.removeItem('sigap_bim_layout');
      }
    } catch {
      // Abaikan jika localStorage dibatasi browser
    }
    const perabot = inisialisasiPerabotUnit(unit, true);
    set({
      perabotInstances: perabot,
      itemTerpilihId: null,
      rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
      bebanListrikBim: hitungBebanListrikBim(perabot),
    });
  },
  simpanKeLokal: () => {
    get().sinkronkanKeDb();
  },
  sinkronkanKeDb: () => {
    const st = get();
    const record = dbBimGlobal.sinkronkanDariUnit(st.unit, st.perabotInstances, st.tenorKpr, 6.5);
    try {
      if (typeof localStorage !== 'undefined') {
        const json = JSON.stringify(record, null, 2);
        localStorage.setItem(`sigap_bim_db_${st.unit.unitId}`, json);
        localStorage.setItem(`sigap_bim_unit_${st.unit.unitId}`, JSON.stringify(st.unit));
        localStorage.setItem(`sigap_bim_perabot_${st.unit.unitId}`, dbBimGlobal.eksporJson());
        localStorage.setItem('sigap_bim_layout', dbBimGlobal.eksporJson());
      }
    } catch {
      // Abaikan jika localStorage dibatasi browser
    }
    set({
      perabotInstances: [...record.perabot],
      rabBim: record.rab,
      bebanListrikBim: record.bebanListrik,
    });
    return record;
  },
  unduhDatabaseJson: () => {
    const record = get().sinkronkanKeDb();
    const jsonStr = JSON.stringify(record, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `database-bim-1to1-${record.unitId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
  unduhDatabaseSql: () => {
    get().sinkronkanKeDb();
    const sqlStr = dbBimGlobal.eksporSqliteDdl();
    const blob = new Blob([sqlStr], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema-bim-1to1-${get().unit.unitId}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  },
  imporDatabaseJson: (jsonStr: string) => {
    const record = dbBimGlobal.imporDatabaseJsonLengkap(jsonStr);
    if (!record) return false;
    const unitLengkap: UnitRumah = {
      ...get().unit,
      ruangan: record.ruangan,
      bukaan: record.bukaan,
      sirkuitListrik: record.sirkuitListrik,
      jalurPipa: record.jalurPipa,
      luasBangunanM2: record.luasBangunanM2 ?? get().unit.luasBangunanM2,
    };
    const geometriBaru = generateGeometri(unitLengkap);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`sigap_bim_db_${record.unitId}`, jsonStr);
        localStorage.setItem(`sigap_bim_unit_${record.unitId}`, JSON.stringify(unitLengkap));
        localStorage.setItem(`sigap_bim_perabot_${record.unitId}`, JSON.stringify(record.perabot));
        localStorage.setItem('sigap_bim_layout', JSON.stringify(record.perabot));
      }
    } catch {
      // Abaikan jika localStorage dibatasi browser
    }
    set({
      unit: unitLengkap,
      geometri: geometriBaru,
      perabotInstances: [...record.perabot],
      rabBim: record.rab,
      bebanListrikBim: record.bebanListrik,
      itemTerpilihId: null,
      tipeTerpilih: null,
    });
    return true;
  },
  muatDariLokal: () => {
    try {
      if (typeof localStorage !== 'undefined') {
        const unitId = get().unit.unitId;
        let raw = localStorage.getItem(`sigap_bim_perabot_${unitId}`);
        if (!raw) raw = localStorage.getItem('sigap_bim_layout');
        if (raw && dbBimGlobal.imporJson(raw)) {
          const items = [...dbBimGlobal.getPerabotAll()];
          let adaPerbaikan = false;
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it) continue;
            if (it.instanceId === 'prb-tanaman-sudut' && it.katalogId !== 'ast-plant-pot') {
              items[i] = { ...it, katalogId: 'ast-plant-pot', nama: 'Tanaman Sudut' };
              adaPerbaikan = true;
            } else if (it.instanceId === 'prb-lampu-lantai' && it.katalogId !== 'ast-lamp-floor') {
              items[i] = { ...it, katalogId: 'ast-lamp-floor', nama: 'Lampu Sudut' };
              adaPerbaikan = true;
            }
          }
          if (adaPerbaikan) {
            dbBimGlobal.imporJson(JSON.stringify(items));
          }
          const perabot = [...dbBimGlobal.getPerabotAll()];
          set({
            perabotInstances: perabot,
            rabBim: dbBimGlobal.hitungRab(get().tenorKpr, 6.5),
            bebanListrikBim: hitungBebanListrikBim(perabot),
          });
          return true;
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
    return false;
  },
  setTenorKpr: (tahun) => {
    set({
      tenorKpr: tahun,
      rabBim: dbBimGlobal.hitungRab(tahun, 6.5),
    });
  },
}));
