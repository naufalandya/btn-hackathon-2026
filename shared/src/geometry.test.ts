import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { spesifikasiCluster } from '../../fixtures/cluster.ts';
import { instansiasiUnit } from './instantiate.ts';
import type { SpesifikasiUnit } from './instantiate.ts';
import { generateGeometri, pusatRuangan, tepiDenah, proyeksiKeTepi } from './geometry.ts';

const spec: SpesifikasiUnit = {
  unitId: 'BTN-TEST-GEO', templateId: 'tipe36-v1', templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 180, cermin: false, override: [], catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};
const unitBaku = () => instansiasiUnit(TIPE36_V1, spec).unit;

test('F011: dinding bersama antar ruangan tidak diduplikasi', () => {
  const unit = unitBaku();
  const tepi = tepiDenah(unit.ruangan);
  const bersama = tepi.filter((t) => t.ruangan.length === 2);
  assert.ok(bersama.length >= 4, `dinding bersama: ${bersama.length}, harap minimal 4`);
  // Setiap tepi hanya muncul sekali.
  assert.equal(new Set(tepi.map((t) => t.kunci)).size, tepi.length);
});

test('F011: setiap bukaan menghasilkan celah pada dinding', () => {
  const unit = unitBaku();
  const geo = generateGeometri(unit);
  // Tidak boleh ada keping dinding penuh yang menutupi posisi bukaan.
  for (const b of unit.bukaan) {
    const menutupi = geo.dinding.filter((w) => {
      if (w.jenis !== 'dinding') return false;
      const t = proyeksiKeTepi({ kunci: '', dari: w.dari, ke: w.ke, ruangan: w.ruangan, tinggiM: w.zAtas }, b.posisi);
      // Harus benar-benar di tengah keping, bukan menyentuh ujungnya.
      return t !== null && t.t > 0.02 && t.t < 0.98;
    });
    assert.deepEqual(menutupi.map((w) => w.id), [], `bukaan ${b.id} tertutup dinding penuh`);
  }
});

test('F011: jendela punya ambang di bawah dan lintel di atas', () => {
  const geo = generateGeometri(unitBaku());
  const ambang = geo.dinding.filter((w) => w.jenis === 'ambang' && w.bukaanId === 'b-jendela-tamu');
  const lintel = geo.dinding.filter((w) => w.jenis === 'lintel' && w.bukaanId === 'b-jendela-tamu');
  assert.equal(ambang.length, 1);
  assert.equal(lintel.length, 1);
  assert.equal(ambang[0]!.zBawah, 0);
  assert.equal(ambang[0]!.zAtas, 0.9);
  assert.equal(lintel[0]!.zBawah, 2.1);
});

test('F011: pintu tanpa ambang, hanya lintel', () => {
  const geo = generateGeometri(unitBaku());
  const ambang = geo.dinding.filter((w) => w.jenis === 'ambang' && w.bukaanId === 'b-pintu-depan');
  const lintel = geo.dinding.filter((w) => w.jenis === 'lintel' && w.bukaanId === 'b-pintu-depan');
  assert.equal(ambang.length, 0, 'pintu ambangM=0, tidak boleh ada keping ambang');
  assert.equal(lintel.length, 1);
});

test('F011: semua keping punya ketinggian waras dan dalam batas plafon', () => {
  const geo = generateGeometri(unitBaku());
  assert.ok(geo.dinding.length > 0);
  for (const w of geo.dinding) {
    assert.ok(w.zAtas > w.zBawah, `${w.id}: zAtas harus di atas zBawah`);
    assert.ok(w.zAtas <= geo.tinggiMaksM + 1e-9, `${w.id}: melebihi tinggi plafon`);
    assert.ok(Math.hypot(w.ke[0] - w.dari[0], w.ke[1] - w.dari[1]) > 1e-6, `${w.id}: panjang nol`);
  }
});

test('F011: lantai dan plafon per ruangan, id memakai id skema (F014, F015)', () => {
  const unit = unitBaku();
  const geo = generateGeometri(unit);
  assert.equal(geo.lantai.length, unit.ruangan.length);
  assert.equal(geo.plafon.length, unit.ruangan.length);
  for (const r of unit.ruangan) {
    assert.ok(geo.lantai.some((f) => f.ruangan === r.id && f.id === `f-${r.id}`));
    assert.ok(geo.plafon.some((c) => c.ruangan === r.id && c.z === r.tinggiM));
  }
});

test('F011: amplop menutupi seluruh denah', () => {
  const unit = unitBaku();
  const geo = generateGeometri(unit);
  assert.equal(geo.amplop.length, 4);
  const xs = unit.ruangan.flatMap((r) => r.polygon.map((p) => p[0]));
  const ys = unit.ruangan.flatMap((r) => r.polygon.map((p) => p[1]));
  assert.equal(geo.amplop[0]![0], Math.min(...xs));
  assert.equal(geo.amplop[2]![1], Math.max(...ys));
});

test('F011 aturan 3: generate 1 unit di bawah 100 ms', () => {
  const unit = unitBaku();
  generateGeometri(unit); // pemanasan
  const t0 = performance.now();
  generateGeometri(unit);
  const ms = performance.now() - t0;
  assert.ok(ms < 100, `butuh ${ms.toFixed(2)} ms`);
});

test('F011: unit dengan kamar tambahan tergenerate tanpa dinding bolong', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, {
    ...spec,
    override: [{ op: 'tambah', path: 'ruangan', nilai: {
      id: 'r-kamar-3', nama: 'Kamar Tambahan', fungsi: 'kamar', tinggiM: 2.6,
      polygon: [[0, 6], [3, 6], [3, 8.4], [0, 8.4]] } }],
  });
  const geo = generateGeometri(unit);
  assert.equal(geo.lantai.length, 6);
  assert.ok(geo.dinding.some((w) => w.ruangan.includes('r-kamar-3')));
  // Dinding bersama antara dapur dan kamar tambahan harus terdeteksi satu kali.
  const bersama = tepiDenah(unit.ruangan).filter((t) =>
    t.ruangan.includes('r-kamar-3') && t.ruangan.includes('r-dapur'));
  assert.equal(bersama.length, 1);
});

test('F011: unit dicermin tetap menghasilkan geometri utuh', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, { ...spec, cermin: true });
  const geo = generateGeometri(unit);
  assert.ok(geo.dinding.length > 0);
  for (const w of geo.dinding) assert.ok(w.zAtas > w.zBawah);
  assert.equal(geo.lantai.length, 5);
});

test('F012: pusat ruangan berada di dalam polygon ruangan', () => {
  const unit = unitBaku();
  for (const r of unit.ruangan) {
    const [cx, cy] = pusatRuangan(r);
    const xs = r.polygon.map((p) => p[0]);
    const ys = r.polygon.map((p) => p[1]);
    assert.ok(cx > Math.min(...xs) && cx < Math.max(...xs), `${r.id} pusat x di luar`);
    assert.ok(cy > Math.min(...ys) && cy < Math.max(...ys), `${r.id} pusat y di luar`);
  }
});

test('F011: 500 unit tergenerate tanpa error, rata-rata di bawah 20 ms', () => {
  const unit = spesifikasiCluster().map((s) => instansiasiUnit(TIPE36_V1, s).unit);
  const t0 = performance.now();
  const geo = unit.map(generateGeometri);
  const rata = (performance.now() - t0) / geo.length;
  assert.equal(geo.length, 500);
  assert.ok(geo.every((g) => g.dinding.length > 0 && g.lantai.length >= 5));
  assert.ok(rata < 20, `rata-rata ${rata.toFixed(2)} ms per unit`);
});
