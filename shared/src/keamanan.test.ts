import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DAFTAR_MODE_RUMAH,
  INFO_MODE_RUMAH,
  evaluasiIntrusi,
  isKontakTerbuka,
  isAdaGerak,
  type ModeRumah,
  type SampelSensorKeamanan,
} from './keamanan.ts';

test('F044: 5 mode rumah terdefinisi dan memiliki metadata lengkap', () => {
  assert.equal(DAFTAR_MODE_RUMAH.length, 5);
  for (const m of DAFTAR_MODE_RUMAH) {
    const info = INFO_MODE_RUMAH[m];
    assert.ok(info.label.length > 0);
    assert.ok(info.keterangan.length > 10);
    assert.ok(info.ikon.length > 0);
  }
});

test('F041 aturan 1: gerak saat mode di_rumah tidak memicu alarm intrusi', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    { ts: sekarang - 2000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
  ];
  const hasil = evaluasiIntrusi('di_rumah', sampel, sekarang);
  assert.equal(hasil.terdeteksi, false);
  assert.equal(hasil.tingkat, 'aman');
  assert.equal(hasil.keyakinan, null);
});

test('F044 kriteria 2: mode renovasi menekan alarm gerak tukang', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    { ts: sekarang - 2000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
    { ts: sekarang - 1000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
  ];
  const hasil = evaluasiIntrusi('renovasi', sampel, sekarang);
  assert.equal(hasil.terdeteksi, false);
  assert.equal(hasil.tingkat, 'aman');
  assert.ok(hasil.alasan.includes('renovasi'));
});

test('F041 aturan 2: urutan kontak pintu lalu gerak menghasilkan alarm keyakinan TINGGI', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    // Pintu terbuka pada detik 95 (kontak = 0)
    { ts: sekarang - 5000, slotId: 's-garasi', ruangan: 'luar', metrik: 'kontak', nilai: 0 },
    // Sensor gerak mendeteksi pada detik 98 (gerak = 1)
    { ts: sekarang - 2000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
  ];

  const hasil = evaluasiIntrusi('pergi', sampel, sekarang);
  assert.equal(hasil.terdeteksi, true);
  assert.equal(hasil.tingkat, 'alarm');
  assert.equal(hasil.keyakinan, 'tinggi');
  assert.equal(hasil.urutanSensor.length, 2);
  assert.ok(hasil.urutanSensor[0]!.startsWith('kontak:'));
  assert.ok(hasil.urutanSensor[1]!.startsWith('gerak:'));
});

test('F041 aturan 4: PIR sendiri sesaat tanpa kontak awal hanya status waspada keyakinan RENDAH', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    { ts: sekarang - 2000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
  ];

  const hasil = evaluasiIntrusi('pergi', sampel, sekarang);
  assert.equal(hasil.terdeteksi, true);
  assert.equal(hasil.tingkat, 'waspada');
  assert.equal(hasil.keyakinan, 'rendah');
  assert.ok(hasil.ringkasan.includes('alarm palsu'));
});

test('F041: PIR berulang tanpa kontak terbuka menaikkan keyakinan ke SEDANG', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    { ts: sekarang - 6000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
    { ts: sekarang - 2000, slotId: 's-tamu', ruangan: 'r-ruang-tamu', metrik: 'gerak', nilai: 1 },
  ];

  const hasil = evaluasiIntrusi('pergi', sampel, sekarang);
  assert.equal(hasil.terdeteksi, true);
  assert.equal(hasil.tingkat, 'alarm');
  assert.equal(hasil.keyakinan, 'sedang');
});

test('F041: sensor di luar batas jendela korelasi 60 detik diabaikan', () => {
  const sekarang = 100_000;
  const sampel: SampelSensorKeamanan[] = [
    // 70 detik lalu (lewat batas jendela 60 detik)
    { ts: sekarang - 70_000, slotId: 's-garasi', ruangan: 'luar', metrik: 'kontak', nilai: 0 },
  ];

  const hasil = evaluasiIntrusi('pergi', sampel, sekarang);
  assert.equal(hasil.terdeteksi, false);
  assert.equal(hasil.tingkat, 'aman');
});

test('F041: pembantu helper isKontakTerbuka dan isAdaGerak konsisten', () => {
  assert.equal(isKontakTerbuka(0), true);
  assert.equal(isKontakTerbuka(1), false);
  assert.equal(isAdaGerak(1), true);
  assert.equal(isAdaGerak(0), false);
});
