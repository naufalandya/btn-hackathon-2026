import test from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '@sigap/fixtures';
import {
  parsePayloadQr,
  generateKonfigurasiDariTemplate,
  validasiUjiMandiriDanTandaiSelesai,
  hitungDashboardRollout,
  simulasikanTahapOtaFirmware,
  type CatatanPemasanganSlot,
} from './provisioning.ts';

test('F097 aturan 1 & 2: scan QR menghasilkan konfigurasi otomatis dari template tanpa input manual', () => {
  const qr = parsePayloadQr('BTN-IOT:unit-101:s-dapur-utama:A4:CF:12:88:99:01:ESP32-SAFETY');
  assert.equal(qr.unitId, 'unit-101');
  assert.equal(qr.slotId, 's-dapur-utama');

  const cfg = generateKonfigurasiDariTemplate(qr, TIPE36_V1);
  assert.equal(cfg.unitId, 'unit-101');
  assert.equal(cfg.topicMqttTelemetri, 'btn/unit-101/s-dapur-utama/telemetri');
  assert.ok(cfg.kapabilitasAktif.includes('gas'));
  assert.ok(cfg.kapabilitasAktif.includes('buzzer'));
});

test('F097 aturan 3: perangkat gagal uji mandiri dilarang ditandai terpasang', () => {
  const qr = parsePayloadQr('BTN-IOT:unit-101:s-dapur-utama:A4:CF:12:88:99:01:ESP32-SAFETY');
  const cfg = generateKonfigurasiDariTemplate(qr, TIPE36_V1);

  // Kasus gagal aktuator buzzer
  const hasilGagal = validasiUjiMandiriDanTandaiSelesai(cfg, true, false);
  assert.equal(hasilGagal.status, 'gagal_uji');
  assert.equal(hasilGagal.hasilUjiMandiri.lulus, false);

  // Kasus lulus
  const hasilLulus = validasiUjiMandiriDanTandaiSelesai(cfg, true, true);
  assert.equal(hasilLulus.status, 'terpasang');
  assert.equal(hasilLulus.hasilUjiMandiri.lulus, true);
});

test('F097 aturan 4 & 5: dashboard rollout klaster dan proteksi rollback firmware bertahap', () => {
  const catatan: CatatanPemasanganSlot[] = [
    { slotId: 's-1', macAddress: 'AA', status: 'terpasang', waktuPemasangan: Date.now(), hasilUjiMandiri: { lulus: true, sensorMerespons: true, aktuatorMerespons: true, catatan: '' } },
    { slotId: 's-2', macAddress: 'BB', status: 'gagal_uji', waktuPemasangan: Date.now(), hasilUjiMandiri: { lulus: false, sensorMerespons: false, aktuatorMerespons: true, catatan: '' } },
  ];

  const dash = hitungDashboardRollout('Griya Harapan', 10, 2, catatan);
  assert.equal(dash.totalSlot, 20);
  assert.equal(dash.slotTerpasang, 1);
  assert.equal(dash.slotGagalUji, 1);
  assert.equal(dash.slotBelumDipasang, 18);

  // Rollback firmware
  const otaBatal = simulasikanTahapOtaFirmware(500, 1, true); // ada anomali
  assert.equal(otaBatal.status, 'dibatalkan_karena_anomali');

  const otaLolos = simulasikanTahapOtaFirmware(500, 1, false);
  assert.equal(otaLolos.status, 'sukses');
  assert.equal(otaLolos.unitTargetCount, 25); // 5% dari 500
});
