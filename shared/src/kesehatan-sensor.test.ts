import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiKesehatanSensor,
  evaluasiKonflikSensor,
  ringkasanKesehatanKlaster,
  type ProfilSensor,
  type SampelUji,
} from './kesehatan-sensor.ts';

const TS_ACUAN = 1700000000000; // ms

test('F037 S02: nilai di luar rentang fisik terdeteksi rusak dan mutu curiga', () => {
  const profil: ProfilSensor = {
    deviceId: 'dev-mq6-1',
    slotId: 's-gas',
    metrik: 'gas_lpg_ppm',
    tsPertamaKaliAktif: TS_ACUAN - 48 * 3600 * 1000,
  };

  // Nilai negatif tidak fisik
  const hasil1 = evaluasiKesehatanSensor(profil, -15, [], TS_ACUAN);
  assert.equal(hasil1.status, 'rusak');
  assert.equal(hasil1.mutu, 'curiga');
  assert.ok(hasil1.kode.includes('S02'));
  assert.equal(hasil1.alarmTetapAktif, true); // F037 aturan 2: alarm tetap aktif!

  // Nilai melampaui batas sensor MQ-6 (15000 ppm)
  const hasil2 = evaluasiKesehatanSensor(profil, 25000, [], TS_ACUAN);
  assert.equal(hasil2.status, 'rusak');
  assert.ok(hasil2.kode.includes('S02'));
});

test('F037 S01: nilai beku/macet selama > 1 jam terdeteksi macet dan mutu curiga', () => {
  const profil: ProfilSensor = {
    deviceId: 'dev-dht-1',
    slotId: 's-suhu',
    metrik: 'suhu_c',
    tsPertamaKaliAktif: TS_ACUAN - 48 * 3600 * 1000,
  };

  // Bangun riwayat 1 jam dengan nilai persis sama (31.25)
  const riwayat: SampelUji[] = [];
  for (let m = 0; m <= 60; m += 5) {
    riwayat.push({ ts: TS_ACUAN - (60 - m) * 60 * 1000, nilai: 31.25 });
  }

  const hasil = evaluasiKesehatanSensor(profil, 31.25, riwayat, TS_ACUAN);
  assert.equal(hasil.status, 'macet');
  assert.equal(hasil.mutu, 'curiga');
  assert.ok(hasil.kode.includes('S01'));
  assert.equal(hasil.alarmTetapAktif, true);
});

test('F037 S03: pergeseran baseline > 20% menandai drift kalibrasi', () => {
  const profil: ProfilSensor = {
    deviceId: 'dev-pzem-1',
    slotId: 's-panel',
    metrik: 'tegangan_v',
    tsPertamaKaliAktif: TS_ACUAN - 60 * 86400 * 1000,
    baselineAwal: 220,
  };

  // Baseline sekarang 170 V (> 20% pergeseran drift)
  const hasil = evaluasiKesehatanSensor(profil, 220, [], TS_ACUAN, 170);
  assert.equal(hasil.status, 'drift');
  assert.equal(hasil.mutu, 'curiga');
  assert.ok(hasil.kode.includes('S03'));
});

test('F037 S04: sensor dalam fase burn-in (< 24 jam) ditandai kalibrasi tanpa mematikan alarm', () => {
  const profil: ProfilSensor = {
    deviceId: 'dev-mq2-new',
    slotId: 's-gas',
    metrik: 'gas_lpg_ppm',
    tsPertamaKaliAktif: TS_ACUAN - 6 * 3600 * 1000, // Baru aktif 6 jam
  };

  const hasil = evaluasiKesehatanSensor(profil, 120, [], TS_ACUAN);
  assert.equal(hasil.status, 'kalibrasi');
  assert.equal(hasil.mutu, 'kalibrasi');
  assert.ok(hasil.kode.includes('S04'));
  assert.equal(hasil.alarmTetapAktif, true); // F037 aturan 4: burn-in tidak menunda proteksi
});

test('F037 S05: sensor berusia > 24 bulan memicu rekomendasi penggantian', () => {
  const profil: ProfilSensor = {
    deviceId: 'dev-mq6-old',
    slotId: 's-gas',
    metrik: 'gas_lpg_ppm',
    tsPertamaKaliAktif: TS_ACUAN - 750 * 86400 * 1000, // 750 hari (> 730 hari)
  };

  const hasil = evaluasiKesehatanSensor(profil, 150, [], TS_ACUAN);
  assert.equal(hasil.status, 'perlu_ganti');
  assert.ok(hasil.kode.includes('S05'));
  assert.ok(hasil.saranPerawatan?.includes('penggantian'));
});

test('F037 S06: pembacaan bertentangan antar sensor sejenis di ruangan sama terdeteksi', () => {
  // Selisih kecil (< 40%) -> tidak ada konflik
  const cek1 = evaluasiKonflikSensor(
    { deviceId: 'sensor-suhu-1', nilai: 31.0 },
    { deviceId: 'sensor-suhu-2', nilai: 32.5 },
  );
  assert.equal(cek1.adaKonflik, false);

  // Selisih besar (> 40%: 30 vs 55) -> ada konflik
  const cek2 = evaluasiKonflikSensor(
    { deviceId: 'sensor-gas-a', nilai: 100 },
    { deviceId: 'sensor-gas-b', nilai: 250 },
  );
  assert.equal(cek2.adaKonflik, true);
  assert.ok(cek2.pesan?.includes('S06'));
});

test('F037 aturan 5: ringkasan kesehatan klaster menghitung unit terdampak dengan benar', () => {
  const daftarUji = [
    { deviceId: 'd1', slotId: 's1', metrik: 'gas_lpg_ppm' as const, status: 'sehat' as const, mutu: 'ok' as const, kode: [], pesan: '', alarmTetapAktif: true, unitId: 'unit-001' },
    { deviceId: 'd2', slotId: 's2', metrik: 'suhu_c' as const, status: 'kalibrasi' as const, mutu: 'kalibrasi' as const, kode: ['S04' as const], pesan: '', alarmTetapAktif: true, unitId: 'unit-002' },
    { deviceId: 'd3', slotId: 's3', metrik: 'gas_lpg_ppm' as const, status: 'macet' as const, mutu: 'curiga' as const, kode: ['S01' as const], pesan: '', alarmTetapAktif: true, unitId: 'unit-003' },
    { deviceId: 'd4', slotId: 's4', metrik: 'arus_a' as const, status: 'rusak' as const, mutu: 'curiga' as const, kode: ['S02' as const], pesan: '', alarmTetapAktif: true, unitId: 'unit-003' },
  ];

  const ringkasan = ringkasanKesehatanKlaster(daftarUji);
  assert.equal(ringkasan.totalSensor, 4);
  assert.equal(ringkasan.sensorSehat, 2); // sehat + kalibrasi
  assert.equal(ringkasan.sensorTidakSehat, 2); // macet + rusak
  assert.deepEqual(ringkasan.unitTerdampak, ['unit-003']);
});
