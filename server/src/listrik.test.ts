/**
 * F026 - skenario korsleting dari ujung ke ujung, lewat Hub.
 *
 * Yang diuji bukan fungsi lokalisasi (itu di shared/src/topologi.test.ts),
 * tapi rantai lengkapnya: suntikan skenario -> telemetri panel -> pola ->
 * laporan beban -> as-built -> segmen + narasi. Kalau salah satu mata rantai
 * putus, demo 90 detik gagal di depan juri, bukan di sini.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durasiSkenario, type Skenario } from '@sigap/shared';
import { PUSTAKA_SKENARIO } from '@sigap/fixtures';
import { Hub } from './hub.ts';
import { MIN_RASIO_LOMPATAN } from './listrik.ts';

const UNIT = 'BTN-CLS01-A014';
const T0 = 1_700_000_000_000;

function jalankan(skenarioId: string, detikEkstra = 10) {
  const s = PUSTAKA_SKENARIO.find((x) => x.skenarioId === skenarioId);
  assert.ok(s, `skenario tidak ada: ${skenarioId}`);
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(s!, UNIT, T0);
  const total = durasiSkenario(s!) + detikEkstra;
  for (let d = 0; d <= total; d += 1) h.tick(T0 + d * 1000);
  return { hub: h, skenario: s as Skenario };
}

test('F026: rantai lengkap menunjuk satu segmen, bukan satu sirkuit', () => {
  const { hub, skenario } = jalankan('korsleting-cabang-kamar');
  const d = hub.diagnosaSegmen(UNIT)!;

  assert.ok(d.pola.includes('osilasi_arus'));
  assert.ok(d.pola.includes('tegangan_anjlok_berbeban'));
  assert.equal(d.sirkuitId, 'c-outlet');
  assert.deepEqual(d.segmenTersorot, [skenario.gangguanSegmen!.segmenId]);

  // Jalur lantai ruang tamu TIDAK boleh ikut tersorot: outlet di hilirnya
  // masih normal, jadi daya lewat situ dengan baik.
  assert.ok(!d.segmenTersorot.includes('c-outlet#1'));
});

test('F026 aturan 3: narasi memuat jarak, jalur, dan ruangan yang bisa dipakai tukang', () => {
  const { hub } = jalankan('korsleting-cabang-kamar');
  const { narasi } = hub.diagnosaSegmen(UNIT)!;

  assert.match(narasi, /\d+,\d+ m dari panel/);
  assert.match(narasi, /dinding|plafon|lantai|tanam/);
  assert.match(narasi, /Kamar 1/i);
  assert.match(narasi, /arus naik-turun tanpa perubahan beban/);
});

test('F026 aturan 5: seluruh bukti dan temuan bertanda simulasi', () => {
  const { hub } = jalankan('korsleting-cabang-kamar');

  for (const t of hub.listrik.temuanAktif(UNIT)) assert.equal(t.sumber, 'simulasi');
  for (const b of hub.laporanBeban(UNIT)) assert.equal(b.asal, 'simulasi');
  const rentang = hub.diagnosaSegmen(UNIT)!.rentang!;
  assert.deepEqual(rentang.asalBukti, ['simulasi']);
});

test('F026: pola di panel TANPA laporan beban tidak pernah menunjuk segmen', () => {
  // Satu titik ukur di panel mengukur seluruh rumah. Menunjuk segmen dari situ
  // saja adalah presisi palsu, dan itu yang paling cepat dibantai juri teknis.
  const { hub } = jalankan('korsleting-tanpa-laporan');
  const d = hub.diagnosaSegmen(UNIT)!;

  assert.ok(d.pola.includes('osilasi_arus'), 'pola tetap harus terbaca');
  assert.equal(d.sirkuitId, null);
  assert.deepEqual(d.segmenTersorot, []);
  assert.equal(d.keyakinan, 'rendah');
  assert.match(d.narasi, /ada sesuatu di rumah ini/);
});

test('F026: keyakinan tidak pernah di atas sedang, walau dua bukti sejalan', () => {
  // F024 batas klaim: kita bukan perangkat proteksi tersertifikasi. Keyakinan
  // 'tinggi' dari dua sinyal lemah adalah klaim yang tidak kita miliki.
  const { hub } = jalankan('korsleting-cabang-kamar');
  const d = hub.diagnosaSegmen(UNIT)!;

  assert.equal(d.keyakinan, 'sedang');
  for (const t of hub.listrik.temuanAktif(UNIT)) assert.notEqual(t.keyakinan, 'tinggi');
});

test('REGRESI F026: derau arus normal tidak pernah terbaca sebagai osilasi', () => {
  // Bug nyata pada percobaan pertama: derau 1,4 +/- 0,25 A pada rumah yang
  // sedang tenang memicu peringatan arcing, karena derau acak juga berbalik
  // arah di hampir setiap sampel. Yang membedakan adalah besar lompatan
  // relatif sebaran -- lihat MIN_RASIO_LOMPATAN.
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  for (let d = 0; d <= 300; d += 1) h.tick(T0 + d * 1000);

  assert.deepEqual(h.listrik.temuanAktif(UNIT), []);
  assert.deepEqual(h.bus.cari({ unitId: UNIT, jenis: 'alert' }), []);
  // Penjaga nilai: longgarkan ini dan derau lolos lagi.
  assert.ok(MIN_RASIO_LOMPATAN >= 0.5, 'ambang rasio lompatan terlalu longgar');
});

test('F111 aturan 5: skenario korsleting dihentikan, pola listrik ikut bersih', () => {
  const { hub } = jalankan('korsleting-cabang-kamar');
  assert.ok(hub.listrik.temuanAktif(UNIT).length > 0);

  hub.skenario.hentikan(UNIT);

  assert.deepEqual(hub.listrik.temuanAktif(UNIT), []);
  assert.deepEqual(hub.laporanBeban(UNIT), []);
  const d = hub.diagnosaSegmen(UNIT)!;
  assert.deepEqual(d.segmenTersorot, []);
  assert.match(d.narasi, /tidak ada yang bisa didiagnosis/i);
});

test('F026: segmen tersorot selalu ada di peta as-built unit itu', () => {
  // Penjaga terhadap id segmen yang menggantung: twin akan diam-diam tidak
  // menyorot apa pun, dan di pameran itu terlihat seperti fitur yang mati.
  const { hub } = jalankan('korsleting-cabang-kamar');
  const unit = hub.unit(UNIT)!;
  const d = hub.diagnosaSegmen(UNIT)!;
  const c = unit.sirkuitListrik.find((x) => x.id === d.sirkuitId)!;
  const sah = new Set(c.segmen.map((_, i) => `${c.id}#${i}`));

  assert.ok(d.segmenTersorot.length > 0);
  for (const id of d.segmenTersorot) assert.ok(sah.has(id), `segmen menggantung: ${id}`);
});

test('F026 kriteria penerimaan: segmen tersorot di bawah 5 detik sejak dipicu', () => {
  // Pola di panel butuh belasan detik sampel sebelum boleh disimpulkan. Yang
  // TIDAK boleh menunggu adalah sorotan segmennya: lokalisasi berdiri di atas
  // as-built + laporan beban, dan keduanya sudah ada sejak detik pertama.
  // Pola panel datang belakangan dan tugasnya hanya menaikkan keyakinan.
  const s = PUSTAKA_SKENARIO.find((x) => x.skenarioId === 'korsleting-cabang-kamar')!;
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(s, UNIT, T0);

  for (let d = 0; d <= 4; d += 1) h.tick(T0 + d * 1000);
  const awal = h.diagnosaSegmen(UNIT)!;

  assert.deepEqual(awal.segmenTersorot, [s.gangguanSegmen!.segmenId]);
  // Dan pada detik ke-4 sistem belum boleh mengaku yakin.
  assert.equal(awal.keyakinan, 'rendah');
  assert.match(awal.narasi, /Tidak ada pola terbaca di panel/);

  for (let d = 5; d <= 40; d += 1) h.tick(T0 + d * 1000);
  const akhir = h.diagnosaSegmen(UNIT)!;

  assert.deepEqual(akhir.segmenTersorot, awal.segmenTersorot, 'segmen tidak boleh berpindah');
  assert.equal(akhir.keyakinan, 'sedang', 'pola panel seharusnya menaikkan keyakinan');
});

test('F024: skenario listrik-lonjakan-berulang memicu pola lonjakan_berulang', () => {
  const { hub } = jalankan('listrik-lonjakan-berulang', 20);
  const temuan = hub.listrik.temuanAktif(UNIT);
  const t = temuan.find((x) => x.pola === 'lonjakan_berulang');
  assert.ok(t, 'pola lonjakan_berulang harus terdeteksi');
  assert.equal(t.keyakinan, 'sedang');
  assert.equal(t.dugaan, 'sambungan longgar');
});

test('F024: skenario listrik-beban-lebih-mcb memicu pola beban_melebihi_mcb', () => {
  const { hub } = jalankan('listrik-beban-lebih-mcb', 20);
  const temuan = hub.listrik.temuanAktif(UNIT);
  const t = temuan.find((x) => x.pola === 'beban_melebihi_mcb');
  assert.ok(t, 'pola beban_melebihi_mcb harus terdeteksi');
  assert.equal(t.keyakinan, 'tinggi');
});

test('F024: skenario listrik-konsumsi-hantu memicu pola konsumsi_hantu saat mode pergi', () => {
  const { hub } = jalankan('listrik-konsumsi-hantu', 20);
  const temuan = hub.listrik.temuanAktif(UNIT);
  const t = temuan.find((x) => x.pola === 'konsumsi_hantu');
  assert.ok(t, 'pola konsumsi_hantu harus terdeteksi');
  assert.equal(t.keyakinan, 'rendah');
});
