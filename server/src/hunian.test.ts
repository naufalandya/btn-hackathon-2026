import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from './hub.ts';
import { MesinHunian } from './hunian.ts';

const UNIT = 'BTN-CLS01-A001';
const SEKARANG = Date.UTC(2026, 10, 18, 20, 0, 0);

test('F114: kebiasaan rumah masuk lewat telemetri, bukan disuntik ke ringkasan', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.hunian.siapkan(UNIT, SEKARANG);
  h.tick(SEKARANG);

  const telemetri = h.bus.cari({ deviceId: `sim-${UNIT}-s-panel`, jenis: 'telemetry' });
  assert.ok(telemetri.length > 0, 'panel harus menerbitkan telemetri lewat bus seperti perangkat fisik');
  assert.ok(
    telemetri.every((e) => e.sumber === 'simulasi'),
    'tidak boleh ada satu pun sampel hunian yang mengaku bersumber fisik',
  );
});

test('daya panel mengikuti alat yang benar-benar menyala', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.hunian.siapkan(UNIT, SEKARANG);

  const aktif = h.hunian.aktifPada(UNIT, SEKARANG);
  const suntikan = h.hunian.suntikanUntuk(UNIT, 's-panel', SEKARANG);
  assert.ok(suntikan.daya_w !== undefined && suntikan.arus_a !== undefined);
  assert.ok(aktif.length > 0, 'kulkas saja sudah membuat rumah tidak pernah benar-benar nol');
  assert.ok(suntikan.daya_w! >= 90, 'beban siaga kulkas harus selalu terbaca');
  assert.ok(
    Math.abs(suntikan.arus_a! - suntikan.daya_w! / 220) < 0.01,
    'arus harus turunan daya pada tegangan nominal, bukan angka terpisah',
  );
});

test('meteran air hanya mengalir saat ada alat air menyala', () => {
  const m = new MesinHunian();
  m.siapkan(UNIT, SEKARANG, false);

  // Cari satu saat ketika mandi sedang berlangsung, lalu saat tidak ada apa pun.
  const sesiMandi = m.sesi(UNIT).find((s) => s.perangkatId === 'shower-mandi');
  assert.ok(sesiMandi, 'rutinitas rumah berpenghuni harus memuat mandi');
  const saatMandi = (sesiMandi!.mulaiTs + sesiMandi!.selesaiTs) / 2;

  const mengalir = m.suntikanUntuk(UNIT, 's-meteran-air', saatMandi);
  assert.ok(mengalir.aliran_lpm! > 0, 'meteran harus menunjukkan debit saat mandi');

  // Pukul 02:30 malam: tidak ada jadwal air sama sekali.
  const subuh = Math.floor(saatMandi / 86_400_000) * 86_400_000 + 2.5 * 3_600_000;
  const kering = m.suntikanUntuk(UNIT, 's-meteran-air', subuh);
  assert.equal(kering.aliran_lpm, 0, 'rumah yang tidur tidak boleh memakai air');
});

test('gas dapur naik saat memasak dan kembali ke latar setelahnya', () => {
  const m = new MesinHunian();
  m.siapkan(UNIT, SEKARANG, false);
  const masak = m.sesi(UNIT).find((s) => s.perangkatId === 'kompor-lpg');
  assert.ok(masak);

  const saatMasak = (masak!.mulaiTs + masak!.selesaiTs) / 2;
  const setelah = masak!.selesaiTs + 30 * 60_000;

  const a = m.suntikanUntuk(UNIT, 's-dapur-utama', saatMasak);
  const b = m.suntikanUntuk(UNIT, 's-dapur-utama', setelah);
  assert.ok(a.gas_lpg_ppm! > b.gas_lpg_ppm!, 'memasak harus terbaca di sensor gas');
  assert.ok(
    a.gas_lpg_ppm! < 400,
    'memasak normal TIDAK boleh menembus ambang bahaya -- alarm palsu tiap pagi akan membuat orang mencabut sensornya',
  );
});

test('ringkasan hunian memberi dasbor semua yang dibutuhkannya', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.hunian.siapkan(UNIT, SEKARANG);
  const r = h.ringkasanHunian(UNIT, SEKARANG);

  assert.equal(r.unitId, UNIT);
  assert.equal(r.profil.length, 24);
  assert.ok(r.pemakaian.length > 10, 'rumah demo dipasangi banyak alat, semuanya harus terdaftar');
  assert.ok(r.listrik.kwhHariIni > 0);
  assert.ok(r.air.literHariIni > 0);
  assert.ok(r.jumlahAktif >= 1);
  assert.ok(r.narasi.length > 0);

  for (const sirkuitId of Object.keys(r.bebanSirkuitWatt)) {
    assert.ok(sirkuitId.startsWith('c-'), 'beban harus dipetakan ke sirkuit as-built');
  }
});

test('kelalaian keran taman terdeteksi sebagai dugaan bocor', () => {
  const h = new Hub([UNIT]);
  h.hunian.siapkan(UNIT, SEKARANG, true);
  const r = h.ringkasanHunian(UNIT, SEKARANG);
  assert.ok(r.air.dugaanBocor.length > 0);
  assert.ok(r.air.narasi.includes('keran'));
});

test('skenario keselamatan menang atas rutinitas harian', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.hunian.siapkan(UNIT, SEKARANG);

  const node = h.nodeSimulasi(`sim-${UNIT}-s-dapur-utama`)!;
  h.tick(SEKARANG);
  const sebelum = h.metrikTerakhir(`sim-${UNIT}-s-dapur-utama`, 'gas_lpg_ppm')?.nilai ?? 0;

  // Skenario menyuntik setelah hunian pada putaran berikutnya.
  node.suntik('gas_lpg_ppm', 2400);
  h.tick(SEKARANG + 5000);
  const sesudah = h.metrikTerakhir(`sim-${UNIT}-s-dapur-utama`, 'gas_lpg_ppm')?.nilai ?? 0;

  assert.ok(sebelum < 400, 'rutinitas memasak tidak boleh memicu alarm');
  assert.equal(sesudah, 2400, 'suntikan skenario tidak boleh ditimpa rutinitas');
});
