import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durasiSkenario, skenarioUtama, type Skenario } from '@sigap/shared';
import { PUSTAKA_SKENARIO } from '@sigap/fixtures';
import { Hub } from './hub.ts';

const UNIT = 'BTN-CLS01-A014';
const T0 = 1_700_000_000_000;

/**
 * Menjalankan satu skenario dengan waktu buatan, lalu memeriksa `harapan`.
 * F111 aturan 3: pustaka demo BERFUNGSI SEBAGAI SUITE TES REGRESI.
 */
function jalankanSkenario(s: Skenario, detikEkstra = 20) {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(s, UNIT, T0);
  const total = durasiSkenario(s) + detikEkstra;
  for (let d = 0; d <= total; d += 1) h.tick(T0 + d * 1000);
  return { hub: h, hasil: h.skenario.periksaHarapan(UNIT) };
}

function ambil(id: string): Skenario {
  const s = PUSTAKA_SKENARIO.find((x) => x.skenarioId === id);
  assert.ok(s, `skenario tidak ada: ${id}`);
  return s!;
}

test('F112 aturan 1: setiap skenario punya dasar nyata yang bisa dirujuk', () => {
  for (const s of PUSTAKA_SKENARIO) {
    assert.ok(s.dasarNyata.length > 40, `${s.skenarioId}: dasar nyata terlalu pendek`);
    assert.ok(s.harapan.length > 0, `${s.skenarioId}: tanpa harapan, tidak menguji apa pun`);
  }
});

test('F112: minimal 6 skenario utama siap, hotkey tidak bentrok', () => {
  const utama = skenarioUtama(PUSTAKA_SKENARIO);
  assert.ok(utama.length >= 6, `skenario utama: ${utama.length}`);
  for (const s of utama) assert.ok(s.hotkey, `${s.skenarioId} tanpa hotkey`);
  assert.equal(new Set(utama.map((s) => s.hotkey)).size, utama.length);
});

test('F031: kebocoran regulator LPG mencapai kritis dan memicu mitigasi', () => {
  const { hasil, hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  assert.ok(hasil.lulus, JSON.stringify(hasil.harapan, null, 2));
  const temuan = hub.deteksi.temuanAktif(UNIT);
  assert.equal(temuan.length, 1);
  assert.equal(temuan[0]!.tingkat, 'kritis');
  assert.equal(temuan[0]!.ruangan, 'r-dapur');
});

test('F031 aturan 1: lonjakan sensor sesaat TIDAK memicu alarm', () => {
  const { hasil } = jalankanSkenario(ambil('gas-lonjakan-sesaat'), 10);
  assert.ok(hasil.lulus, JSON.stringify(hasil.harapan, null, 2));
});

test('F031: kebocoran lambat berhenti di waspada, tidak langsung kritis', () => {
  const { hasil, hub } = jalankanSkenario(ambil('gas-lambat-selang'), 40);
  assert.ok(hasil.lulus, JSON.stringify(hasil.harapan, null, 2));
  const t = hub.deteksi.temuanAktif(UNIT).find((x) => x.jenis === 'gas')!;
  assert.equal(t.tingkat, 'waspada');
});

test('F032: laju suhu cepat memicu kebakaran kritis', () => {
  const { hasil } = jalankanSkenario(ambil('kebakaran-laju-suhu'));
  assert.ok(hasil.lulus, JSON.stringify(hasil.harapan, null, 2));
});

test('F032: panas siang yang naik LAMBAT tidak dianggap kebakaran', () => {
  const { hasil } = jalankanSkenario(ambil('termal-siang-ekstrem'), 30);
  assert.ok(hasil.lulus, JSON.stringify(hasil.harapan, null, 2));
});

test('F036 aturan 2: sirkuit PENERANGAN tidak pernah diputus otomatis', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  const unit = hub.unit(UNIT)!;
  assert.ok(unit.sirkuitListrik.some((c) => c.penerangan), 'fixture harus punya penerangan');
  const putus = hub.mitigasiTercatat().filter((m) => m.aksi === 'set_relay' && m.nilai === 'off');
  assert.ok(putus.length > 0, 'pemutusan sirkuit dapur harus terjadi');
  for (const p of putus) assert.match(p.alasan, /penerangan TIDAK diputus/);
});

test('F036 aturan 1: tidak ada aktuator selain buzzer yang dinyalakan saat gas', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  const nyala = hub.mitigasiTercatat().filter((m) => m.nilai === 'on');
  assert.ok(nyala.length > 0);
  for (const m of nyala) {
    assert.equal(m.aksi, 'buzzer', `aksi ${m.aksi} dinyalakan saat gas aktif: berbahaya`);
  }
});

test('F034: eskalasi berjenjang, tingkat 0 tidak butuh jaringan', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'), 200);
  const esk = hub.bus.cari({ unitId: UNIT, jenis: 'alert' })
    .filter((e) => e.data?.peristiwa === 'eskalasi');
  const tingkat = [...new Set(esk.map((e) => e.data!.tingkatEskalasi as number))].sort();
  assert.deepEqual(tingkat.slice(0, 3), [0, 1, 2], `tingkat tercapai: ${tingkat}`);
  const nol = esk.find((e) => e.data?.tingkatEskalasi === 0)!;
  assert.equal(nol.data!.butuhJaringan, false, 'tingkat 0 wajib jalan tanpa jaringan');
});

test('F034 aturan 2: eskalasi BERHENTI saat diakui, bukan saat sensor normal', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(ambil('gas-dapur-regulator'), UNIT, T0);
  for (let d = 0; d <= 20; d += 1) h.tick(T0 + d * 1000);

  const t = h.deteksi.temuanAktif(UNIT)[0]!;
  assert.ok(h.deteksi.akui(t.id, 'penghuni', T0 + 20_000));
  const hitung = () => h.bus.cari({ unitId: UNIT, jenis: 'alert' })
    .filter((e) => e.data?.peristiwa === 'eskalasi').length;
  const sebelum = hitung();
  for (let d = 21; d <= 400; d += 1) h.tick(T0 + d * 1000);
  assert.equal(hitung(), sebelum, 'eskalasi tidak boleh lanjut setelah diakui');
});

test('F031 aturan 5: tidak kembali normal sebelum penghuni mengonfirmasi', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(ambil('gas-dapur-regulator'), UNIT, T0);
  for (let d = 0; d <= 20; d += 1) h.tick(T0 + d * 1000);
  assert.equal(h.deteksi.temuanAktif(UNIT).length, 1);

  h.skenario.hentikan(UNIT);
  for (let d = 21; d <= 60; d += 1) h.tick(T0 + d * 1000);
  const t = h.deteksi.temuanAktif(UNIT)[0]!;
  assert.equal(h.deteksi.temuanAktif(UNIT).length, 1, 'temuan tidak boleh hilang sendiri');
  assert.equal(t.menungguKonfirmasi, true);
  assert.ok(h.deteksi.konfirmasiAman(t.id));
  assert.equal(h.deteksi.temuanAktif(UNIT).length, 0);
});

test('F111 aturan 5: skenario dihentikan, state kembali bersih', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(ambil('gas-dapur-regulator'), UNIT, T0);
  for (let d = 0; d <= 20; d += 1) h.tick(T0 + d * 1000);
  h.skenario.hentikan(UNIT);
  assert.equal(h.skenario.skenarioAktif(), null);

  for (let d = 21; d <= 30; d += 1) h.tick(T0 + d * 1000);
  const e = h.metrikTerakhir(`sim-${UNIT}-s-dapur-utama`, 'gas_lpg_ppm')!;
  assert.ok(e.nilai! < 400, `gas masih ${e.nilai} setelah skenario dihentikan`);
});

test('F111 aturan 2: semua data skenario bertanda sumber simulasi', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  const semua = hub.bus.cari({ unitId: UNIT });
  assert.ok(semua.length > 0);
  assert.ok(semua.every((e) => e.sumber === 'simulasi'));
});

test('F111 aturan 1: suntikan skenario lewat jalur telemetri yang sama', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  const tele = hub.bus.cari({ unitId: UNIT, jenis: 'telemetry', metrik: 'gas_lpg_ppm' });
  assert.ok(tele.some((e) => e.nilai === 3800), 'nilai suntikan harus lewat telemetri');
});

test('F014: status keselamatan per ruangan tersedia untuk layer twin', () => {
  const { hub } = jalankanSkenario(ambil('gas-dapur-regulator'));
  const status = hub.statusKeselamatan(UNIT);
  assert.equal(status.get('r-dapur'), 'kritis');
  assert.equal(status.get('r-kamar-1'), undefined, 'ruangan lain harus tetap normal');
});

test('F112: seluruh skenario berlangkah lulus pemeriksaan harapan', () => {
  const gagal: string[] = [];
  for (const s of PUSTAKA_SKENARIO) {
    if (s.langkah.length === 0) continue;
    const { hasil } = jalankanSkenario(s, 40);
    if (!hasil.lulus) {
      gagal.push(`${s.skenarioId}: ` +
        hasil.harapan.filter((x) => !x.tercapai).map((x) => x.catatan).join('; '));
    }
  }
  assert.deepEqual(gagal, []);
});

/**
 * REGRESI: bug alarm kebakaran palsu dari derau sensor.
 *
 * Node simulasi dulu mengirim suhu tiap tick (mengabaikan interval 10 s yang
 * dideklarasikannya), dan mesin deteksi menghitung laju dari dua titik ujung.
 * Derau 0,4 derajat C dalam 2 detik = 12 derajat C per menit, melewati ambang
 * kritis 8, dan memicu alarm kebakaran di ruangan yang sedang adem.
 *
 * Alarm palsu membunuh adopsi. Test ini yang menjaganya.
 */
test('REGRESI: derau sensor TANPA skenario tidak pernah memicu alarm', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  // 30 menit berjalan normal, tanpa skenario apa pun.
  for (let d = 0; d <= 1800; d += 1) h.tick(T0 + d * 1000);

  const temuan = h.deteksi.temuanAktif(UNIT);
  assert.deepEqual(temuan.map((t) => `${t.jenis}:${t.tingkat}:${t.ruangan}`), [],
    'tidak boleh ada temuan apa pun pada kondisi normal');

  const alarm = h.bus.cari({ unitId: UNIT, jenis: 'alert' });
  assert.deepEqual(alarm, [], 'tidak boleh ada alert apa pun');
  assert.deepEqual(h.mitigasiTercatat(), [], 'tidak boleh ada mitigasi apa pun');
});

test('REGRESI: node simulasi menghormati interval yang dideklarasikannya', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  for (let d = 0; d <= 100; d += 1) h.tick(T0 + d * 1000);

  const dev = `sim-${UNIT}-s-dapur-utama`;
  const gas = h.bus.cari({ deviceId: dev, metrik: 'gas_lpg_ppm', jenis: 'telemetry' });
  const suhu = h.bus.cari({ deviceId: dev, metrik: 'suhu_c', jenis: 'telemetry' });

  // Gas interval 2 s, suhu interval 10 s. Dalam 100 s: gas ~51, suhu ~11.
  assert.ok(gas.length >= 45 && gas.length <= 55, `gas: ${gas.length} sampel`);
  assert.ok(suhu.length >= 9 && suhu.length <= 13, `suhu: ${suhu.length} sampel`);
  assert.ok(gas.length > suhu.length * 3, 'gas harus jauh lebih sering dari suhu');
});

test('F032: laju suhu TIDAK dihitung sebelum jendela cukup panjang', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.skenario.mulai(ambil('kebakaran-laju-suhu'), UNIT, T0);
  // Hanya 15 detik: jendela belum mencapai 20 s minimum.
  for (let d = 0; d <= 15; d += 1) h.tick(T0 + d * 1000);
  assert.deepEqual(h.deteksi.temuanAktif(UNIT).filter((t) => t.jenis === 'kebakaran'), [],
    'kesimpulan laju tidak boleh diambil dari jendela pendek');
});
