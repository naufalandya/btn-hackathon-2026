import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungTingkatDegradasi,
  evaluasiLokalPerangkat,
  BufferTelemetriLokal,
  deteksiCelahData,
  type KondisiDayaDanJaringan,
} from './degradasi.ts';

test('F010: hitungTingkatDegradasi memetakan kondisi PLN, WiFi, dan baterai ke L0-L3', () => {
  // 1. Normal: Internet + PLN
  assert.equal(
    hitungTingkatDegradasi({ adaInternet: true, adaPln: true, persenBaterai: 100 }),
    'L0',
  );

  // 2. L1: Tanpa internet, PLN ada
  assert.equal(
    hitungTingkatDegradasi({ adaInternet: false, adaPln: true, persenBaterai: 100 }),
    'L1',
  );

  // 3. L2: Tanpa PLN, baterai cukup (50%)
  assert.equal(
    hitungTingkatDegradasi({ adaInternet: false, adaPln: false, persenBaterai: 50 }),
    'L2',
  );

  // 4. L3: Tanpa PLN, baterai kritis (8%)
  assert.equal(
    hitungTingkatDegradasi({ adaInternet: false, adaPln: false, persenBaterai: 8 }),
    'L3',
  );
});

test('F010 aturan 1 & 2: buzzer berbunyi mandiri di edge tanpa konfirmasi server saat offline', () => {
  // Skenario demo: WiFi dicabut (L1), gas bocor 480 ppm
  const kondisiL1: KondisiDayaDanJaringan = {
    adaInternet: false,
    adaPln: true,
    persenBaterai: 100,
  };

  const keputusan = evaluasiLokalPerangkat(kondisiL1, { gasLpgPpm: 480 });
  assert.equal(keputusan.tingkatDegradasi, 'L1');
  assert.equal(keputusan.buzzerLokalAktif, true);
  assert.equal(keputusan.relayPutusAktif, true);
  assert.equal(keputusan.butuhJaringan, false); // F010 aturan 2: tidak butuh izin server
  assert.ok(keputusan.alasan.includes('Buzzer berbunyi lokal tanpa menunggu server'));
});

test('F010: buzzer darurat tetap berbunyi saat listrik PLN padam dan baterai kritis (L3)', () => {
  // Skenario ekstrem: PLN padam, baterai tinggal 7% (L3)
  const kondisiL3: KondisiDayaDanJaringan = {
    adaInternet: false,
    adaPln: false,
    persenBaterai: 7,
  };

  const keputusan = evaluasiLokalPerangkat(kondisiL3, { gasLpgPpm: 500 });
  assert.equal(keputusan.tingkatDegradasi, 'L3');
  assert.equal(keputusan.buzzerLokalAktif, true); // Alarm tetap berbunyi!
  assert.equal(keputusan.relayPutusAktif, false); // PLN sudah padam
  assert.equal(keputusan.intervalDetik, 30);      // Interval hemat daya
});

test('F010 aturan 3: buffer lokal menyimpan data saat offline dan menguras dengan timestamp asli', () => {
  const buffer = new BufferTelemetriLokal(10);
  const t0 = 1700000000000;

  // Simpan 5 sampel saat offline
  for (let i = 0; i < 5; i++) {
    buffer.simpan({
      ts: t0 + i * 5000,
      metrik: 'gas_lpg_ppm',
      nilai: 120 + i * 10,
      mutu: 'ok',
    });
  }

  assert.equal(buffer.panjang(), 5);

  // Online kembali: kuras buffer
  const hasilKuras = buffer.kuras();
  assert.equal(hasilKuras.length, 5);
  assert.equal(buffer.panjang(), 0); // Buffer bersih setelah dikuras

  // Timestamp harus persis sama dengan waktu kejadian asli
  assert.equal(hasilKuras[0]!.ts, t0);
  assert.equal(hasilKuras[4]!.ts, t0 + 20000);
});

test('F010 aturan 5: deteksiCelahData membedakan jeda waktu offline dari nilai nol', () => {
  const t1 = 1700000000000;
  const t2 = t1 + 30000; // Selisih 30 detik (> 15 detik)

  const celah = deteksiCelahData(t1, t2, 15);
  assert.ok(celah !== null);
  assert.equal(celah.durasiDetik, 30);
  assert.equal(celah.teridentifikasi, true);

  // Jika selisih wajar (2 detik), tidak ada celah data
  const normal = deteksiCelahData(t1, t1 + 2000, 15);
  assert.equal(normal, null);
});
