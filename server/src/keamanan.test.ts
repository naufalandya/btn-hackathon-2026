import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from './bus.ts';
import { MesinKeamanan } from './keamanan.ts';

const UNIT = 'BTN-CLS01-A014';

test('F044: ganti mode rumah memancarkan event state_change di bus', () => {
  const bus = new EventBus();
  const mesin = new MesinKeamanan(bus);
  mesin.mulai();

  assert.equal(mesin.mode(UNIT), 'di_rumah');

  mesin.setMode(UNIT, 'pergi', 'Penghuni berangkat kerja');
  assert.equal(mesin.mode(UNIT), 'pergi');
  assert.equal(mesin.pemicu(UNIT), 'manual');

  const events = bus.cari({ unitId: UNIT, jenis: 'state_change' });
  assert.equal(events.length, 1);
  assert.equal(events[0]!.data?.peristiwa, 'ganti_mode_rumah');
  assert.equal(events[0]!.data?.modeLama, 'di_rumah');
  assert.equal(events[0]!.data?.modeBaru, 'pergi');
  assert.equal(events[0]!.data?.pemicu, 'manual');
});

test('F041: urutan kontak buka lalu gerak saat mode pergi memicu alert intrusi keyakinan TINGGI', () => {
  const bus = new EventBus();
  const mesin = new MesinKeamanan(bus, {
    ruanganPerDevice: new Map([['dev-garasi', 'garasi'], ['dev-tamu', 'r-ruang-tamu']]),
    slotPerDevice: new Map([['dev-garasi', 's-garasi'], ['dev-tamu', 's-tamu']]),
  });
  mesin.mulai();

  mesin.setMode(UNIT, 'pergi');

  const sekarang = 200_000;

  // 1. Pintu garasi dibuka (kontak = 0)
  bus.terbitkan({
    ts: sekarang - 4000,
    unitId: UNIT,
    deviceId: 'dev-garasi',
    sumber: 'simulasi',
    jenis: 'telemetry',
    metrik: 'kontak',
    nilai: 0,
  });

  // 2. PIR ruang tamu mendeteksi gerak (gerak = 1)
  bus.terbitkan({
    ts: sekarang - 1000,
    unitId: UNIT,
    deviceId: 'dev-tamu',
    sumber: 'simulasi',
    jenis: 'telemetry',
    metrik: 'gerak',
    nilai: 1,
  });

  const alerts = bus.cari({ unitId: UNIT, jenis: 'alert' });
  const intrusi = alerts.filter((a) => a.data?.jenisAlert === 'intrusi').pop();
  assert.notEqual(intrusi, undefined, 'alert intrusi harus terbit');
  assert.equal(intrusi!.data?.tingkat, 'alarm');
  assert.equal(intrusi!.data?.keyakinan, 'tinggi');
  assert.ok((intrusi!.data?.urutanSensor as string[])?.some((s) => s.includes('kontak')));
  assert.ok((intrusi!.data?.urutanSensor as string[])?.some((s) => s.includes('gerak')));
});

test('F041 aturan 1: gerak saat mode di_rumah tidak memicu alert intrusi', () => {
  const bus = new EventBus();
  const mesin = new MesinKeamanan(bus);
  mesin.mulai();

  mesin.setMode(UNIT, 'di_rumah');

  bus.terbitkan({
    ts: 200_000,
    unitId: UNIT,
    deviceId: 'dev-tamu',
    sumber: 'simulasi',
    jenis: 'telemetry',
    metrik: 'gerak',
    nilai: 1,
  });

  const alerts = bus.cari({ unitId: UNIT, jenis: 'alert' });
  const intrusi = alerts.filter((a) => a.data?.jenisAlert === 'intrusi');
  assert.equal(intrusi.length, 0);
  assert.equal(mesin.status(UNIT).terdeteksi, false);
});
