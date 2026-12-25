import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  jalankanSemuaUjiInjeksiKesalahan,
  ujiX01WifiHilang,
  ujiX02BrokerMqttMati,
  ujiX03SensorDiLuarRentang,
  ujiX04RestartDiTengahPerintah,
  ujiX05AckTidakPernahDatang,
  ujiX06TabrakanDuaPerintah,
  ujiX07ClockSalahJauh,
  ujiX08PayloadBukanJson,
  ujiX09BateraiHabisSaatAlarm,
  ujiX10LlmTimeoutFallback,
} from './injeksi-kesalahan.ts';

test('F115 X01: WiFi hilang saat bahaya gas -> buzzer lokal aktif & buffer telemetri', () => {
  const hasil = ujiX01WifiHilang();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Buzzer: true'));
});

test('F115 X02: Broker MQTT mati -> ditangani anggun tanpa crash', () => {
  const hasil = ujiX02BrokerMqttMati();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Crash: false'));
});

test('F115 X03: Sensor di luar rentang fisik -> S02 terdeteksi dan mutu curiga', () => {
  const hasil = ujiX03SensorDiLuarRentang();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('S02'));
});

test('F115 X04: Restart di tengah perintah -> perintah kedaluwarsa & tidak dieksekusi 2x', () => {
  const hasil = ujiX04RestartDiTengahPerintah();
  assert.equal(hasil.lulus, true);
});

test('F115 X05: Ack aktuator tidak pernah datang -> status drift, nol sukses palsu', () => {
  const hasil = ujiX05AckTidakPernahDatang();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Drift: true'));
});

test('F115 X06: Dua perintah bertabrakan -> Last-Write-Wins & keduanya tercatat di audit', () => {
  const hasil = ujiX06TabrakanDuaPerintah();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Jumlah audit: 2'));
});

test('F115 X07: Clock perangkat salah jauh -> timestamp ditandai anomali & dikoreksi', () => {
  const hasil = ujiX07ClockSalahJauh();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('curiga'));
});

test('F115 X08: Payload telemetri bukan JSON -> ditolak aman tanpa crash', () => {
  const hasil = ujiX08PayloadBukanJson();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Crash: false'));
});

test('F115 X09: Baterai habis saat alarm aktif -> state keselamatan tersimpan permanen', () => {
  const hasil = ujiX09BateraiHabisSaatAlarm();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('Tersimpan di flash: true'));
});

test('F115 X10: LLM tidak merespons -> fallback otomatis ke intent lokal F102 < 4 detik', () => {
  const hasil = ujiX10LlmTimeoutFallback();
  assert.equal(hasil.lulus, true);
  assert.ok(hasil.perilakuTercatat.includes('status_keselamatan'));
});

test('F115 kriteria penerimaan: seluruh 10 kesalahan X01–X10 lulus dengan nol crash dan nol sukses palsu', () => {
  const semua = jalankanSemuaUjiInjeksiKesalahan();
  assert.equal(semua.length, 10);
  for (const h of semua) {
    assert.equal(h.lulus, true, `Kesalahan ${h.kode} (${h.nama}) gagal: ${h.pesan}`);
  }
});
