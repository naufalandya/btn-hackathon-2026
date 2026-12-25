import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fiturVarian, idKameraBaru, kameraDefaultTipe36, ruanganBolehKameraDalam,
  terapkanFiturVarian, validasiPenempatanKamera,
} from './kamera.ts';
import type { Ruangan } from './schema.ts';
import { instansiasiUnit } from './instantiate.ts';
import type { SpesifikasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';

const RUANGAN: Pick<Ruangan, 'id' | 'fungsi'>[] = [
  { id: 'r-ruang-tamu', fungsi: 'living' },
  { id: 'r-kamar-1', fungsi: 'kamar' },
  { id: 'r-kamar-mandi', fungsi: 'kamar_mandi' },
];

test('F125 aturan 1: kamera dalam hanya boleh di ruangan berfungsi living', () => {
  assert.equal(ruanganBolehKameraDalam('living'), true);
  assert.equal(ruanganBolehKameraDalam('kamar'), false);
  assert.equal(ruanganBolehKameraDalam('kamar_mandi'), false);
});

test('F125 aturan 1: menolak kamera dalam di kamar walau diminta penghuni sendiri', () => {
  const h = validasiPenempatanKamera(RUANGAN, 'dalam', 'r-kamar-1');
  assert.equal(h.boleh, false);
  assert.match(h.alasan, /area privat/i);
});

test('F125 aturan 1: menolak kamera dalam di kamar mandi', () => {
  assert.equal(validasiPenempatanKamera(RUANGAN, 'dalam', 'r-kamar-mandi').boleh, false);
});

test('F125 aturan 1: kamera dalam di ruang tamu/lobi diterima', () => {
  const h = validasiPenempatanKamera(RUANGAN, 'dalam', 'r-ruang-tamu');
  assert.equal(h.boleh, true);
});

test('F125: kamera luar wajib di ruangan sentinel "luar"', () => {
  assert.equal(validasiPenempatanKamera(RUANGAN, 'luar', 'luar').boleh, true);
  assert.equal(validasiPenempatanKamera(RUANGAN, 'luar', 'r-ruang-tamu').boleh, false);
});

test('F125 aturan 3: FLPP defaultnya tanpa kamera, KPP dan komersial dengan kamera', () => {
  assert.equal(fiturVarian('FLPP').kameraKeamanan, false);
  assert.equal(fiturVarian('KPP').kameraKeamanan, true);
  assert.equal(fiturVarian('komersial').kameraKeamanan, true);
  assert.equal(fiturVarian(null).kameraKeamanan, false, 'null harus senetral FLPP, bukan menyalakan kamera diam-diam');
});

test('F125: dua kamera baku tidak melanggar aturan lokasinya sendiri', () => {
  const kamera = kameraDefaultTipe36();
  assert.equal(kamera.length, 2);
  for (const k of kamera) {
    const h = validasiPenempatanKamera(TIPE36_V1.ruangan, k.jenis, k.ruangan);
    assert.ok(h.boleh, `${k.id}: ${h.alasan}`);
  }
});

const specDasar: SpesifikasiUnit = {
  unitId: 'BTN-TEST-KAM', templateId: 'tipe36-v1', templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 135, cermin: false, override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

test('F125 aturan 3: unit FLPP baku tidak punya kamera sama sekali', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specDasar);
  assert.deepEqual(unit.kamera, []);
  assert.equal(terapkanFiturVarian(unit).kamera.length, 0);
});

test('F125 aturan 3: unit komersial diisi kamera default, FLPP tetap kosong', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    kepemilikan: { ...specDasar.kepemilikan, statusSubsidi: 'komersial' },
  });
  const diterapkan = terapkanFiturVarian(unit);
  assert.equal(diterapkan.kamera.length, 2);
  assert.ok(diterapkan.kamera.some((k) => k.jenis === 'luar'));
  assert.ok(diterapkan.kamera.some((k) => k.jenis === 'dalam'));
});

test('F125: override as-built eksplisit tidak ditimpa provisioning varian', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    kepemilikan: { ...specDasar.kepemilikan, statusSubsidi: 'FLPP' },
    override: [{
      op: 'tambah', path: 'kamera',
      nilai: {
        id: 'cam-pesanan-khusus', jenis: 'luar', ruangan: 'luar',
        posisi: [0, 3.8, 2.4], arahDerajat: 180, fovDerajat: 90, aktif: true,
      },
    }],
  });
  assert.equal(unit.kamera.length, 1);
  // FLPP dengan kamera manual: provisioning varian tidak menambah yang kedua.
  assert.equal(terapkanFiturVarian(unit).kamera.length, 1);
});

test('F125: cermin horizontal membalik arah hadap kamera dengan benar', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    kepemilikan: { ...specDasar.kepemilikan, statusSubsidi: 'komersial' },
    cermin: true,
  });
  const diterapkan = terapkanFiturVarian(unit);
  const luar = diterapkan.kamera.find((k) => k.jenis === 'luar')!;
  // Aslinya 265 (menghadap -y ke halaman depan). Setelah cermin, arahnya ((180 - 265) % 360 + 360) % 360 = 275.
  assert.equal(luar.arahDerajat, 275);
});

test('F125: idKameraBaru tidak pernah bentrok dengan kamera yang sudah ada', () => {
  const ada = [{ id: 'cam-tambahan-1' }, { id: 'cam-tambahan-2' }];
  const id = idKameraBaru(ada);
  assert.ok(!ada.some((k) => k.id === id));
});
