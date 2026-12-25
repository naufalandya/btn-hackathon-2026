import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { spesifikasiCluster } from '../../fixtures/cluster.ts';
import { instansiasiUnit } from './instantiate.ts';
import type { SpesifikasiUnit } from './instantiate.ts';
import { batasGeometrisKavling, periksaJarakSni, SNI_JARAK_MIN_M } from './sni.ts';

const spec: SpesifikasiUnit = {
  unitId: 'BTN-TEST-SNI',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 180,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

test('F065: template baku tidak patuh SNI, dan itu memang kenyataannya', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, spec);
  const h = periksaJarakSni(unit);
  assert.equal(h.status, 'tidak_patuh');
  assert.ok(h.jarakHorizontalM! < SNI_JARAK_MIN_M);
  assert.match(h.pesan, /SNI 2398:2017/);
});

test('F065 aturan 1: septic lebih tinggi dari sumur ditandai lebih berbahaya', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, spec);
  // Template: septic z=-1.2, sumur z=-0.5 -> septic LEBIH RENDAH.
  assert.equal(periksaJarakSni(unit).septicDiAtasSumur, false);

  const naik = instansiasiUnit(TIPE36_V1, {
    ...spec,
    override: [{ op: 'ubah', path: 'septicTank/posisi', nilai: [4.5, 8.2, -0.2] }],
  }).unit;
  const h = periksaJarakSni(naik);
  assert.equal(h.septicDiAtasSumur, true);
  assert.match(h.pesan, /lebih tinggi/);
});

test('F065 aturan 4: data kurang TIDAK PERNAH jadi patuh', () => {
  const tanpaSeptic = instansiasiUnit(TIPE36_V1, {
    ...spec, override: [{ op: 'ubah', path: 'septicTank/posisi', nilai: null }],
  }).unit;
  assert.equal(periksaJarakSni(tanpaSeptic).status, 'data_kurang');

  const tanpaSumur = instansiasiUnit(TIPE36_V1, {
    ...spec, override: [{ op: 'ubah', path: 'sumberAir/posisi', nilai: null }],
  }).unit;
  assert.equal(periksaJarakSni(tanpaSumur).status, 'data_kurang');

  const tanpaKeduanya = instansiasiUnit(TIPE36_V1, {
    ...spec, override: [{ op: 'hapus', path: 'septicTank' }, { op: 'hapus', path: 'sumberAir' }],
  }).unit;
  assert.equal(periksaJarakSni(tanpaKeduanya).status, 'data_kurang');
});

test('F065 aturan 5: unit PDAM tanpa sumur sendiri berstatus data_kurang, bukan patuh', () => {
  const pdam = instansiasiUnit(TIPE36_V1, {
    ...spec,
    override: [
      { op: 'ubah', path: 'sumberAir/jenis', nilai: 'pdam' },
      { op: 'ubah', path: 'sumberAir/posisi', nilai: null },
    ],
  }).unit;
  const h = periksaJarakSni(pdam);
  assert.equal(h.status, 'data_kurang');
  assert.match(h.pesan, /sumur tetangga/);
});

test('F065: jarak di atas 10 m dinyatakan patuh', () => {
  const jauh = instansiasiUnit(TIPE36_V1, {
    ...spec, override: [{ op: 'ubah', path: 'septicTank/posisi', nilai: [4.5, 20.0, -1.2] }],
  }).unit;
  const h = periksaJarakSni(jauh);
  assert.equal(h.status, 'patuh');
  assert.ok(h.jarakHorizontalM! >= SNI_JARAK_MIN_M);
});

test('TEMUAN: pada kavling 72 m2, kepatuhan SNI 10 m geometris tidak mungkin', () => {
  const b = batasGeometrisKavling(72, 36, 6);
  assert.equal(b.halamanTersisaM2, 36);
  assert.equal(b.jarakMaksimumMungkinM, 8.49);
  assert.equal(b.kepatuhanMungkin, false);
  assert.match(b.pesan, /tidak mungkin dicapai/);
});

test('TEMUAN: kavling 120 m2 baru memungkinkan kepatuhan SNI', () => {
  const b = batasGeometrisKavling(120, 36, 6);
  assert.equal(b.kepatuhanMungkin, true);
  assert.ok(b.jarakMaksimumMungkinM >= 10, `jarak maksimum ${b.jarakMaksimumMungkinM} m`);
});

test('F065: cluster 500 unit terdistribusi sesuai rencana', () => {
  const hasil = spesifikasiCluster().map((s) => periksaJarakSni(instansiasiUnit(TIPE36_V1, s).unit));
  const hitung = (st: string) => hasil.filter((h) => h.status === st).length;

  assert.equal(hitung('data_kurang'), 4, '4 unit tanpa dokumentasi septic');
  assert.equal(hitung('patuh'), 0, 'tidak ada unit yang patuh pada kavling 72 m2');
  assert.equal(hitung('tidak_patuh'), 496);

  // 4 unit yang sumurnya digeser harus jauh lebih dekat dari baseline 3,40 m.
  const terdekat = hasil
    .filter((h) => h.jarakHorizontalM !== null)
    .map((h) => h.jarakHorizontalM!)
    .sort((a, b) => a - b);
  assert.ok(terdekat[0]! < 2, `jarak terdekat ${terdekat[0]} m harus di bawah 2 m`);
});
