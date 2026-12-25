import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditKapasitasSeptic,
  hitungStandarKapasitasSeptic,
  auditSepticDariUnit,
} from './septic.ts';
import { instansiasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';

const specBaku = {
  unitId: 'unit-septic-01',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP' as const, tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

test('F064 aturan 1: kapasitas minimum septic tank dihitung terhadap jumlah penghuni', () => {
  assert.equal(hitungStandarKapasitasSeptic(2), 1.5, '1-4 penghuni butuh min 1.5 m3');
  assert.equal(hitungStandarKapasitasSeptic(4), 1.5, '4 penghuni butuh min 1.5 m3');
  assert.equal(hitungStandarKapasitasSeptic(5), 2.0, '5 penghuni butuh min 2.0 m3');
  assert.equal(hitungStandarKapasitasSeptic(6), 2.0, '6 penghuni butuh min 2.0 m3');
  assert.equal(hitungStandarKapasitasSeptic(8), 2.6, '8 penghuni butuh 2.0 + 2*0.3 = 2.6 m3');
});

test('F064 aturan 2: septic tank undersized menghasilkan temuan konstruksi untuk developer', () => {
  // Rumah tipe 36 dihuni 5 orang, tapi septic tank hanya 1.2 m3 bawaan pengembang
  const hasil = auditKapasitasSeptic({
    unitId: 'unit-undersized',
    volumeSepticM3: 1.2,
    jumlahPenghuni: 5,
    posisiSeptic: [4.5, 8.2, -1.2],
    posisiSumberAir: [1.0, 1.0, -0.5],
  });

  assert.equal(hasil.statusKapasitas, 'undersized');
  assert.ok(hasil.temuanKonstruksi !== null);
  assert.match(hasil.temuanKonstruksi!, /undersized/i);
  assert.match(hasil.temuanKonstruksi!, /developer/i);
  assert.equal(hasil.jadwalSedotPreventifBulan, 18, 'Septic undersized wajib disedot lebih sering');
});

test('F064 aturan 3: estimasi penuh ditandai sebagai estimasi dan menghitung akumulasi lumpur', () => {
  // Terpasang 2 tahun lalu (2024-01-01) dengan 4 penghuni (laju: 4 * 0.035 = 0.14 m3/thn)
  // Total 2 tahun lumpur: ~0.28 m3.
  // Kapasitas efektif lumpur tangki 1.5 m3 = 1.5 * 0.45 = 0.675 m3.
  const hasil = auditKapasitasSeptic({
    unitId: 'unit-akumulasi',
    volumeSepticM3: 1.5,
    jumlahPenghuni: 4,
    posisiSeptic: [4.5, 8.2, -1.2],
    posisiSumberAir: [4.5, 20.0, -0.5], // Jarak aman > 10 m
    tahunTerpasang: 2024,
    tanggalSekarang: '2026-01-01',
  });

  assert.ok(hasil.catatanEstimasi.toLowerCase().includes('estimasi'));
  assert.ok(hasil.persentaseKapasitasLumpur! > 30 && hasil.persentaseKapasitasLumpur! < 50);
  assert.ok(hasil.estimasiBulanPenuh !== null && hasil.estimasiBulanPenuh > 12);
  assert.ok(hasil.estimasiTanggalSedot !== null);
  assert.equal(hasil.isPerluSedotSegera, false);
});

test('F064 aturan 5: kombinasi septic hampir penuh dan jarak sumur < 10 m menjadi kritis_kontaminasi_air', () => {
  // Tangki septic 1.2 m3, sumur berjarak 3.4 m (< 10 m), sudah berjalan 3.5 tahun tanpa sedot
  const hasil = auditKapasitasSeptic({
    unitId: 'unit-kritis-cemar',
    volumeSepticM3: 1.2,
    jumlahPenghuni: 4,
    posisiSeptic: [4.5, 8.2, -1.2],
    posisiSumberAir: [4.5, 4.8, -0.5], // Jarak 3.4 m
    tahunTerpasang: 2022,
    tanggalSekarang: '2026-01-01',
  });

  assert.equal(hasil.pelanggaranJarakSni, true);
  assert.ok(hasil.persentaseKapasitasLumpur! >= 70);
  assert.equal(hasil.tingkatRisikoGabungan, 'kritis_kontaminasi_air');
  assert.ok(hasil.rekomendasiTindakan.some((r) => r.includes('DARURAT SANITASI')));
});

test('F064 audit unit tanpa data septic menghasilkan status data_kurang', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specBaku);
  unit.septicTank = null; // Data hilang

  const hasil = auditSepticDariUnit(unit);
  assert.equal(hasil.statusKapasitas, 'data_kurang');
  assert.equal(hasil.volumeSepticM3, null);
  assert.equal(hasil.persentaseKapasitasLumpur, null);
});
