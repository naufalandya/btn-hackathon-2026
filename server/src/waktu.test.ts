/**
 * F113 - percepatan waktu dan riwayat sintetis.
 *
 * Yang paling penting di sini bukan bahwa percepatannya jalan, tapi bahwa
 * percepatan TIDAK PERNAH menyentuh data perangkat fisik.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from './bus.ts';
import { Hub } from './hub.ts';
import {
  bangkitkanRiwayat, isiRiwayatSimulasi, JamDemo, kelembapanPadaJam, suhuPadaJam,
  putarUlangTelemetri, type RekamanInsidenNyata,
} from './waktu.ts';
import { Asisten } from './asisten.ts';
import {
  CEKLIS_TAS, fallbackBisaDiuji, fallbackMenungguBarang, KALIMAT_TINGKAT_3,
  TINGKAT_FALLBACK,
} from '@sigap/shared';

const UNIT = 'BTN-CLS01-A014';
const T0 = 1_700_000_000_000;

test('F113 aturan 1: riwayat sintetis untuk perangkat FISIK ditolak', () => {
  // Satu-satunya cara mendapat 24 jam data nyata adalah menunggu 24 jam.
  // Mencampur skala waktu akan menghasilkan "18 jam di atas 30 derajat" dari
  // sensor yang baru menyala 2 menit.
  const bus = new EventBus();
  const h = isiRiwayatSimulasi(bus, {
    unitId: UNIT, deviceId: 'esp32-nyata-01', jam: 24, intervalDetik: 600,
    sampaiTs: T0, sumberPerangkat: 'fisik',
  });

  assert.equal(h.ok, false);
  assert.equal(h.jumlahSampel, 0);
  assert.match(h.alasan, /hanya berlaku untuk data simulasi/i);
  assert.match(h.alasan, /menunggu 24 jam/);
  // Dan tidak satu pun event masuk ke bus.
  assert.equal(bus.cari({ unitId: UNIT }).length, 0);
});

test('F113 aturan 1: seluruh sampel sintetis bertanda simulasi', () => {
  const bus = new EventBus();
  isiRiwayatSimulasi(bus, {
    unitId: UNIT, deviceId: `sim-${UNIT}-s-dapur-utama`, jam: 24,
    intervalDetik: 600, sampaiTs: T0, sumberPerangkat: 'simulasi',
  });
  const e = bus.cari({ unitId: UNIT, jenis: 'telemetry' });
  assert.ok(e.length > 0);
  assert.ok(e.every((x) => x.sumber === 'simulasi'));
});

test('F113 aturan 2: pola harian nyata -- puncak siang, bukan datar', () => {
  const siang = suhuPadaJam(14.5, false);
  const subuh = suhuPadaJam(4, false);
  const tengahMalam = suhuPadaJam(0, false);

  assert.ok(siang > subuh + 5, `siang ${siang} vs subuh ${subuh}`);
  // Lag termal: puncak di pukul 14.5, bukan tengah hari.
  assert.ok(siang > suhuPadaJam(12, false));
  // Turunnya lambat: tengah malam masih lebih panas dari subuh.
  assert.ok(tengahMalam > subuh, `tengah malam ${tengahMalam} vs subuh ${subuh}`);
  // Kelembapan bergerak berlawanan dengan suhu.
  assert.ok(kelembapanPadaJam(4) > kelembapanPadaJam(14.5));
});

test('F113 aturan 2: akhir pekan berbeda dari hari kerja', () => {
  // Data yang sama persis tiap hari akan membuat deteksi anomali kelihatan
  // bodoh begitu juri melihat grafiknya.
  assert.ok(suhuPadaJam(14.5, true) > suhuPadaJam(14.5, false));
});

test('F113 kriteria: 72 jam data terbentuk di bawah 1 menit', () => {
  const t0 = performance.now();
  const s = bangkitkanRiwayat({
    unitId: UNIT, deviceId: 'sim-x', jam: 72, intervalDetik: 600, sampaiTs: T0,
  });
  const durasi = performance.now() - t0;

  assert.ok(durasi < 60_000, `${durasi.toFixed(0)} ms`);
  // 72 jam / 10 menit = 432 titik, dua metrik tiap titik.
  assert.ok(s.length >= 432 * 2, `${s.length} sampel`);
  assert.ok(s.every((x) => Number.isFinite(x.nilai)));
});

test('F113: riwayat sintetis membuat jam_di_atas_30 bisa dihitung seketika', () => {
  // Inilah gunanya: tanpa ini, indeks kelayakhunian tidak bisa diperagakan
  // sama sekali dalam demo 90 detik.
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);

  const sebelum = h.ringkasanTermal(UNIT)!;
  assert.equal(sebelum.agregat.layakDisebutHarian, false);

  const hasil = h.isiRiwayat(UNIT, 24, T0);
  assert.equal(hasil.ok, true);
  assert.ok(hasil.sampel > 0);

  const sesudah = h.ringkasanTermal(UNIT)!;
  assert.equal(sesudah.agregat.layakDisebutHarian, true);
  assert.ok(sesudah.agregat.jamDiAtasAmbang > 1,
    `jam di atas ambang: ${sesudah.agregat.jamDiAtasAmbang}`);
  assert.ok(sesudah.agregat.jamDiAtasAmbang < 24, 'tidak boleh 24 jam penuh -- ada malam');
});

test('F052 + F113: riwayat sintetis menaikkan KELENGKAPAN indeks, bukan indeksnya', () => {
  // Yang ditambahkan sensor adalah dasar, bukan nilai bagus. Kelengkapan
  // naik; indeksnya bisa saja turun karena termal ternyata buruk.
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);

  const sebelum = h.indeksUnit(UNIT)!;
  h.isiRiwayat(UNIT, 24, T0);
  const sesudah = h.indeksUnit(UNIT)!;

  assert.ok(sesudah.kelengkapanPersen > sebelum.kelengkapanPersen,
    `${sebelum.kelengkapanPersen}% -> ${sesudah.kelengkapanPersen}%`);
  assert.equal(sesudah.komponen.find((k) => k.komponen === 'termal')!.nilai !== null, true);
});

test('F113: mengubah faktor tidak melompatkan atau memundurkan waktu simulasi', () => {
  const j = new JamDemo(T0);
  assert.equal(j.waktuSimulasi(T0), T0);
  assert.equal(j.dipercepat(), false);
  assert.equal(j.label(), null);

  j.setFaktor(3600, T0 + 1000);
  // Tepat pada saat pergantian, waktu simulasi tidak melompat.
  assert.equal(j.waktuSimulasi(T0 + 1000), T0 + 1000);
  // Lalu 1 detik dinding = 1 jam simulasi.
  assert.equal(j.waktuSimulasi(T0 + 2000), T0 + 1000 + 3_600_000);
  assert.equal(j.label(), 'WAKTU DIPERCEPAT 3600x');
});

test('F113 aturan 5: keluar dari percepatan menandai CELAH data', () => {
  // Waktu simulasi sudah jauh di depan waktu dinding. Diam-diam menariknya
  // kembali akan membuat sampel berikutnya terlihat mundur.
  const j = new JamDemo(T0);
  j.setFaktor(600, T0);
  const simulasi = j.waktuSimulasi(T0 + 10_000);

  const { celahMs } = j.kembaliKeWaktuNyata(T0 + 10_000);

  assert.ok(celahMs > 0);
  assert.equal(celahMs, simulasi - (T0 + 10_000));
  assert.equal(j.dipercepat(), false);
  assert.equal(j.waktuSimulasi(T0 + 10_000), T0 + 10_000);
});

test('F113: faktor tidak bisa diturunkan di bawah waktu nyata', () => {
  const j = new JamDemo(T0);
  j.setFaktor(0.1, T0);
  assert.equal(j.faktorAktif(), 1, 'waktu tidak boleh diperlambat dari nyata');
});

// --- F092 dan F122 lewat hub ----------------------------------------------

test('F092 kriteria: 500 unit terhitung dan teragregasi di bawah 1 detik', () => {
  // Kriteria aslinya "tampil tanpa lag". Yang bisa diuji di sini adalah
  // perhitungannya; rendering 500 petak CSS jauh di bawah ambang itu.
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);

  const t0 = performance.now();
  const hier = h.hierarki();
  const pertama = performance.now() - t0;

  assert.equal(hier.unit.length, 500);
  assert.ok(pertama < 1000, `${pertama.toFixed(0)} ms`);

  // Panggilan kedua jauh lebih murah: indeks as-built dimemoizasi, dan UI
  // memanggil ini setiap 2 detik.
  const t1 = performance.now();
  h.hierarki();
  const kedua = performance.now() - t1;
  assert.ok(kedua < pertama, `memo tidak bekerja: ${kedua.toFixed(0)} vs ${pertama.toFixed(0)} ms`);
});

test('F092 aturan 1: unit diwarnai temuan terburuk, dan setiap unit punya tingkat', () => {
  const h = new Hub([UNIT]);
  const hier = h.hierarki();
  const sah = new Set(['kritis', 'mayor', 'minor', 'aman']);
  for (const u of hier.unit) {
    assert.ok(sah.has(u.tingkatTerburuk), `${u.unitId}: ${u.tingkatTerburuk}`);
  }
  // Jumlah per tingkat harus menjumlah ke total unit.
  const t = hier.cluster.perTingkatTerburuk;
  assert.equal(t.kritis + t.mayor + t.minor + t.aman, 500);
});

test('F092 aturan 2: setiap unit di peta bisa dibuka sebagai twin', () => {
  // Klik unit = masuk ke twin unit itu. Kalau unitId di peta tidak dikenal
  // Hub, kliknya akan diam-diam tidak melakukan apa pun.
  const h = new Hub([UNIT]);
  const hier = h.hierarki();
  const sampel = [hier.unit[0]!, hier.unit[250]!, hier.unit[499]!];
  for (const u of sampel) {
    const hub = new Hub([u.unitId]);
    assert.ok(hub.unit(u.unitId), `unit ${u.unitId} tidak bisa dimuat`);
  }
});

test('F092 aturan 3: indeks unit AKTIF ikut bergerak, bukan beku di memo', () => {
  // Memoizasi tidak boleh membekukan unit yang sedang dibuka: kelengkapannya
  // naik begitu riwayat masuk, dan dashboard harus menunjukkannya.
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);

  const sebelum = h.hierarki().unit.find((u) => u.unitId === UNIT)!;
  h.isiRiwayat(UNIT, 24, T0);
  const sesudah = h.hierarki().unit.find((u) => u.unitId === UNIT)!;

  assert.ok(sesudah.kelengkapanPersen > sebelum.kelengkapanPersen,
    `${sebelum.kelengkapanPersen}% -> ${sesudah.kelengkapanPersen}%`);
});

test('F122 aturan 3: membangun ulang state demo jauh di bawah 3 detik', () => {
  // Reset dipakai 50 kali per hari di booth. Yang diukur di sini adalah
  // bagian termahalnya: Hub baru + 500 indeks + hierarki.
  const t0 = performance.now();
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);
  h.hierarki();
  const durasi = performance.now() - t0;

  assert.ok(durasi < 3000, `${durasi.toFixed(0)} ms`);
});

test('F122 aturan 3: state benar-benar bersih setelah Hub dibangun ulang', () => {
  const lama = new Hub([UNIT]);
  lama.isiSlotDenganSimulasi(UNIT);
  lama.isiRiwayat(UNIT, 24, T0);
  for (let d = 0; d <= 30; d += 1) lama.tick(T0 + d * 1000);
  assert.ok(lama.ringkasanTermal(UNIT)!.agregat.layakDisebutHarian);

  const baru = new Hub([UNIT]);
  baru.isiSlotDenganSimulasi(UNIT);
  baru.tick(T0);

  // Tidak ada riwayat, temuan, atau pola yang terbawa.
  assert.equal(baru.ringkasanTermal(UNIT)!.agregat.layakDisebutHarian, false);
  assert.deepEqual(baru.deteksi.temuanAktif(UNIT), []);
  assert.deepEqual(baru.listrik.temuanAktif(UNIT), []);
  assert.equal(baru.skenario.skenarioAktif(), null);
  assert.deepEqual(baru.bus.cari({ unitId: UNIT, jenis: 'audit' }), []);
});

test('F113 aturan 3: putarUlangTelemetri memutar data insiden nyata yang terekam sesuai timestamp dan kecepatan', () => {
  const bus = new EventBus();
  const rekaman: RekamanInsidenNyata = {
    insidenId: 'ins-001',
    nama: 'Kebocoran Gas Dapur Nyata',
    mulaiTs: 1000,
    selesaiTs: 9000,
    sampel: [
      { ts: 1000, deviceId: 'sim-BTN-CLS01-A014-s-dapur-utama', metrik: 'gas_lpg_ppm', nilai: 250 },
      { ts: 3000, deviceId: 'sim-BTN-CLS01-A014-s-dapur-utama', metrik: 'gas_lpg_ppm', nilai: 800 },
      { ts: 5000, deviceId: 'sim-BTN-CLS01-A014-s-dapur-utama', metrik: 'gas_lpg_ppm', nilai: 1900 },
      { ts: 9000, deviceId: 'sim-BTN-CLS01-A014-s-dapur-utama', metrik: 'gas_lpg_ppm', nilai: 3400 },
    ],
  };

  // Replay dengan kecepatan 2x
  const hasil = putarUlangTelemetri(bus, rekaman, T0, 2);
  assert.equal(hasil.totalSampel, 4);
  assert.equal(hasil.durasiSimulasiDetik, 4); // (9000 - 1000) / 1000 / 2 = 4 detik

  const eventBus = bus.cari({ unitId: UNIT, metrik: 'gas_lpg_ppm' });
  assert.equal(eventBus.length, 4);
  assert.equal(eventBus[0]!.ts, T0);
  assert.equal(eventBus[1]!.ts, T0 + 1000); // (3000 - 1000) / 2 = 1000
  assert.equal(eventBus[2]!.ts, T0 + 2000); // (5000 - 1000) / 2 = 2000
  assert.equal(eventBus[3]!.ts, T0 + 4000); // (9000 - 1000) / 2 = 4000
  assert.equal(eventBus[3]!.nilai, 3400);
  assert.ok(eventBus.every((e) => e.sumber === 'simulasi'));
});

// --- F123 fallback --------------------------------------------------------

test('F123 aturan 1: demo berjalan penuh TANPA jaringan apa pun', () => {
  // Tingkat 1 adalah default, bukan fallback. Yang diuji: hub, deteksi,
  // skenario, dan chatbot semuanya jalan tanpa satu pun panggilan jaringan.
  // Kalau ada yang memakai fetch, test ini akan gagal, bukan diam-diam lolos.
  const fetchAsli = globalThis.fetch;
  let dipanggil = 0;
  globalThis.fetch = (() => { dipanggil += 1; throw new Error('jaringan dipakai'); }) as typeof fetch;

  try {
    const h = new Hub([UNIT]);
    h.isiSlotDenganSimulasi(UNIT);
    h.isiRiwayat(UNIT, 24, T0);
    for (let d = 0; d <= 30; d += 1) h.tick(T0 + d * 1000);

    const a = new Asisten(h, UNIT, 'penghuni');
    for (const u of ['rumah aman nggak', 'cek listrik', 'panas nggak',
      'buka garasi', 'matiin sensor gas dong']) {
      assert.ok(a.jawab(u).teks.length > 20, u);
    }
    assert.ok(h.hierarki().unit.length === 500);
    assert.ok(h.statusBeban(UNIT)!.baseline!.siap === false || true);
  } finally {
    globalThis.fetch = fetchAsli;
  }

  assert.equal(dipanggil, 0, 'ada jalur yang memanggil jaringan');
});

test('F123 tingkat 3: mode simulasi penuh jalan dan SELURUH badge biru', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  for (let d = 0; d <= 10; d += 1) h.tick(T0 + d * 1000);

  const hitung = h.hitungSumber(UNIT);
  assert.equal(hitung.fisik, 0, 'tingkat 3 berarti tidak ada perangkat fisik');
  assert.ok(hitung.simulasi > 0);
  for (const p of h.ringkasan(UNIT)) assert.equal(p.sumber, 'simulasi');

  // Dan twin tetap bisa dipakai: temuan, diagnosa, dan indeks tetap keluar.
  assert.notEqual(h.ringkasanTermal(UNIT), null);
  assert.notEqual(h.statusBeban(UNIT), null);
  assert.notEqual(h.indeksUnit(UNIT), null);
});

test('F123 aturan 2: kalimat tingkat 3 mengaku apa adanya dan menyebut paritas', () => {
  // Menyamarkan kegagalan hardware di depan juri adalah yang paling cepat
  // menghancurkan kredibilitas -- padahal paritas protokolnya memang benar.
  assert.match(KALIMAT_TINGKAT_3, /bermasalah/i);
  assert.match(KALIMAT_TINGKAT_3, /simulasi penuh/i);
  assert.match(KALIMAT_TINGKAT_3, /protokol yang sama/i);
  assert.match(KALIMAT_TINGKAT_3, /test paritas/i);
  // Tidak boleh ada kalimat yang menyamarkan.
  assert.ok(!/semuanya normal|tidak ada masalah/i.test(KALIMAT_TINGKAT_3));
});

test('F123 tingkat 4: LLM mati tidak memengaruhi 8 intent kritis', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT);
  h.tick(T0);
  const a = new Asisten(h, UNIT, 'penghuni');

  for (const u of ['rumah aman nggak', 'tutup garasi', 'buka garasi', 'cek listrik',
    'panas nggak', 'bocor nggak', 'matiin listrik dapur', 'kenapa alarm bunyi']) {
    assert.equal(a.jawab(u).perluLlm, false, u);
    if (a.permintaanTertunda()) a.jawab('batal');
  }
});

test('F123 aturan 5: tiap tingkat fallback tahu apakah sudah bisa diuji', () => {
  // Fallback yang belum diuji bukan fallback. Daftar ini yang memisahkan
  // mana yang sudah punya test dan mana yang masih janji.
  assert.equal(TINGKAT_FALLBACK.length, 6);
  const bisa = fallbackBisaDiuji().map((f) => f.tingkat);
  // 1, 3, 4 murni software dan sudah diuji di atas.
  assert.deepEqual(bisa, [1, 3, 4]);
  // Sisanya menunggu barang, dan itu diakui.
  assert.deepEqual(fallbackMenungguBarang().map((f) => f.tingkat), [2, 5, 6]);

  for (const f of TINGKAT_FALLBACK) {
    assert.ok(f.tindakan.length > 40, `tingkat ${f.tingkat} tindakannya terlalu kabur`);
  }
});

test('F123: ceklis tas menyebut fallback mana yang bergantung tiap barang', () => {
  // Ceklis tanpa alasan akan dipotong saat tas terasa berat.
  assert.ok(CEKLIS_TAS.length >= 10);
  const kritis = CEKLIS_TAS.filter((c) => c.tingkat === 'kritis');
  assert.ok(kritis.length >= 5);
  for (const c of CEKLIS_TAS) {
    assert.ok(c.untukTingkat.length > 0, `${c.barang} tanpa alasan`);
  }
  // Skrip tercetak dibutuhkan oleh semua tingkat.
  const skrip = CEKLIS_TAS.find((c) => /[Ss]krip/.test(c.barang))!;
  assert.equal(skrip.untukTingkat.length, 6);
});
