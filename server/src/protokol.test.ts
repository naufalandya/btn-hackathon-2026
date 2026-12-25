import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSI_PROTOKOL, topic, metrikSahUntukSlot } from '@sigap/shared';
import { Hub } from './hub.ts';

const UNIT = 'BTN-CLS01-A014';
const DEV_DAPUR = `sim-${UNIT}-s-dapur-utama`;
const DEV_GARASI = `sim-${UNIT}-s-garasi`;

function hubSiap(kegagalan = {}) {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT, kegagalan);
  return h;
}

test('F004: node simulasi mendaftar lewat jalur yang sama dengan node fisik', () => {
  const h = hubSiap();
  const r = h.ringkasan(UNIT);
  // Yang diuji: SETIAP slot template terisi -- bukan angkanya. Menambah
  // instrumentasi ke template tidak boleh membuat uji ini perlu disunting.
  const jumlahSlot = h.unit(UNIT)!.slotPerangkat.length;
  assert.equal(r.length, jumlahSlot, 'seluruh slot template harus terisi');
  assert.ok(r.every((x) => x.status === 'daring'));
  assert.ok(r.every((x) => x.sumber === 'simulasi'));
});

test('F007: panel ringkasan memisahkan fisik dan simulasi', () => {
  const h = hubSiap();
  const jumlahSlot = h.unit(UNIT)!.slotPerangkat.length;
  assert.deepEqual(h.hitungSumber(UNIT), { fisik: 0, simulasi: jumlahSlot });
});

test('F004 aturan 5: sumber tidak boleh berubah setelah pendaftaran', () => {
  const h = hubSiap();
  const hasil = h.registry.daftar({
    deviceId: DEV_DAPUR, unitId: UNIT, slotId: 's-dapur-utama',
    sumber: 'fisik', firmware: '0.3.1', versiProtokol: VERSI_PROTOKOL,
    kapabilitas: [{ jenis: 'sensor', metrik: 'gas_lpg_ppm', interval: 2 }],
  });
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /sumber tidak boleh berubah/);
});

test('F004 aturan 2: satu slot hanya boleh dihuni satu perangkat', () => {
  const h = hubSiap();
  const hasil = h.registry.daftar({
    deviceId: 'esp32-fisik-01', unitId: UNIT, slotId: 's-dapur-utama',
    sumber: 'fisik', firmware: '0.3.1', versiProtokol: VERSI_PROTOKOL,
    kapabilitas: [{ jenis: 'sensor', metrik: 'gas_lpg_ppm', interval: 2 }],
  });
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /sudah dihuni/);
});

test('F005: versi protokol tidak cocok ditolak', () => {
  const h = hubSiap();
  const hasil = h.registry.daftar({
    deviceId: 'esp32-tua', unitId: UNIT, slotId: 's-kamar-1',
    sumber: 'fisik', firmware: '0.0.1', versiProtokol: '0.9.0',
    kapabilitas: [{ jenis: 'sensor', metrik: 'suhu_c', interval: 10 }],
  });
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /versi protokol/);
});

test('F004 aturan 4: metrik tak terdeklarasi DITOLAK dan DICATAT', () => {
  const h = hubSiap();
  // Slot garasi tidak punya kapabilitas gas.
  const hasil = h.registry.telemetri(DEV_GARASI, {
    ts: Date.now(), metrik: 'gas_lpg_ppm', nilai: 1800, mutu: 'ok',
  });
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /tidak dideklarasikan/);

  const dicatat = h.bus.cari({ deviceId: DEV_GARASI, jenis: 'state_change' })
    .filter((e) => e.data?.peristiwa === 'metrik_ditolak');
  assert.equal(dicatat.length, 1, 'penolakan wajib tercatat, bukan hilang');
});

test('F005: deklarasi kapabilitas dibatasi kapabilitas slot di template', () => {
  // Hub tanpa node simulasi, supaya slot masih kosong dan pemeriksaan yang
  // diuji adalah kesesuaian kapabilitas, bukan penghuni slot.
  const h = new Hub([UNIT]);
  const hasil = h.registry.daftar({
    deviceId: 'esp32-nakal', unitId: UNIT, slotId: 's-kamar-1',
    sumber: 'fisik', firmware: '0.3.1', versiProtokol: VERSI_PROTOKOL,
    kapabilitas: [{ jenis: 'sensor', metrik: 'gas_lpg_ppm', interval: 2 }],
  });
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /tidak sah untuk slot/);
});

test('F005 invarian 1: perintah mendapat cmdId dan di-ack', () => {
  const h = hubSiap();
  const hasil = h.kirimPerintah(DEV_GARASI, 'set_servo', 0);
  assert.ok(hasil.ok, hasil.alasan);
  assert.ok(hasil.cmdId);
  assert.equal(h.registry.menunggu().length, 0, 'ack sudah masuk, tidak ada yang menunggu');
  const r = h.ringkasan(UNIT).find((x) => x.deviceId === DEV_GARASI)!;
  assert.equal(r.reported['set_servo'], 0);
  assert.equal(r.status, 'daring');
});

test('F005 invarian 2: cmdId sama tidak dieksekusi dua kali', () => {
  const h = hubSiap();
  const { cmdId } = h.kirimPerintah(DEV_GARASI, 'set_servo', 90);
  const sebelum = h.bus.cari({ deviceId: DEV_GARASI, jenis: 'ack' }).length;
  h.kirimUlang(DEV_GARASI, cmdId!, 'set_servo', 90);
  const sesudah = h.bus.cari({ deviceId: DEV_GARASI, jenis: 'ack' }).length;
  assert.equal(sesudah, sebelum, 'ack kedua tidak boleh tercatat');
});

test('F005 invarian 3 dan F006: perintah tanpa ack menjadi DRIFT, bukan sukses', () => {
  const h = hubSiap({ 's-garasi': { abaikanPerintah: true } });
  const { cmdId, ok } = h.kirimPerintah(DEV_GARASI, 'set_servo', 0, 1);
  assert.ok(ok);
  assert.equal(h.registry.menunggu().length, 1, 'perintah masih menunggu ack');

  // Sebelum kedaluwarsa: desired sudah berubah, reported BELUM.
  let r = h.ringkasan(UNIT).find((x) => x.deviceId === DEV_GARASI)!;
  assert.equal(r.desired['set_servo'], 0);
  assert.equal(r.reported['set_servo'], undefined, 'reported tidak boleh ikut berubah');

  // Setelah ttl lewat: status jadi drift, BUKAN daring.
  const lewat = h.registry.periksaKedaluwarsa(Date.now() + 2000);
  assert.equal(lewat.length, 1);
  assert.equal(lewat[0]!.cmdId, cmdId);
  r = h.ringkasan(UNIT).find((x) => x.deviceId === DEV_GARASI)!;
  assert.deepEqual(r.drift, ['set_servo']);
  assert.equal(r.status, 'drift');
});

test('F006 demo kejujuran: servo ditahan tangan menghasilkan drift', () => {
  // Servo diperintah ke 0, tapi fisiknya macet di 90.
  const h = hubSiap({ 's-garasi': { servoMacetDi: 90 } });
  h.kirimPerintah(DEV_GARASI, 'set_servo', 0);
  const r = h.ringkasan(UNIT).find((x) => x.deviceId === DEV_GARASI)!;
  assert.equal(r.desired['set_servo'], 0);
  assert.equal(r.reported['set_servo'], 90, 'reported harus nilai fisik sebenarnya');
  assert.deepEqual(r.drift, ['set_servo']);
  assert.equal(r.status, 'drift', 'UI harus kuning, bukan hijau');
});

test('F005: aksi yang tidak didukung perangkat ditolak', () => {
  const h = hubSiap();
  const hasil = h.kirimPerintah(DEV_DAPUR, 'set_servo', 45);
  assert.equal(hasil.ok, false);
  assert.match(hasil.alasan!, /tidak didukung/);
});

test('F005: topic MQTT sama untuk node fisik dan simulasi', () => {
  assert.equal(topic(UNIT, DEV_GARASI, 'cmd'), `sigap/${UNIT}/${DEV_GARASI}/cmd`);
  assert.equal(topic(UNIT, 'esp32-fisik-01', 'cmd'), `sigap/${UNIT}/esp32-fisik-01/cmd`);
});

test('F004 aturan 3: perangkat tanpa kabar lebih dari 3x interval = mati', () => {
  const h = hubSiap();
  const p = h.registry.ambil(DEV_DAPUR)!;
  assert.equal(h.registry.status(p), 'daring');
  assert.equal(h.registry.status(p, Date.now() + 40_000), 'mati');
});

test('F114: metrik slot diturunkan dari template, bukan diasumsikan', () => {
  const h = hubSiap();
  const unit = h.unit(UNIT)!;
  const slotDapur = unit.slotPerangkat.find((s) => s.slotId === 's-dapur-utama')!;
  const sah = metrikSahUntukSlot(slotDapur.kapabilitas);
  assert.ok(sah.has('gas_lpg_ppm'));
  assert.ok(sah.has('suhu_c'));
  assert.ok(!sah.has('arus_a'), 'slot dapur tidak punya kapabilitas listrik');
});
