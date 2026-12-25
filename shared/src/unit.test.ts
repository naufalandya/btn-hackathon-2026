import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { spesifikasiCluster, JUMLAH_UNIT } from '../../fixtures/cluster.ts';
import { instansiasiUnit } from './instantiate.ts';
import type { SpesifikasiUnit } from './instantiate.ts';
import { validasiTemplate } from './template.ts';
import { validasiUnit } from './validate.ts';
import { periksaMcbVsKabel } from './kha.ts';
import type { Titik2D } from './schema.ts';

function luasPolygon(poly: readonly Titik2D[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

const specDasar: SpesifikasiUnit = {
  unitId: 'BTN-TEST-001',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 135,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

test('F002: template tipe36-v1 valid', () => {
  const h = validasiTemplate(TIPE36_V1);
  assert.deepEqual(h.masalah, [], 'template tidak boleh punya masalah');
  assert.ok(h.valid);
});

test('F002: luas denah template mendekati luas nominal 36 m2', () => {
  const total = TIPE36_V1.ruangan.reduce((s, r) => s + luasPolygon(r.polygon), 0);
  assert.ok(Math.abs(total - 36) < 0.5, `luas denah ${total.toFixed(2)} m2, nominal 36`);
});

test('F003: unit tanpa override menghasilkan geometri identik template', () => {
  const { unit, gagal } = instansiasiUnit(TIPE36_V1, specDasar);
  assert.deepEqual(gagal, []);
  assert.deepEqual(unit.ruangan, TIPE36_V1.ruangan);
  assert.deepEqual(unit.bukaan, TIPE36_V1.bukaan);
  assert.deepEqual(unit.sirkuitListrik, TIPE36_V1.sirkuitBaku);
});

test('F002 aturan 1: instansiasi tidak memutasi template', () => {
  const sebelum = JSON.stringify(TIPE36_V1);
  instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    cermin: true,
    override: [
      { op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 16 },
      { op: 'hapus', path: 'bukaan/b-ventilasi-dapur' },
    ],
  });
  assert.equal(JSON.stringify(TIPE36_V1), sebelum, 'template harus immutable');
});

test('F003 aturan 2: override idempoten dan deterministik', () => {
  const spec: SpesifikasiUnit = {
    ...specDasar,
    override: [
      { op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 16 },
      { op: 'hapus', path: 'bukaan/b-ventilasi-dapur' },
    ],
  };
  const a = instansiasiUnit(TIPE36_V1, spec);
  const b = instansiasiUnit(TIPE36_V1, spec);
  assert.equal(JSON.stringify(a.unit), JSON.stringify(b.unit));
});

test('F003 aturan 3: MCB dinaikkan tanpa ganti kabel terdeteksi R-MCB', () => {
  const { risiko } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [{ op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 16 }],
  });
  assert.ok(risiko.some((r) => r.kode === 'R-MCB'), JSON.stringify(risiko));
});

test('F003 aturan 4: ventilasi dihapus terdeteksi R-VENT', () => {
  const { risiko } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [{ op: 'hapus', path: 'bukaan/b-ventilasi-dapur' }],
  });
  const v = risiko.find((r) => r.kode === 'R-VENT');
  assert.ok(v !== undefined, JSON.stringify(risiko));
  assert.match(v!.pesan, /termal/);
  assert.match(v!.pesan, /gas/);
});

test('F003: kamar tambahan tanpa sirkuit baru terdeteksi R-RUANG', () => {
  const { risiko, gagal } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [{ op: 'tambah', path: 'ruangan', nilai: {
      id: 'r-kamar-3', nama: 'Kamar Tambahan', fungsi: 'kamar', tinggiM: 2.6,
      polygon: [[0, 6], [3, 6], [3, 8.4], [0, 8.4]] } }],
  });
  assert.deepEqual(gagal, []);
  assert.ok(risiko.some((r) => r.kode === 'R-RUANG'), JSON.stringify(risiko));
});

test('F003: override yang tidak bisa diterapkan dilaporkan, tidak diabaikan', () => {
  const { gagal } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [
      { op: 'hapus', path: 'bukaan/b-tidak-ada' },
      { op: 'ubah', path: 'sirkuitListrik/c-dapur/fieldNgawur', nilai: 1 },
      { op: 'tambah', path: 'koleksiNgawur', nilai: { id: 'x' } },
    ],
  });
  assert.equal(gagal.length, 3, JSON.stringify(gagal));
});

test('F002 aturan 3: cermin horizontal menjaga luas dan membalik posisi x', () => {
  const asli = instansiasiUnit(TIPE36_V1, specDasar).unit;
  const cermin = instansiasiUnit(TIPE36_V1, { ...specDasar, cermin: true }).unit;

  const luasAsli = asli.ruangan.reduce((s, r) => s + luasPolygon(r.polygon), 0);
  const luasCermin = cermin.ruangan.reduce((s, r) => s + luasPolygon(r.polygon), 0);
  assert.ok(Math.abs(luasAsli - luasCermin) < 1e-9, 'luas harus sama setelah dicermin');

  // Pintu depan ada di x=0 pada denah asli, harus jadi x=6 setelah dicermin.
  const pintuAsli = asli.bukaan.find((b) => b.id === 'b-pintu-depan')!;
  const pintuCermin = cermin.bukaan.find((b) => b.id === 'b-pintu-depan')!;
  assert.equal(pintuAsli.posisi[0], 1.0);
  assert.equal(pintuCermin.posisi[0], 5.0);
  assert.equal(pintuAsli.posisi[1], pintuCermin.posisi[1], 'koordinat y tidak boleh berubah');
});

test('KHA: MCB 16A pada kabel 2,5 mm2 adalah konfigurasi SESUAI, bukan pelanggaran', () => {
  assert.equal(periksaMcbVsKabel(16, 2.5).tingkat, 'sesuai');
});

test('KHA: MCB 16A pada kabel 1,5 mm2 adalah marginal, 25A adalah pelanggaran', () => {
  assert.equal(periksaMcbVsKabel(10, 1.5).tingkat, 'sesuai');
  assert.equal(periksaMcbVsKabel(16, 1.5).tingkat, 'marginal');
  assert.equal(periksaMcbVsKabel(25, 1.5).tingkat, 'pelanggaran');
  assert.equal(periksaMcbVsKabel(32, 2.5).tingkat, 'pelanggaran');
});

test('F001: validator menolak unit tanpa ruangan', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specDasar);
  const rusak = { ...unit, ruangan: [] };
  const h = validasiUnit(rusak);
  assert.equal(h.valid, false);
  assert.ok(h.temuan.some((t) => t.kode === 'V03'));
});

test('F001: validator menolak unit tanpa templateId', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specDasar);
  const h = validasiUnit({ ...unit, templateId: '' });
  assert.equal(h.valid, false);
  assert.ok(h.temuan.some((t) => t.kode === 'V01'));
});

test('F001: unit baku lolos validasi tanpa temuan kritis', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specDasar);
  const h = validasiUnit(unit);
  const kritis = h.temuan.filter((t) => t.tingkat === 'kritis');
  assert.deepEqual(kritis, [], JSON.stringify(kritis, null, 2));
  assert.ok(h.valid);
});

test('F052: kelengkapan data dilaporkan, data kurang tidak dianggap baik', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specDasar);
  const penuh = validasiUnit(unit);
  assert.equal(penuh.kelengkapanPersen, 100, JSON.stringify(penuh.temuan.filter((t) => t.kode === 'D01')));

  const tanpaSeptic = validasiUnit({ ...unit, septicTank: null, sumberAir: null });
  assert.ok(tanpaSeptic.kelengkapanPersen < 100);
  assert.ok(tanpaSeptic.temuan.some((t) => t.kode === 'D01' && t.path === 'septicPosisi'));
});

test('E01: unit dengan MCB 25A pada kabel 1,5 mm2 gagal validasi kritis', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [{ op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 25 }],
  });
  const h = validasiUnit(unit);
  assert.ok(h.temuan.some((t) => t.kode === 'E01' && t.tingkat === 'kritis'));
  assert.equal(h.valid, false);
});

test('F002: 500 unit dari 1 template dalam di bawah 5 detik', () => {
  const spesifikasi = spesifikasiCluster();
  assert.equal(spesifikasi.length, JUMLAH_UNIT);

  const t0 = performance.now();
  const unit = spesifikasi.map((s) => instansiasiUnit(TIPE36_V1, s));
  const durasiMs = performance.now() - t0;

  assert.equal(unit.length, 500);
  assert.ok(durasiMs < 5000, `butuh ${durasiMs.toFixed(0)} ms, batas 5000 ms`);

  const semuaGagal = unit.flatMap((u) => u.gagal);
  assert.deepEqual(semuaGagal, [], JSON.stringify(semuaGagal.slice(0, 5)));

  const idUnik = new Set(unit.map((u) => u.unit.unitId));
  assert.equal(idUnik.size, 500, 'unitId harus unik');
});

test('F003: cluster punya unit berisiko sesuai rencana, bukan angka acak', () => {
  const hasil = spesifikasiCluster().map((s) => instansiasiUnit(TIPE36_V1, s));
  const kode = (k: string) => hasil.filter((h) => h.risiko.some((r) => r.kode === k)).length;
  assert.equal(kode('R-MCB'), 5, 'harus 5 unit MCB dinaikkan');
  assert.equal(kode('R-VENT'), 4, 'harus 4 unit ventilasi dihapus');
  assert.equal(kode('R-RUANG'), 3, 'harus 3 unit kamar tambahan');

  const dataKurang = hasil.filter((h) => validasiUnit(h.unit).kelengkapanPersen < 100);
  assert.ok(dataKurang.length >= 4, `unit data kurang: ${dataKurang.length}`);
});
