import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungRuteEvakuasi } from './evakuasi.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit } from './instantiate.ts';

const { unit } = instansiasiUnit(TIPE36_V1, {
  unitId: 'BTN-TEST-EVAK',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
});

test('F035 aturan 2: rute evakuasi menghindari ruangan berstatus bahaya atau kritis', () => {
  // Skenario: Penghuni di kamar 1, dapur kritis gas
  const statusBahaya = {
    'r-kamar-1': 'normal' as const,
    'r-ruang-tamu': 'normal' as const,
    'r-dapur': 'kritis' as const,
  };

  const hasil = hitungRuteEvakuasi(unit, 'r-kamar-1', statusBahaya, 'gas');
  assert.equal(hasil.bisaKeluar, true);
  // Jalur harus kamar 1 -> ruang tamu -> luar (TIDAK boleh lewat dapur)
  assert.equal(hasil.jalurRuangan.includes('r-dapur'), false, 'Rute tidak boleh melewati dapur yang kritis');
  assert.equal(hasil.jalurRuangan.includes('r-ruang-tamu'), true);
  assert.equal(hasil.jalurRuangan[hasil.jalurRuangan.length - 1], 'luar');
});

test('F035 aturan 4: instruksi gas berbeda dari instruksi kebakaran (larangan menyalakan sakelar)', () => {
  const statusBahayaGas = { 'r-dapur': 'kritis' as const };
  const hasilGas = hitungRuteEvakuasi(unit, 'r-ruang-tamu', statusBahayaGas, 'gas');
  assert.match(hasilGas.instruksiRingkas, /JANGAN NYALAKAN SAKELAR/i);

  const statusBahayaApi = { 'r-dapur': 'kritis' as const };
  const hasilKebakaran = hitungRuteEvakuasi(unit, 'r-ruang-tamu', statusBahayaApi, 'kebakaran');
  assert.match(hasilKebakaran.instruksiRingkas, /KEBAKARAN/i);
  assert.doesNotMatch(hasilKebakaran.instruksiRingkas, /JANGAN NYALAKAN SAKELAR/i);
});

test('F035 aturan 3: instruksi ringkas maksimal 12 kata agar cepat dicerna', () => {
  const hasil = hitungRuteEvakuasi(unit, 'r-kamar-2', { 'r-dapur': 'kritis' as const }, 'gas');
  const kata = hasil.instruksiRingkas.trim().split(/\s+/);
  assert.ok(kata.length <= 12, `Instruksi harus <= 12 kata, didapat ${kata.length}: "${hasil.instruksiRingkas}"`);
});

test('F035 aturan 5: menghasilkan waypoints 3D lantai untuk render panah di Twin', () => {
  const hasil = hitungRuteEvakuasi(unit, 'r-kamar-1', {}, 'umum');
  assert.ok(hasil.waypoint3D.length >= 3, 'Waypoint harus memuat titik asal, pintu, dan tujuan luar');
  for (const wp of hasil.waypoint3D) {
    assert.equal(wp.length, 3);
    assert.equal(typeof wp[0], 'number');
    assert.equal(typeof wp[1], 'number');
    assert.equal(wp[2] > 0 && wp[2] <= 0.5, true, 'Ketinggian waypoint harus di dekat lantai (0.15m)');
  }
});
