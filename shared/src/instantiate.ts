/**
 * F003 - Instansiasi Unit dari Template
 *
 * Unit = template + daftar override. JANGAN pernah menyalin seluruh template.
 * Override terurut dan idempoten: urutan sama menghasilkan hasil sama.
 */
import type { Alamat, Kepemilikan, Titik2D, Titik3D, UnitRumah } from './schema.ts';
import { SCHEMA_VERSION } from './schema.ts';
import type { TemplateRumah } from './template.ts';

export type OpOverride = 'tambah' | 'ubah' | 'hapus';

export interface Override {
  op: OpOverride;
  /** tambah: nama koleksi. ubah: koleksi/id/field[/subfield]. hapus: koleksi/id. */
  path: string;
  nilai?: unknown;
  /** Alasan perubahan. Wajib untuk audit (F081). */
  alasan?: string;
}

export interface SpesifikasiUnit {
  unitId: string;
  templateId: string;
  templateVersi: string;
  alamat: Alamat;
  orientasiUtaraDerajat: number;
  cermin: boolean;
  override: readonly Override[];
  kepemilikan: Kepemilikan;
  catatanPenyimpangan: string | null;
}

export type KoleksiUnit =
  | 'ruangan' | 'bukaan' | 'sirkuitListrik' | 'jalurPipa' | 'slotPerangkat' | 'kamera';

const KOLEKSI: readonly KoleksiUnit[] =
  ['ruangan', 'bukaan', 'sirkuitListrik', 'jalurPipa', 'slotPerangkat', 'kamera'];

/**
 * Objek tunggal (bukan koleksi) yang juga bisa di-override.
 * Diperlukan karena kesenjangan data as-built yang paling sering terjadi di
 * lapangan adalah posisi septic tank dan sumur yang tidak pernah didokumentasikan.
 * Lihat F063 aturan 5 dan F065.
 */
export type ObjekTunggalUnit = 'panel' | 'septicTank' | 'sumberAir' | 'tandonAir';

const TUNGGAL: readonly ObjekTunggalUnit[] = ['panel', 'septicTank', 'sumberAir', 'tandonAir'];

/** slotPerangkat memakai slotId, sisanya memakai id. */
function kunciId(koleksi: string): string {
  return koleksi === 'slotPerangkat' ? 'slotId' : 'id';
}

export interface HasilInstansiasi {
  unit: UnitRumah;
  /** Override yang tidak bisa diterapkan. Jangan diabaikan diam-diam. */
  gagal: Array<{ override: Override; alasan: string }>;
  /** Override yang menaikkan risiko (aturan 3). */
  risiko: Array<{ kode: string; pesan: string }>;
}

/** Menulis nilai ke field bersarang. Mengembalikan false bila gagal. */
function tulisField(
  objek: Record<string, unknown>,
  jalur: readonly string[],
  nilai: unknown,
  ov: Override,
  gagal: HasilInstansiasi['gagal'],
): boolean {
  let target = objek;
  for (let i = 0; i < jalur.length - 1; i++) {
    const next = target[jalur[i] as string];
    if (typeof next !== 'object' || next === null) {
      gagal.push({ override: ov, alasan: `field bersarang tidak ada: ${jalur[i]}` });
      return false;
    }
    target = next as Record<string, unknown>;
  }
  const terakhir = jalur[jalur.length - 1] as string;
  if (!(terakhir in target)) {
    gagal.push({ override: ov, alasan: `field tidak ada: ${terakhir}` });
    return false;
  }
  target[terakhir] = nilai;
  return true;
}

export function instansiasiUnit(tpl: TemplateRumah, spec: SpesifikasiUnit): HasilInstansiasi {
  const gagal: HasilInstansiasi['gagal'] = [];
  const risiko: HasilInstansiasi['risiko'] = [];

  // Salinan dalam, supaya template tetap immutable (F002 aturan 1).
  const unit: UnitRumah = structuredClone({
    schemaVersion: SCHEMA_VERSION,
    unitId: spec.unitId,
    templateId: tpl.templateId,
    templateVersi: tpl.versi,
    alamat: spec.alamat,
    orientasiUtaraDerajat: spec.orientasiUtaraDerajat,
    cermin: spec.cermin,
    luasBangunanM2: tpl.luasBangunanM2,
    luasTanahM2: tpl.luasTanahM2,
    ruangan: tpl.ruangan,
    bukaan: tpl.bukaan,
    panel: tpl.panelBaku,
    sirkuitListrik: tpl.sirkuitBaku,
    jalurPipa: tpl.jalurPipaBaku,
    septicTank: tpl.septicBaku,
    sumberAir: tpl.sumberAirBaku,
    tandonAir: tpl.tandonBaku ?? null,
    slotPerangkat: tpl.slotPerangkatBaku,
    kamera: tpl.kameraBaku,
    kepemilikan: spec.kepemilikan,
    catatanPenyimpangan: spec.catatanPenyimpangan,
  }) as UnitRumah;

  const mut = unit as unknown as Record<string, unknown[]>;

  for (const ov of spec.override) {
    const bagian = ov.path.split('/');
    const akar = bagian[0] as string;

    // --- Objek tunggal: panel, septicTank, sumberAir -------------------
    if (TUNGGAL.includes(akar as ObjekTunggalUnit)) {
      const rec = unit as unknown as Record<string, unknown>;
      if (ov.op === 'hapus') {
        if (bagian.length !== 1) {
          gagal.push({ override: ov, alasan: 'op hapus objek tunggal: path harus nama objek saja' });
          continue;
        }
        rec[akar] = null;
        continue;
      }
      if (ov.op === 'tambah') {
        rec[akar] = structuredClone(ov.nilai);
        continue;
      }
      // op ubah: tembus field bersarang pada objek tunggal.
      const objek = rec[akar];
      if (objek === null || typeof objek !== 'object') {
        gagal.push({ override: ov, alasan: `${akar} bernilai null, tidak bisa diubah per field` });
        continue;
      }
      const jalur = bagian.slice(1);
      if (jalur.length === 0) {
        gagal.push({ override: ov, alasan: `op ubah ${akar}: path butuh nama field` });
        continue;
      }
      if (!tulisField(objek as Record<string, unknown>, jalur, ov.nilai, ov, gagal)) continue;
      continue;
    }

    const koleksi = akar as KoleksiUnit;
    if (!KOLEKSI.includes(koleksi)) {
      gagal.push({ override: ov, alasan: `koleksi tidak dikenal: ${koleksi}` });
      continue;
    }
    const arr = mut[koleksi] as Array<Record<string, unknown>>;
    const kunci = kunciId(koleksi);

    if (ov.op === 'tambah') {
      if (bagian.length !== 1) {
        gagal.push({ override: ov, alasan: 'op tambah: path harus nama koleksi saja' });
        continue;
      }
      const nilai = ov.nilai as Record<string, unknown>;
      if (!nilai || typeof nilai[kunci] !== 'string') {
        gagal.push({ override: ov, alasan: `op tambah: nilai harus objek dengan ${kunci}` });
        continue;
      }
      if (arr.some((x) => x[kunci] === nilai[kunci])) {
        gagal.push({ override: ov, alasan: `id sudah ada: ${String(nilai[kunci])}` });
        continue;
      }
      arr.push(structuredClone(nilai));
      continue;
    }

    const id = bagian[1];
    if (!id) {
      gagal.push({ override: ov, alasan: `op ${ov.op}: path butuh id` });
      continue;
    }
    const idx = arr.findIndex((x) => x[kunci] === id);
    if (idx < 0) {
      gagal.push({ override: ov, alasan: `id tidak ditemukan: ${id}` });
      continue;
    }

    if (ov.op === 'hapus') {
      arr.splice(idx, 1);
      continue;
    }

    // op ubah: tembus field bersarang.
    const field = bagian.slice(2);
    if (field.length === 0) {
      gagal.push({ override: ov, alasan: 'op ubah: path butuh nama field' });
      continue;
    }
    tulisField(arr[idx] as Record<string, unknown>, field, ov.nilai, ov, gagal);
  }

  if (spec.cermin && tpl.variasi.cerminHorizontal) cerminkanUnit(unit);
  risiko.push(...deteksiRisikoOverride(tpl, unit));

  return { unit, gagal, risiko };
}

/** Lebar bounding box denah, dipakai untuk cermin horizontal. */
function rentangX(unit: UnitRumah): [min: number, max: number] {
  let min = Infinity;
  let max = -Infinity;
  for (const r of unit.ruangan) {
    for (const p of r.polygon) {
      if (p[0] < min) min = p[0];
      if (p[0] > max) max = p[0];
    }
  }
  return [min, max];
}

/**
 * F002 aturan 3: rumah hadap kiri vs kanan tanpa template baru.
 * Cermin terhadap sumbu tengah bounding box, lalu urutan polygon dibalik
 * supaya arah putaran (winding) tetap benar.
 */
export function cerminkanUnit(unit: UnitRumah): void {
  const [min, max] = rentangX(unit);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return;
  const sumbu = min + max;
  const fx = (x: number) => sumbu - x;
  const f2 = (p: Titik2D): Titik2D => [fx(p[0]), p[1]];
  const f3 = (p: Titik3D): Titik3D => [fx(p[0]), p[1], p[2]];

  const m = unit as unknown as {
    ruangan: Array<{ polygon: Titik2D[] }>;
    bukaan: Array<{ posisi: Titik2D }>;
    panel: { posisi: Titik3D } | null;
    sirkuitListrik: Array<{ segmen: Array<{ dari: Titik3D; ke: Titik3D }>; titikBeban: Array<{ posisi: Titik3D }> }>;
    jalurPipa: Array<{ segmen: Array<{ dari: Titik3D; ke: Titik3D }>; keluaran: Array<{ posisi: Titik3D }> }>;
    slotPerangkat: Array<{ posisi: Titik3D }>;
    kamera: Array<{ posisi: Titik3D; arahDerajat: number }>;
    septicTank: { posisi: Titik3D | null } | null;
    sumberAir: { posisi: Titik3D | null } | null;
    tandonAir?: { posisi: Titik3D | null } | null;
  };

  for (const r of m.ruangan) r.polygon = r.polygon.map(f2).reverse();
  for (const b of m.bukaan) b.posisi = f2(b.posisi);
  if (m.panel) m.panel.posisi = f3(m.panel.posisi);
  for (const c of m.sirkuitListrik) {
    for (const s of c.segmen) { s.dari = f3(s.dari); s.ke = f3(s.ke); }
    for (const tb of c.titikBeban) tb.posisi = f3(tb.posisi);
  }
  for (const p of m.jalurPipa) {
    for (const s of p.segmen) { s.dari = f3(s.dari); s.ke = f3(s.ke); }
    for (const o of p.keluaran) o.posisi = f3(o.posisi);
  }
  for (const s of m.slotPerangkat) s.posisi = f3(s.posisi);
  // Cermin membalik arah hadap horizontal: vektor (cos,sin) -> (-cos,sin).
  for (const k of m.kamera) {
    k.posisi = f3(k.posisi);
    k.arahDerajat = ((180 - k.arahDerajat) % 360 + 360) % 360;
  }
  if (m.septicTank?.posisi) m.septicTank.posisi = f3(m.septicTank.posisi);
  if (m.sumberAir?.posisi) m.sumberAir.posisi = f3(m.sumberAir.posisi);
  if (m.tandonAir?.posisi) m.tandonAir.posisi = f3(m.tandonAir.posisi);
}

/**
 * F003 aturan 3, 4: override yang menaikkan risiko ditandai otomatis.
 * Inilah yang membuat pertanyaan portofolio bisa dijawab:
 * "berapa unit yang MCB-nya dinaikkan penghuni tanpa ganti kabel?"
 */
export function deteksiRisikoOverride(tpl: TemplateRumah, unit: UnitRumah): Array<{ kode: string; pesan: string }> {
  const out: Array<{ kode: string; pesan: string }> = [];

  // R-MCB: MCB naik tapi luas kabel tidak berubah.
  const sirkuitTpl = new Map(tpl.sirkuitBaku.map((c) => [c.id, c]));
  for (const c of unit.sirkuitListrik) {
    const asal = sirkuitTpl.get(c.id);
    if (!asal) continue;
    if (c.mcbAmpere > asal.mcbAmpere && c.kabel.luasMm2 <= asal.kabel.luasMm2) {
      out.push({
        kode: 'R-MCB',
        pesan:
          `${c.nama}: MCB dinaikkan ${asal.mcbAmpere}A -> ${c.mcbAmpere}A ` +
          `tanpa mengganti kabel (${c.kabel.luasMm2} mm2).`,
      });
    }
  }

  // R-VENT: bukaan ventilasi dihapus -> risiko termal, gas, dan jamur sekaligus.
  const bukaanUnit = new Set(unit.bukaan.map((b) => b.id));
  for (const b of tpl.bukaan) {
    if (b.tipe === 'ventilasi' && !bukaanUnit.has(b.id)) {
      out.push({
        kode: 'R-VENT',
        pesan: `Ventilasi ${b.id} di ${b.dariRuangan} dihapus. Menaikkan risiko termal (F051), gas (F031), dan jamur (F053).`,
      });
    }
  }

  // R-RUANG: ruangan ditambah tanpa sirkuit baru -> kandidat kelebihan beban.
  const ruanganTpl = new Set(tpl.ruangan.map((r) => r.id));
  const ruanganBaru = unit.ruangan.filter((r) => !ruanganTpl.has(r.id));
  if (ruanganBaru.length > 0 && unit.sirkuitListrik.length <= tpl.sirkuitBaku.length) {
    out.push({
      kode: 'R-RUANG',
      pesan:
        `${ruanganBaru.length} ruangan ditambah (${ruanganBaru.map((r) => r.nama).join(', ')}) ` +
        `tanpa sirkuit listrik baru. Kandidat kelebihan beban (F025).`,
    });
  }

  return out;
}
