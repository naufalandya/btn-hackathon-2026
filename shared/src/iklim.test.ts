import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungPosisiMatahari, hitungPaparanMatahari } from './iklim.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit } from './instantiate.ts';

const { unit } = instansiasiUnit(TIPE36_V1, {
  unitId: 'BTN-TEST-IKLIM',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
});

test('F016 aturan 1: posisi matahari dihitung dinamis untuk pagi, siang, dan sore', () => {
  // Pagi pukul 07:00
  const pagi = hitungPosisiMatahari(-6.24, 106.99, 80, 7.0);
  assert.equal(pagi.matahariTerbit, true);
  assert.ok(pagi.elevasiDerajat > 10 && pagi.elevasiDerajat < 30);
  assert.ok(pagi.azimuthDerajat > 60 && pagi.azimuthDerajat < 120, 'Pagi matahari berada di timur');

  // Siang pukul 12:00
  const siang = hitungPosisiMatahari(-6.24, 106.99, 80, 12.0);
  assert.equal(siang.matahariTerbit, true);
  assert.ok(siang.elevasiDerajat > 70, 'Siang tropis matahari berada tinggi di atas kepala');

  // Malam pukul 22:00
  const malam = hitungPosisiMatahari(-6.24, 106.99, 80, 22.0);
  assert.equal(malam.matahariTerbit, false);
  assert.ok(malam.elevasiDerajat < 0);
});

test('F016 aturan 2: atap adalah penerima panas dominan di rumah tipe 36', () => {
  const paparanSiang = hitungPaparanMatahari(unit, 12.0);
  assert.ok(paparanSiang.paparanAtap.indeksRadiasi > 0.9, 'Radiasi atap mendekati puncak di siang hari');
  assert.ok(
    paparanSiang.paparanAtap.intensitasWattPerM2 > paparanSiang.paparanDindingBarat.intensitasWattPerM2,
  );
  assert.ok(
    paparanSiang.paparanAtap.intensitasWattPerM2 > paparanSiang.paparanDindingTimur.intensitasWattPerM2,
  );
});

test('F016 aturan 3: ruangan prioritas retrofit terdeteksi otomatis pada sisi barat', () => {
  const paparanSore = hitungPaparanMatahari(unit, 14.5);
  assert.ok(paparanSore.ruanganTerpaparMatahariBarat.length > 0);
  assert.ok(paparanSore.prioritasRetrofitF054.length > 0);
  // Di tipe 36 baku, kamar 1 berada di sisi barat
  assert.ok(
    paparanSore.prioritasRetrofitF054.some(
      (r) => r.includes('kamar') || r.includes('living') || r.includes('tamu'),
    ),
  );
});

test('F016 kriteria: perbedaan orientasi menghasilkan vektor datang matahari berbeda', () => {
  const posUtara0 = hitungPosisiMatahari(-6.24, 106.99, 80, 14.0, 0);
  const posUtara90 = hitungPosisiMatahari(-6.24, 106.99, 80, 14.0, 90);

  // Vektor lokal [vx, vy, vz] harus berbeda karena rotasi orientasi lokal
  assert.notEqual(posUtara0.vektorMatahari[0], posUtara90.vektorMatahari[0]);
});
