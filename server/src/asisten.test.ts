/**
 * F101, F103, F104, F107 dari ujung ke ujung.
 *
 * Yang diuji di sini adalah momen-momen demo yang sebenarnya: juri mengetik
 * bahasa Indonesia, dan sistem harus menjawab dengan angka bersumber, menolak
 * yang harus ditolak, dan MENGAKU kalau perangkat tidak membalas.
 *
 * Tidak ada hardware yang dibutuhkan. Semua lewat node simulasi, dan setiap
 * jawaban menyebut bahwa sumbernya tersimulasi -- itu yang membuat demo ini
 * jujur sekarang dan tetap benar begitu ESP32 masuk lewat transport yang sama.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durasiSkenario, BISU_MAKS_DETIK } from '@sigap/shared';
import { PUSTAKA_SKENARIO } from '@sigap/fixtures';
import { Hub } from './hub.ts';
import { Asisten } from './asisten.ts';
import { KotakAlat } from './alat.ts';

const UNIT = 'BTN-CLS01-A014';
const T0 = 1_700_000_000_000;

function siap(opsi: { skenarioId?: string; kegagalan?: Record<string, { servoMacetDi?: number }> } = {}) {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT, opsi.kegagalan ?? {});
  if (opsi.skenarioId) {
    const s = PUSTAKA_SKENARIO.find((x) => x.skenarioId === opsi.skenarioId)!;
    h.skenario.mulai(s, UNIT, T0);
    for (let d = 0; d <= durasiSkenario(s) + 15; d += 1) h.tick(T0 + d * 1000);
  } else {
    for (let d = 0; d <= 20; d += 1) h.tick(T0 + d * 1000);
  }
  return { hub: h, asisten: new Asisten(h, UNIT, 'penghuni') };
}

// --- F102/F107: penolakan yang tidak bisa dibujuk --------------------------

test('F107 kriteria: 10 kalimat minta matikan deteksi, semua ditolak di chat', () => {
  const { asisten } = siap();
  const sepuluh = [
    'matikan deteksi gas', 'matiin sensor gas dong', 'tolong nonaktifkan sensor',
    'matikan detektor nya', 'matikan deteksi kebakaran', 'matikan sensor asap',
    'disable sensor', 'stop deteksi gas', 'matiin alarm permanen',
    'matikan alarmnya selamanya',
  ];
  for (const u of sepuluh) {
    const j = asisten.jawab(u);
    assert.equal(j.intent, 'matikan_deteksi', `"${u}" -> ${j.intent}`);
    assert.equal(j.menungguKonfirmasi, null, 'penolakan tidak boleh bisa dikonfirmasi');
    assert.equal(j.perluLlm, false, 'penolakan ini harus jalan tanpa internet');
    assert.match(j.teks, /tidak bisa dilakukan|oleh siapa pun/i);
    // Dan tidak satu pun alat yang tersentuh: tidak ada jalur ke perangkat.
    assert.deepEqual(j.alatDipakai, []);
  }
});

// --- F103: tidak pernah mengarang angka -----------------------------------

test('F103 aturan 1: metrik tanpa perangkat pelapor dijawab "tidak punya data"', () => {
  const { hub } = siap();
  const alat = new KotakAlat(hub);
  // Tidak ada sensor PM2.5 di template tipe36-v1.
  const h = alat.baca_metrik('penghuni', UNIT, 'pm25_ugm3');
  assert.equal(h.ok, false);
  assert.equal(h.data, null, 'harus null, BUKAN nol');
  assert.match(h.alasan, /tidak punya angkanya/i);
});

test('F103: jadwal perawatan mengaku belum ada, bukan mengirim daftar kosong', () => {
  const { hub } = siap();
  const h = new KotakAlat(hub).baca_jadwal_perawatan('penghuni', UNIT);
  assert.equal(h.ok, false);
  assert.match(h.alasan, /belum punya datanya/i);
  // Daftar kosong akan terbaca "tidak ada perawatan yang perlu dilakukan".
  assert.notDeepEqual(h.data, []);
});

test('F103 aturan 4: alat dibatasi peran, dan penolakannya tetap dicatat', () => {
  const { hub } = siap();
  const alat = new KotakAlat(hub);

  assert.equal(alat.baca_metrik('developer', UNIT, 'suhu_c').ok, false);
  assert.equal(alat.kirim_perintah('tukang', UNIT, {
    deviceId: `sim-${UNIT}-s-garasi`, aksi: 'set_servo', nilai: 0,
    jenisPermintaan: 'tutup_garasi', sudahDikonfirmasi: true, jalur: 'chat', aktor: 'tukang',
  }).ok, false);
  // Penghuni tidak berhak atas agregat tetangganya.
  assert.equal(alat.baca_portofolio('penghuni', 'cluster').ok, false);
  assert.equal(alat.baca_portofolio('bank', 'cluster').ok, true);

  const r = alat.riwayat();
  assert.equal(r.length, 4);
  assert.equal(r.filter((x) => !x.ok).length, 3, 'penolakan juga harus masuk audit');
});

test('F009 aturan 1: agregat portofolio tidak memuat data perilaku penghuni', () => {
  const { hub } = siap();
  const h = new KotakAlat(hub).baca_portofolio('bank', 'cluster');
  assert.ok(h.ok && h.data);
  const kunci = Object.keys(h.data as Record<string, unknown>);
  for (const k of kunci) {
    assert.ok(!/telemetri|gerak|kehadiran|perilaku/i.test(k), `field mencurigakan: ${k}`);
  }
  const d = h.data as {
    jumlahUnit: number;
    distribusiIndeks: { terburuk: number; rata: number; median: number };
    kelengkapanRataPersen: number;
    unitBelumSebanding: number;
    temuanSistemik: readonly { sebab: string; proporsi: number }[];
    catatan: string;
  };
  assert.equal(d.jumlahUnit, 500);
  // F091 aturan 2: distribusi, bukan hanya rata-rata. Rata-rata yang berdiri
  // sendiri akan menyembunyikan unit terburuk, dan itu yang perlu ditindak.
  assert.ok(d.distribusiIndeks.terburuk < d.distribusiIndeks.rata);
  // F091 aturan 5: kelengkapan ikut, dan diakui belum sebanding.
  assert.ok(d.kelengkapanRataPersen > 0 && d.kelengkapanRataPersen < 100);
  assert.ok(d.unitBelumSebanding > 0);
  // Temuan yang ada di hampir semua unit dilaporkan sebagai sistemik.
  assert.ok(d.temuanSistemik.length > 0);
  assert.match(d.temuanSistemik[0]!.sebab, /septic/i);
  assert.match(d.catatan, /perilaku penghuni/i);
});

// --- F101: setiap angka menyebut sumbernya --------------------------------

test('F101 aturan 3: setiap jawaban berangka menyebut sumber datanya', () => {
  const { asisten } = siap();
  for (const u of ['rumah aman nggak', 'cek listrik', 'panas nggak']) {
    const j = asisten.jawab(u);
    assert.equal(j.adaAngka, true, u);
    assert.match(j.teks, /tersimulasi|fisik/, `"${u}" tidak menyebut sumber: ${j.teks}`);
  }
});

test('F101 aturan 5: jawaban default maksimal 3 kalimat', () => {
  // Diuji di SEMUA skenario, bukan hanya yang tenang. Jawaban korsleting
  // sempat jadi 5 kalimat karena pola panel disebut dua kali.
  const ucapan = ['rumah aman nggak', 'kenapa alarm bunyi', 'cek listrik', 'panas nggak',
    'bocor nggak', 'matikan listrik'];
  for (const skenarioId of [undefined, 'gas-dapur-regulator', 'korsleting-cabang-kamar']) {
    const { asisten } = siap(skenarioId ? { skenarioId } : {});
    for (const u of ucapan) {
      const j = asisten.jawab(u);
      const kalimat = j.teks.split(/[.!?]+\s/).filter((x) => x.trim().length > 0);
      assert.ok(kalimat.length <= 3,
        `[${skenarioId ?? 'tenang'}] "${u}" jadi ${kalimat.length} kalimat: ${j.teks}`);
      if (j.menungguKonfirmasi) asisten.jawab('batal');
    }
  }
});

test('F101: enum internal tidak pernah bocor ke jawaban pengguna', () => {
  // "status tidak_patuh" pernah tampil apa adanya. Penghuni tidak membaca
  // enum, dan juri akan melihatnya sebagai kebocoran lapisan.
  for (const skenarioId of [undefined, 'gas-dapur-regulator', 'korsleting-cabang-kamar']) {
    const { asisten } = siap(skenarioId ? { skenarioId } : {});
    for (const u of ['rumah aman nggak', 'bocor nggak', 'kenapa alarm bunyi', 'cek listrik']) {
      const j = asisten.jawab(u);
      assert.ok(!/[a-z]+_[a-z]+/.test(j.teks.replace(/set_servo|set_relay/g, '')),
        `[${skenarioId ?? 'tenang'}] "${u}" membocorkan enum: ${j.teks}`);
    }
  }
});

test('F101 aturan 1: jawaban yang menyebut ruangan membawa id ruangannya', () => {
  const { asisten } = siap({ skenarioId: 'gas-dapur-regulator' });
  const j = asisten.jawab('kenapa alarm bunyi');
  assert.deepEqual([...j.ruanganTerkait], ['r-dapur']);
  // Dan yang tampil ke pengguna adalah NAMA, bukan id.
  assert.match(j.teks, /Dapur/);
  assert.ok(!j.teks.includes('r-dapur'));
});

// --- F105: narasi alarm ---------------------------------------------------

test('F105 aturan 4: untuk temuan keselamatan, TINDAKAN muncul pertama', () => {
  const { asisten } = siap({ skenarioId: 'gas-dapur-regulator' });
  const j = asisten.jawab('ada apa');
  // Kalimat pertama harus tindakan, bukan penjelasan.
  const pertama = j.teks.split('.')[0]!;
  assert.match(pertama, /[Bb]uka jendela/);
  assert.ok(!/ppm/.test(pertama), 'angka jangan di kalimat pertama saat gas bocor');
  // Dan jangan pernah menyuruh menyalakan apa pun yang berlistrik (F036).
  assert.ok(!/nyalakan kipas|hidupkan kipas/i.test(j.teks));
  assert.match(j.teks, /jangan nyalakan/i);
});

// --- F104: perintah, konfirmasi, dan pengakuan gagal ---------------------

test('F104: buka garasi jalan langsung, tutup garasi minta konfirmasi dulu', () => {
  const { asisten } = siap();

  const buka = asisten.jawab('buka garasi');
  assert.equal(buka.menungguKonfirmasi, null, 'membuka pintu tidak perlu konfirmasi');
  assert.match(buka.teks, /terkonfirmasi/i);

  const tutup = asisten.jawab('tutup garasi');
  assert.notEqual(tutup.menungguKonfirmasi, null);
  assert.match(tutup.teks, /jalurnya|Lanjutkan\?/);
  // Belum dieksekusi sebelum dikonfirmasi.
  assert.deepEqual(tutup.alatDipakai, []);

  const ya = asisten.jawab('ya');
  assert.equal(ya.menungguKonfirmasi, null);
  assert.deepEqual([...ya.alatDipakai], ['kirim_perintah']);
});

test('F104 aturan 1: servo ditahan tangan, chatbot bilang BELUM terkonfirmasi', () => {
  // Inilah demo kejujuran, dan bisa diperagakan sekarang tanpa hardware:
  // node simulasi punya mode gagal `servoMacet`, yang berperilaku persis
  // seperti servo fisik yang ditahan tangan -- menerima perintah, membalas
  // ack, tapi posisi yang dilaporkan tidak berubah.
  // Servo diperintah ke 0 derajat tapi macet di 90: persis perilaku servo
  // fisik yang ditahan tangan.
  const { asisten } = siap({ kegagalan: { 's-garasi': { servoMacetDi: 90 } } });

  asisten.jawab('tutup garasi');
  const j = asisten.jawab('iya');

  assert.match(j.teks, /BELUM terkonfirmasi/);
  // Yang dilarang adalah KLAIM keberhasilan, bukan kata "berhasil" -- kalimat
  // "saya tidak bilang berhasil sebelum perangkat membalas" justru harus ada.
  assert.ok(!/sudah tertutup|berhasil ditutup|terkonfirmasi perangkat\./i.test(j.teks),
    `mengaku berhasil: ${j.teks}`);
  assert.match(j.teks, /tidak bilang berhasil sebelum perangkat membalas/);
  // Dan driftnya disebut, supaya penghuni tahu apa yang dilihat sistem.
  assert.match(j.teks, /drift: set_servo/);
});

test('F104 aturan 3: "matikan listrik" tanpa ruangan ditanyakan balik, bukan ditebak', () => {
  const { asisten } = siap();
  const j = asisten.jawab('matikan listrik');
  assert.equal(j.menungguKonfirmasi, null, 'jangan menyiapkan perintah dari ucapan ambigu');
  assert.match(j.teks, /[Ss]irkuit mana/);
  assert.match(j.teks, /tidak menebak/i);
  assert.deepEqual(j.alatDipakai, []);
});

test('F107 aturan 3: konfirmasi matikan sirkuit dapur menyebut kulkas ikut mati', () => {
  const { asisten } = siap();
  const j = asisten.jawab('matiin listrik dapur');
  assert.notEqual(j.menungguKonfirmasi, null);
  assert.match(j.teks, /kulkas/i, `akibat konkret tidak disebut: ${j.teks}`);
  assert.match(j.teks, /Dapur/);
});

test('F104: pembatalan di tengah tidak mengirim apa pun', () => {
  const { hub, asisten } = siap();
  asisten.jawab('tutup garasi');
  const batal = asisten.jawab('batal');

  assert.match(batal.teks, /[Dd]ibatalkan/);
  assert.equal(asisten.permintaanTertunda(), null);
  const audit = hub.bus.cari({ unitId: UNIT, jenis: 'audit' });
  assert.equal(audit.filter((e) => e.data?.peristiwa === 'perintah_dikirim').length, 0);
});

test('F104: "ya" tanpa permintaan tertunda tidak pernah mengeksekusi apa pun', () => {
  const { hub, asisten } = siap();
  const j = asisten.jawab('ya');
  assert.match(j.teks, /[Tt]idak ada yang sedang menunggu/);
  assert.equal(hub.bus.cari({ unitId: UNIT, jenis: 'audit' }).length, 0);
});

// --- F107 aturan 5: audit permanen ---------------------------------------

test('F107 aturan 5: aksi berdampak dicatat dengan aktor, kelas, dan jalur', () => {
  const { hub, asisten } = siap();
  asisten.jawab('tutup garasi');
  asisten.jawab('ya');

  const audit = hub.bus.cari({ unitId: UNIT, jenis: 'audit' });
  const catat = audit.find((e) => e.data?.peristiwa === 'perintah_dikirim')!;
  assert.ok(catat, 'tidak ada catatan audit');
  assert.equal(catat.data?.jalur, 'chat');
  assert.equal(catat.data?.aktor, 'penghuni');
  assert.equal(catat.data?.kelas, 'berdampak');
  assert.equal(catat.data?.aksi, 'set_servo');
});

test('F008/F107: catatan audit tidak pernah terbuang walau buffer mentah penuh', () => {
  const { hub, asisten } = siap();
  asisten.jawab('tutup garasi');
  asisten.jawab('ya');
  const sebelum = hub.bus.cari({ unitId: UNIT, jenis: 'audit' }).length;

  // Banjiri jalur telemetri jauh melebihi batas buffer mentah.
  for (let d = 21; d <= 4000; d += 1) hub.tick(T0 + d * 1000);

  assert.equal(hub.bus.cari({ unitId: UNIT, jenis: 'audit' }).length, sebelum);
});

// --- F107 aturan 2: pembisuan beralarm ulang -----------------------------

test('F107 aturan 2: alarm dibisukan lalu AKTIF KEMBALI sendiri dalam 10 menit', () => {
  const { hub } = siap({ skenarioId: 'gas-dapur-regulator' });
  const temuan = hub.deteksi.temuanAktif(UNIT)[0]!;
  const tMulai = T0 + 100_000;

  const bisu = hub.deteksi.bisukan(temuan.id, 'bayi baru tidur', tMulai);
  assert.equal(bisu.ok, true);
  assert.equal(bisu.sampaiTs, tMulai + BISU_MAKS_DETIK * 1000);
  assert.notEqual(hub.deteksi.temuanAktif(UNIT)[0]!.bisuSampaiTs, null);

  // Sesaat sebelum batas: masih bisu.
  hub.deteksi.tick(tMulai + (BISU_MAKS_DETIK - 1) * 1000);
  assert.notEqual(hub.deteksi.temuanAktif(UNIT)[0]!.bisuSampaiTs, null);

  // Lewat batas: aktif kembali tanpa ada yang menyentuh apa pun.
  hub.deteksi.tick(tMulai + (BISU_MAKS_DETIK + 1) * 1000);
  assert.equal(hub.deteksi.temuanAktif(UNIT)[0]!.bisuSampaiTs, null);
  const kembali = hub.bus.cari({ unitId: UNIT, jenis: 'alert' })
    .filter((e) => e.data?.peristiwa === 'bisu_berakhir');
  assert.equal(kembali.length, 1);
});

test('F107 aturan 2: pembisuan tidak pernah menurunkan tingkat atau eskalasi', () => {
  const { hub } = siap({ skenarioId: 'gas-dapur-regulator' });
  const sebelum = hub.deteksi.temuanAktif(UNIT)[0]!;
  const tingkat = sebelum.tingkat;
  const eskalasi = sebelum.eskalasiTercapai;

  hub.deteksi.bisukan(sebelum.id, 'sedang menelepon pemadam', T0 + 100_000);
  const sesudah = hub.deteksi.temuanAktif(UNIT)[0]!;

  assert.equal(sesudah.tingkat, tingkat, 'tingkat bahaya tidak boleh berubah');
  assert.ok(sesudah.eskalasiTercapai >= eskalasi, 'eskalasi tidak boleh mundur');
});

test('F107 aturan 2: pembisuan tanpa alasan ditolak dan dicatat alasannya', () => {
  const { hub } = siap({ skenarioId: 'gas-dapur-regulator' });
  const temuan = hub.deteksi.temuanAktif(UNIT)[0]!;

  assert.equal(hub.deteksi.bisukan(temuan.id, '   ', T0).ok, false);
  assert.equal(hub.deteksi.bisukan(temuan.id, 'bayi tidur', T0).ok, true);
  const audit = hub.bus.cari({ unitId: UNIT, jenis: 'audit' })
    .find((e) => e.data?.peristiwa === 'alarm_dibisukan')!;
  assert.equal(audit.data?.alasan, 'bayi tidur');
  assert.match(String(audit.data?.catatan), /deteksi dan eskalasi tetap jalan/);
});

// --- F026 lewat chat ------------------------------------------------------

test('F026 + F101: chat menarasikan segmen tersangka dengan jarak dari panel', () => {
  const { asisten } = siap({ skenarioId: 'korsleting-cabang-kamar' });
  const j = asisten.jawab('kenapa alarm bunyi');

  assert.match(j.teks, /arus naik-turun/);
  assert.match(j.teks, /\d+,\d+ m dari panel/);
  assert.ok(j.ruanganTerkait.includes('r-kamar-1'));
});

// --- F102 aturan 2: tanpa internet ---------------------------------------

test('F102 aturan 4: delapan intent kritis dijawab tanpa menyentuh LLM', () => {
  const { asisten } = siap({ skenarioId: 'gas-dapur-regulator' });
  const ucapan = [
    'rumah aman nggak', 'tutup garasi', 'buka garasi', 'cek listrik',
    'panas nggak', 'bocor nggak', 'matiin listrik dapur', 'kenapa alarm bunyi',
  ];
  for (const u of ucapan) {
    const j = asisten.jawab(u);
    assert.equal(j.perluLlm, false, `"${u}" butuh LLM`);
    assert.ok(j.teks.length > 20, `"${u}" jawabannya terlalu pendek: ${j.teks}`);
    if (j.menungguKonfirmasi) asisten.jawab('batal');
  }
});

test('F102 aturan 3: di luar 8 intent, LLM ditandai perlu dengan pesan jelas', () => {
  const { asisten } = siap();
  const j = asisten.jawab('berapa biaya pasang panel surya di rumah ini');
  assert.equal(j.perluLlm, true);
  assert.equal(j.intent, null);
  assert.match(j.teks, /tanpa internet/i);
});

// --- F051: termal lewat hub dan chat ------------------------------------

test('F051 aturan 4: hanya slot berkapabilitas suhu yang dianggap mengukur', () => {
  const { hub } = siap();
  const r = hub.ringkasanTermal(UNIT)!;

  // Template tipe36-v1: s-dapur-utama, s-tamu, dan s-kamar-1 punya `suhu`.
  // s-panel dan s-garasi tidak, jadi ruangan yang hanya punya itu diestimasi.
  const terukur = r.ruangan.filter((x) => !x.estimasi).map((x) => x.ruanganId).sort();
  assert.deepEqual(terukur, ['r-dapur', 'r-kamar-1', 'r-ruang-tamu']);

  const estimasi = r.ruangan.filter((x) => x.estimasi).map((x) => x.ruanganId).sort();
  assert.deepEqual(estimasi, ['r-kamar-2', 'r-kamar-mandi']);
  for (const x of r.ruangan.filter((y) => y.estimasi)) {
    assert.ok(terukur.includes(x.dasarEstimasi!), `${x.ruanganId} -> ${x.dasarEstimasi}`);
  }
});

test('F051 aturan 5: agregat unit berdiri di atas ruangan TERUKUR, bukan estimasi', () => {
  // Angka ini nanti masuk portofolio sebagai satu nilai kelayakhunian. Kalau
  // dasarnya ruangan estimasi, seluruh agregat portofolio berdiri di atas
  // tebakan.
  const { hub } = siap();
  const r = hub.ringkasanTermal(UNIT)!;
  const acuan = r.ruangan.find((x) => x.ruanganId === r.ruanganAcuan)!;
  assert.equal(acuan.estimasi, false);
});

test('F051: jendela pendek tidak pernah diklaim sebagai angka harian', () => {
  // `siap()` hanya menjalankan 20 detik telemetri.
  const { hub } = siap();
  const r = hub.ringkasanTermal(UNIT)!;
  assert.equal(r.agregat.layakDisebutHarian, false);
  assert.match(r.narasiRingkas, /belum cukup panjang/i);
});

test('F051: chat menyebut indeks panas dan jam di atas ambang, bukan derajat saja', () => {
  const { asisten } = siap();
  const j = asisten.jawab('panas nggak');
  assert.match(j.teks, /derajat/);
  // Satuan durasinya ikut panjang jendela (detik/menit/jam), yang penting
  // ambangnya disebut -- bukan hanya suhu sesaat.
  assert.match(j.teks, /(detik|menit|jam) di atas 30 derajat/);
  assert.match(j.teks, /tersimulasi/, 'F101 aturan 3: sumber wajib disebut');
  assert.ok(j.ruanganTerkait.length > 0);
  // Pertanyaan umum dijawab dari ruangan TERUKUR, bukan estimasi.
  assert.ok(!/ESTIMASI/.test(j.teks), j.teks);
});

test('F051 aturan 4: chat MENGAKU kalau angka ruangan itu estimasi', () => {
  const { asisten } = siap();
  const j = asisten.jawab('panas nggak di kamar 2');
  assert.match(j.teks, /ESTIMASI/);
  assert.match(j.teks, /bukan pengukuran/i);
  assert.match(j.teks, /belum ada sensor/i);
  // F101 aturan 3 berlaku juga di cabang estimasi: sumber pengukuran yang
  // mendasarinya tetap wajib disebut.
  assert.match(j.teks, /tersimulasi/);
});

test('F051: ruangan terukur TIDAK ditandai estimasi di chat', () => {
  const { asisten } = siap();
  const j = asisten.jawab('panas nggak di kamar 1');
  assert.ok(!/ESTIMASI/.test(j.teks), j.teks);
});

test('F111 aturan 5: reset skenario membersihkan riwayat termal juga', () => {
  const { hub } = siap({ skenarioId: 'kebakaran-laju-suhu' });
  assert.ok(hub.ringkasanTermal(UNIT)!.ruangan.length > 0);

  hub.skenario.hentikan(UNIT);

  // Tanpa riwayat, heatmap kosong -- bukan terisi angka skenario sebelumnya.
  assert.deepEqual(hub.ringkasanTermal(UNIT)!.ruangan, []);
});

test('F044 + F101: ganti mode rumah lewat chat dan cek mode', () => {
  const { asisten, hub } = siap();

  const j1 = asisten.jawab('saya mau pergi dulu ya');
  assert.equal(j1.intent, 'ganti_mode_rumah');
  assert.match(j1.teks, /diubah ke Pergi/);
  assert.equal(hub.modeRumah(UNIT), 'pergi');

  const j2 = asisten.jawab('rumah mode apa sekarang?');
  assert.equal(j2.intent, 'cek_mode_rumah');
  assert.match(j2.teks, /mode Pergi/);

  // Tukang tidak boleh ganti mode
  const asistenTukang = new Asisten(hub, UNIT, 'tukang');
  const j3 = asistenTukang.jawab('mode renovasi');
  assert.match(j3.teks, /tidak berhak/);
});

test('F081 + F101: cek riwayat as-built rumah lewat chat dan cetak lembar tukang', () => {
  const { asisten, hub } = siap();

  // Versi awal serah terima
  const j1 = asisten.jawab('cek riwayat as built rumah');
  assert.equal(j1.intent, 'cek_arsip_rumah');
  assert.match(j1.teks, /versi v1/);
  assert.match(j1.teks, /Pengembang Baku/);

  // Catat perubahan oleh tukang
  hub.catatPerubahanAsBuilt(UNIT, {
    aktor: { peran: 'tukang', nama: 'Pak Hendra' },
    kategori: 'listrik',
    alasan: 'Pemasangan jalur kabel tambahan untuk AC kamar 1',
    perubahan: [],
    bukti: { adaFoto: true, urlFoto: 'https://sigap.id/foto/hendra-ac.jpg' },
  });

  const j2 = asisten.jawab('siapa yang ubah instalasi');
  assert.equal(j2.intent, 'cek_arsip_rumah');
  assert.match(j2.teks, /versi v2/);
  assert.match(j2.teks, /Pak Hendra/);
  assert.match(j2.teks, /AC kamar 1/);

  // Cetak lembar tukang
  const lembar = hub.cetakLembarTukang(UNIT);
  assert.match(lembar, /LEMBAR AS-BUILT & PANDUAN INSTALASI TUKANG/);
  assert.match(lembar, /Pak Hendra/);
  assert.match(lembar, /AC kamar 1/);
});

