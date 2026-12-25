/**
 * F001 - Validator skema unit rumah.
 * Menolak data yang akan menghasilkan kesimpulan salah di hilir.
 */
import { ID_PREFIX, SCHEMA_VERSION, type UnitRumah } from './schema.ts';
import { periksaMcbVsKabel } from './kha.ts';

export type TingkatTemuan = 'kritis' | 'mayor' | 'minor' | 'data_kurang';

export interface Temuan {
  kode: string;
  tingkat: TingkatTemuan;
  pesan: string;
  path?: string;
}

export interface HasilValidasi {
  valid: boolean;
  /** Temuan kritis membuat valid = false. */
  temuan: Temuan[];
  /** Persen kelengkapan data. F052: jangan laporkan indeks tanpa ini. */
  kelengkapanPersen: number;
}

const WAJIB_ADA = ['schemaVersion', 'unitId', 'templateId', 'alamat'] as const;

export function validasiUnit(unit: UnitRumah): HasilValidasi {
  const t: Temuan[] = [];

  // --- Struktur dasar -------------------------------------------------
  for (const k of WAJIB_ADA) {
    if (!unit[k]) t.push({ kode: 'V01', tingkat: 'kritis', pesan: `Field wajib kosong: ${k}`, path: k });
  }
  if (unit.schemaVersion !== SCHEMA_VERSION) {
    t.push({
      kode: 'V02', tingkat: 'mayor',
      pesan: `schemaVersion ${unit.schemaVersion} berbeda dari ${SCHEMA_VERSION}. Perlu migrasi.`,
    });
  }
  if (unit.ruangan.length === 0) {
    t.push({ kode: 'V03', tingkat: 'kritis', pesan: 'Unit tanpa ruangan. Twin tidak bisa digenerate.' });
  }

  // --- Id unik dan berprefiks (aturan 3) ------------------------------
  const terlihat = new Set<string>();
  const cekId = (id: string, prefix: string, path: string) => {
    if (terlihat.has(id)) {
      t.push({ kode: 'V04', tingkat: 'kritis', pesan: `Id ganda: ${id}`, path });
    }
    terlihat.add(id);
    if (!id.startsWith(prefix)) {
      t.push({ kode: 'V05', tingkat: 'mayor', pesan: `Id ${id} harus berprefiks ${prefix}`, path });
    }
  };
  unit.ruangan.forEach((r, i) => cekId(r.id, ID_PREFIX.ruangan, `ruangan[${i}]`));
  unit.bukaan.forEach((b, i) => cekId(b.id, ID_PREFIX.bukaan, `bukaan[${i}]`));
  unit.sirkuitListrik.forEach((c, i) => cekId(c.id, ID_PREFIX.sirkuit, `sirkuitListrik[${i}]`));
  unit.jalurPipa.forEach((p, i) => cekId(p.id, ID_PREFIX.pipa, `jalurPipa[${i}]`));
  unit.slotPerangkat.forEach((s, i) => cekId(s.slotId, ID_PREFIX.slot, `slotPerangkat[${i}]`));

  // --- Rujukan ruangan ------------------------------------------------
  const idRuangan = new Set(unit.ruangan.map((r) => r.id));
  const ruanganAda = (id: string) => id === 'luar' || idRuangan.has(id);
  unit.bukaan.forEach((b, i) => {
    if (!ruanganAda(b.dariRuangan)) {
      t.push({ kode: 'V06', tingkat: 'mayor', pesan: `Bukaan ${b.id} merujuk ruangan tidak ada: ${b.dariRuangan}`, path: `bukaan[${i}]` });
    }
    if (!ruanganAda(b.keRuangan)) {
      t.push({ kode: 'V06', tingkat: 'mayor', pesan: `Bukaan ${b.id} merujuk ruangan tidak ada: ${b.keRuangan}`, path: `bukaan[${i}]` });
    }
  });

  // --- Geometri waras -------------------------------------------------
  unit.ruangan.forEach((r, i) => {
    if (r.polygon.length < 3) {
      t.push({ kode: 'V07', tingkat: 'kritis', pesan: `Ruangan ${r.id} polygon < 3 titik`, path: `ruangan[${i}]` });
    }
    if (!Number.isFinite(r.tinggiM) || r.tinggiM <= 0) {
      t.push({ kode: 'V08', tingkat: 'kritis', pesan: `Ruangan ${r.id} tinggi tidak wajar: ${r.tinggiM}`, path: `ruangan[${i}]` });
    }
  });
  if (unit.orientasiUtaraDerajat < 0 || unit.orientasiUtaraDerajat >= 360) {
    t.push({ kode: 'V09', tingkat: 'mayor', pesan: `orientasiUtaraDerajat harus 0..359, dapat ${unit.orientasiUtaraDerajat}` });
  }

  // --- E01 MCB vs kabel (F021 aturan 4, F028) -------------------------
  unit.sirkuitListrik.forEach((c, i) => {
    const h = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2);
    if (h.tingkat === 'pelanggaran') {
      t.push({ kode: 'E01', tingkat: 'kritis', pesan: `${c.nama}: ${h.pesan}`, path: `sirkuitListrik[${i}]` });
    } else if (h.tingkat === 'marginal') {
      t.push({ kode: 'E01', tingkat: 'mayor', pesan: `${c.nama}: ${h.pesan}`, path: `sirkuitListrik[${i}]` });
    } else if (h.tingkat === 'tidak_dikenal') {
      t.push({ kode: 'E06', tingkat: 'data_kurang', pesan: `${c.nama}: ${h.pesan}`, path: `sirkuitListrik[${i}]` });
    }
    if (c.titikBeban.length === 0) {
      t.push({ kode: 'E06', tingkat: 'data_kurang', pesan: `${c.nama} tanpa titik beban. Data tidak lengkap.`, path: `sirkuitListrik[${i}]` });
    }
  });

  // --- E07 pembumian --------------------------------------------------
  if (unit.panel && !unit.panel.pembumian) {
    t.push({ kode: 'E07', tingkat: 'kritis', pesan: 'Panel tanpa pembumian terdefinisi.' });
  }
  if (!unit.panel) {
    t.push({ kode: 'E06', tingkat: 'data_kurang', pesan: 'Panel listrik belum didata.' });
  }

  // --- Kelengkapan data ----------------------------------------------
  const cekLengkap: Array<[string, boolean]> = [
    ['ruangan', unit.ruangan.length > 0],
    ['bukaan', unit.bukaan.length > 0],
    ['panel', unit.panel !== null],
    ['sirkuit', unit.sirkuitListrik.length > 0],
    ['jalurPipa', unit.jalurPipa.length > 0],
    ['septicPosisi', unit.septicTank?.posisi != null],
    ['sumberAirPosisi', unit.sumberAir?.posisi != null || unit.sumberAir?.jenis === 'pdam'],
    ['slotPerangkat', unit.slotPerangkat.length > 0],
    ['jumlahPenghuni', unit.kepemilikan.jumlahPenghuni != null],
    ['koordinat', unit.alamat.lintang != null && unit.alamat.bujur != null],
  ];
  const terisi = cekLengkap.filter(([, ok]) => ok).length;
  const kelengkapanPersen = Math.round((terisi / cekLengkap.length) * 100);
  for (const [nama, ok] of cekLengkap) {
    if (!ok) t.push({ kode: 'D01', tingkat: 'data_kurang', pesan: `Data belum lengkap: ${nama}`, path: nama });
  }

  return { valid: !t.some((x) => x.tingkat === 'kritis'), temuan: t, kelengkapanPersen };
}
