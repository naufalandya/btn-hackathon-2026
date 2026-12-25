import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBANG_SESI_AIR_MENIT, PERANGKAT_RUMAH, bangkitkanAktivitas, bebanPerSirkuit,
  perangkatRumah, profil24Jam, ringkasPemakaian, ringkasanAir, ringkasanListrik,
  seedDariUnit,
} from './hunian.ts';

const UNIT = 'BTN-CLS01-A001';
// Rabu 2026-11-18 20:00 UTC — titik waktu tetap supaya uji tidak bergantung
// pada kapan ia dijalankan.
const SEKARANG = Date.UTC(2026, 10, 18, 20, 0, 0);

test('seed deterministik: unit yang sama selalu menghasilkan hari yang sama', () => {
  const a = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const b = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  assert.deepEqual(a, b, 'demo harus bisa diulang persis, kalau tidak skenario juri bisa berbeda tiap putaran');
  assert.notEqual(seedDariUnit(UNIT), seedDariUnit('BTN-CLS01-A002'));
});

test('unit berbeda punya kebiasaan berbeda', () => {
  const a = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const b = bangkitkanAktivitas({ unitId: 'BTN-CLS01-A042', jam: 72, sampaiTs: SEKARANG });
  assert.notDeepEqual(
    a.map((s) => s.mulaiTs),
    b.map((s) => s.mulaiTs),
    '500 unit dengan jadwal identik akan membuat portofolio terlihat palsu',
  );
});

test('sesi tidak pernah keluar dari rentang yang diminta', () => {
  const jam = 48;
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam, sampaiTs: SEKARANG });
  const batasBawah = SEKARANG - jam * 3_600_000;
  assert.ok(sesi.length > 20, 'rentang 48 jam harus menghasilkan aktivitas yang cukup untuk dasbor');
  for (const s of sesi) {
    assert.ok(s.mulaiTs >= batasBawah, `sesi ${s.id} mulai sebelum rentang`);
    assert.ok(s.selesaiTs <= SEKARANG, `sesi ${s.id} selesai setelah sekarang`);
    assert.ok(s.selesaiTs > s.mulaiTs, `sesi ${s.id} berdurasi nol atau negatif`);
  }
});

test('alat siaga tidak punya sesi tapi tetap terhitung bebannya', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  assert.equal(sesi.filter((s) => s.perangkatId === 'kulkas').length, 0);

  const kulkas = ringkasPemakaian(sesi, SEKARANG).find((r) => r.perangkat.id === 'kulkas')!;
  assert.equal(kulkas.sedangAktif, true, 'kulkas tidak pernah dimatikan');
  assert.ok(kulkas.kwhHariIni > 1.5, 'kulkas 90 W selama 24 jam harus di atas 2 kWh');
});

test('ringkasPemakaian menjawab "kapan terakhir dipakai"', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const ringkas = ringkasPemakaian(sesi, SEKARANG);

  assert.equal(ringkas.length, PERANGKAT_RUMAH.length, 'setiap alat harus punya baris, termasuk yang belum dipakai');
  for (const r of ringkas) {
    if (r.terakhirTs !== null) {
      assert.ok(r.terakhirTs <= SEKARANG, `${r.perangkat.nama} mengaku dipakai di masa depan`);
    }
    assert.ok(r.menitHariIni <= 1440 + 1, `${r.perangkat.nama} dipakai lebih dari 24 jam dalam sehari`);
  }
});

test('profil 24 jam punya 24 bucket dan selalu memuat beban siaga', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const profil = profil24Jam(sesi, SEKARANG);
  const siaga = PERANGKAT_RUMAH.filter((p) => p.siaga).reduce((a, p) => a + p.dayaWatt, 0);

  assert.equal(profil.length, 24);
  for (const t of profil) {
    assert.ok(t.watt >= siaga, 'tidak boleh ada jam yang lebih rendah dari beban siaga kulkas');
    assert.ok(t.jam >= 0 && t.jam <= 23);
  }
  assert.ok(profil[23]!.ts > profil[0]!.ts, 'bucket harus urut dari lama ke baru');
});

test('ringkasanListrik menunjuk jam puncak dan penyumbang terbesar', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const r = ringkasanListrik(sesi, SEKARANG);

  assert.ok(r.kwhHariIni > 0);
  assert.ok(r.jamPuncak >= 0 && r.jamPuncak <= 23);
  assert.ok(r.penyumbang.length > 0);
  const total = r.penyumbang.reduce((a, p) => a + p.persen, 0);
  assert.ok(total <= 101, 'persentase penyumbang tidak boleh melebihi 100');
  assert.ok(r.narasi.includes('pukul'), 'narasi harus menyebut jamnya, bukan hanya angka');
});

test('kebocoran: keran yang lupa ditutup semalaman tertangkap', () => {
  const bersih = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const lalai = bangkitkanAktivitas({
    unitId: UNIT, jam: 72, sampaiTs: SEKARANG, sisipkanKelalaian: true,
  });

  const airLalai = ringkasanAir(lalai, SEKARANG);
  assert.ok(airLalai.dugaanBocor.length > 0, 'sesi 6,5 jam harus terbaca janggal');
  assert.ok(
    airLalai.dugaanBocor.some((s) => (s.selesaiTs - s.mulaiTs) / 60_000 > AMBANG_SESI_AIR_MENIT),
  );
  assert.ok(airLalai.narasi.includes('keran'), 'narasi harus menyebut dugaan yang paling mungkin');

  const airBersih = ringkasanAir(bersih, SEKARANG);
  assert.ok(
    airBersih.dugaanBocor.length < airLalai.dugaanBocor.length,
    'rutinitas normal tidak boleh menghasilkan dugaan bocor sebanyak hari yang ada kelalaiannya',
  );
});

test('ringkasanAir menjawab "kapan terakhir air dipakai"', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const air = ringkasanAir(sesi, SEKARANG);

  assert.ok(air.literHariIni > 0, 'rumah berpenghuni pasti memakai air dalam 24 jam');
  assert.ok(air.terakhirTs !== null);
  assert.ok(air.terakhirTs! <= SEKARANG);
  assert.ok(
    perangkatRumah(air.terakhirPerangkatId!)!.airLpm > 0,
    'yang dilaporkan sebagai pemakaian air terakhir harus alat air',
  );
});

test('beban per sirkuit hanya menghitung alat yang sedang menyala', () => {
  const sesi = bangkitkanAktivitas({ unitId: UNIT, jam: 72, sampaiTs: SEKARANG });
  const beban = bebanPerSirkuit(sesi, SEKARANG);
  const ringkas = ringkasPemakaian(sesi, SEKARANG);

  const harusnya = ringkas
    .filter((r) => r.sedangAktif && r.perangkat.sirkuitId)
    .reduce((a, r) => a + r.perangkat.dayaWatt, 0);
  const total = [...beban.values()].reduce((a, b) => a + b, 0);
  assert.equal(total, harusnya);

  for (const sirkuitId of beban.keys()) {
    assert.ok(sirkuitId.startsWith('c-'), 'kunci peta harus id sirkuit as-built');
  }
});

test('setiap alat merujuk sirkuit atau kategori yang konsisten', () => {
  for (const p of PERANGKAT_RUMAH) {
    if (p.kategori === 'listrik') {
      assert.ok(p.dayaWatt > 0, `${p.nama} kategori listrik tapi dayanya nol`);
      assert.ok(p.sirkuitId !== null, `${p.nama} kategori listrik tapi tidak punya sirkuit as-built`);
    }
    if (p.kategori === 'air') {
      assert.ok(p.airLpm > 0, `${p.nama} kategori air tapi debitnya nol`);
      assert.equal(p.sirkuitId, null, `${p.nama} kategori air tidak boleh punya sirkuit listrik`);
    }
  }
});
