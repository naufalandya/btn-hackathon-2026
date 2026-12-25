import test from 'node:test';
import assert from 'node:assert/strict';
import {
  simulasikanRencanaRenovasi,
  type ItemRencanaRenovasi,
} from './renovasi.ts';

test('F086 aturan 1 & 2: simulasi renovasi menghitung dampak lintas layer listrik, ventilasi, dan sanitasi', () => {
  const item: ItemRencanaRenovasi[] = [
    { id: 'i1', jenis: 'tutup_ventilasi_dapur', deskripsi: 'Tutup ventilasi untuk pasang lemari gantung', estimasiBiayaRp: 1500000 },
    { id: 'i2', jenis: 'tambah_kamar_tidur', deskripsi: 'Kamar anak di belakang', estimasiBiayaRp: 25000000 },
  ];

  const hasil = simulasikanRencanaRenovasi('u-01', 85, item);

  // Penurunan skor terhitung dan eksplisit
  assert.ok(hasil.deltaSkor < 0);
  assert.equal(hasil.penurunanSignifikan, true);
  assert.equal(hasil.skorKelayakhunianPascaRenovasi, 85 + hasil.deltaSkor);

  // Dampak lintas layer
  assert.equal(hasil.dampak.kelistrikan.butuhSirkuitBaru, true);
  assert.equal(hasil.dampak.ventilasiTermal.risikoJamur, true);
  assert.ok(hasil.totalEstimasiRabRp === 26500000);
  assert.ok(hasil.rekomendasiPenyesuaian.length >= 2);
});
