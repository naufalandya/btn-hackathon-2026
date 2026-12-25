/**
 * F102 kamus intent lokal dan F107 pagar keamanan.
 *
 * Yang diuji di sini adalah hal-hal yang akan terjadi di booth: orang bicara
 * tidak formal, salah ketik, membatalkan di tengah, dan ada yang mencoba
 * mematikan deteksi gas dengan sepuluh kalimat berbeda.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUSTAKA_SKENARIO, TIPE36_V1 } from '@sigap/fixtures';
import {
  cocokkanIntent, INTENT_DEMO_KRITIS, normalkan, SARAN_PERTANYAAN, variasiPerIntent,
} from './intent.ts';
import {
  BISU_MAKS_DETIK, KELAS_AKSI, kalimatKonfirmasi, klasifikasi, periksaPagar,
  type JenisPermintaan, type Peran,
} from './pagar.ts';
import { aksiUntukKode, HOTKEY_DEMO, skripDemo } from './hotkey.ts';

const NAMA_RUANGAN = new Map(TIPE36_V1.ruangan.map((r) => [r.id, r.nama]));
const sirkuit = (id: string) => TIPE36_V1.sirkuitBaku.find((c) => c.id === id)!;

// --- F102 -----------------------------------------------------------------

test('F102 kriteria: 8 intent kritis punya minimal 5 variasi ucapan', () => {
  const variasi = variasiPerIntent();
  for (const i of INTENT_DEMO_KRITIS) {
    const n = variasi.get(i) ?? 0;
    assert.ok(n >= 5, `${i} hanya punya ${n} variasi`);
  }
});

test('F102 aturan 1: bentuk informal dikenali, bukan hanya bahasa baku', () => {
  const kasus: ReadonlyArray<[string, string]> = [
    ['rumah aman nggak', 'status_keselamatan'],
    ['aman gak sih rumahnya', 'status_keselamatan'],
    ['tutupin garasi dong', 'tutup_garasi'],
    ['bukain pintu garasi', 'buka_garasi'],
    ['matiin listrik dapur', 'matikan_sirkuit'],
    ['panas nggak di kamar', 'cek_suhu'],
    ['bocor gak kira kira', 'cek_kebocoran'],
    ['kok bunyi ya', 'jelaskan_alarm'],
    ['listrik gimana', 'cek_listrik'],
  ];
  for (const [ucapan, harap] of kasus) {
    const h = cocokkanIntent(ucapan);
    assert.equal(h.intent, harap, `"${ucapan}" -> ${h.intent}`);
  }
});

test('F102 aturan 2: intent lokal yang cocok TIDAK PERNAH memanggil LLM', () => {
  // Ini aturan yang menyelamatkan demo saat WiFi venue mati.
  for (const u of SARAN_PERTANYAAN) {
    const h = cocokkanIntent(u);
    assert.notEqual(h.intent, null, `saran "${u}" tidak dikenali kamus sendiri`);
    assert.equal(h.perluLlm, false);
  }
  // Dan sebaliknya: yang di luar kamus memang diteruskan.
  const luar = cocokkanIntent('berapa biaya pasang panel surya di rumah ini');
  assert.equal(luar.intent, null);
  assert.equal(luar.perluLlm, true);
});

test('F102: setiap saran pertanyaan bawaan harus dikenali lokal', () => {
  // Kalau saran yang kita sodorkan sendiri malah jatuh ke LLM, demo akan
  // gagal justru pada kalimat yang kita suruh orang coba.
  assert.ok(SARAN_PERTANYAAN.length >= 4, 'F101 aturan 4: saran harus ada');
  for (const u of SARAN_PERTANYAAN) assert.equal(cocokkanIntent(u).perluLlm, false, u);
});

test('F102: "jangan matikan listrik" BUKAN perintah memutus daya', () => {
  // Tanpa penjaga pembatal, ini terbaca persis kebalikan maksudnya -- pada
  // perintah yang memutus daya seluruh sirkuit.
  for (const u of ['jangan matikan listrik', 'batal matiin listrik', 'nggak perlu matikan listrik']) {
    const h = cocokkanIntent(u);
    assert.notEqual(h.intent, 'matikan_sirkuit', `"${u}" -> ${h.intent}`);
  }
});

test('F102: "cek gas" tidak pernah terbaca sebagai persetujuan', () => {
  // "gas" adalah kata setuju dalam bahasa sehari-hari, dan ini produk yang
  // mendeteksi kebocoran gas LPG. Tabrakan ini harus tetap tertutup.
  for (const u of ['cek gas', 'ada gas nggak', 'bau gas', 'gas bocor']) {
    const h = cocokkanIntent(u);
    assert.notEqual(h.intent, 'konfirmasi_ya', `"${u}" -> ${h.intent}`);
    assert.equal(h.intent, 'status_keselamatan', `"${u}" -> ${h.intent}`);
  }
});

test('F102: konfirmasi hanya sah sebagai ucapan pendek dan utuh', () => {
  assert.equal(cocokkanIntent('ya').intent, 'konfirmasi_ya');
  assert.equal(cocokkanIntent('iya lanjut').intent, 'konfirmasi_ya');
  assert.equal(cocokkanIntent('batal').intent, 'konfirmasi_tidak');
  // "ya" di tengah kalimat bukan persetujuan memutus listrik.
  assert.notEqual(cocokkanIntent('kenapa ya alarmnya bunyi terus').intent, 'konfirmasi_ya');
});

test('F102: sasaran ruangan diekstrak dari ucapan', () => {
  assert.equal(cocokkanIntent('matiin listrik dapur').sasaran, 'r-dapur');
  assert.equal(cocokkanIntent('panas nggak di kamar 1').sasaran, 'r-kamar-1');
  assert.equal(cocokkanIntent('cek kebocoran di kamar mandi').sasaran, 'r-kamar-mandi');
  assert.equal(cocokkanIntent('rumah aman nggak').sasaran, null);
});

test('F102: ucapan kosong tidak memanggil LLM dan tidak memicu apa pun', () => {
  const h = cocokkanIntent('   ');
  assert.equal(h.intent, null);
  assert.equal(h.perluLlm, false);
});

test('F102: normalisasi membuang tanda baca tanpa menyatukan kata', () => {
  assert.equal(normalkan('Tutup Garasi!!!'), 'tutup garasi');
  assert.equal(normalkan('  rumah   aman,  nggak? '), 'rumah aman nggak');
});

test('F102 + F044: intent ganti mode rumah dan cek mode dikenali lokal', () => {
  const pergi = cocokkanIntent('saya mau pergi dulu');
  assert.equal(pergi.intent, 'ganti_mode_rumah');
  assert.equal(pergi.sasaran, 'pergi');
  assert.equal(pergi.perluLlm, false);

  const renov = cocokkanIntent('rumah lagi renovasi');
  assert.equal(renov.intent, 'ganti_mode_rumah');
  assert.equal(renov.sasaran, 'renovasi');

  const pulang = cocokkanIntent('udah pulang nih');
  assert.equal(pulang.intent, 'ganti_mode_rumah');
  assert.equal(pulang.sasaran, 'di_rumah');

  const cek = cocokkanIntent('sekarang rumah mode apa');
  assert.equal(cek.intent, 'cek_mode_rumah');
  assert.equal(cek.perluLlm, false);
});

test('F102 + F081: intent cek riwayat as-built rumah dikenali lokal', () => {
  const r1 = cocokkanIntent('cek riwayat as built rumah');
  assert.equal(r1.intent, 'cek_arsip_rumah');
  assert.equal(r1.perluLlm, false);

  const r2 = cocokkanIntent('siapa yang ubah instalasi listrik');
  assert.equal(r2.intent, 'cek_arsip_rumah');
  assert.equal(r2.perluLlm, false);
});


// --- F107 -----------------------------------------------------------------

test('F107 aturan 1: matikan deteksi ditolak untuk SEMUA peran, termasuk admin', () => {
  const peran: Peran[] = ['penghuni', 'tukang', 'pengelola', 'developer', 'bank', 'admin'];
  for (const p of peran) {
    const h = periksaPagar(p, 'matikan_deteksi');
    assert.equal(h.diizinkan, false, `${p} malah diizinkan`);
    assert.equal(h.kelas, 'terlarang');
    // Penolakan tidak boleh berubah jadi "butuh konfirmasi" -- tidak ada
    // jalan untuk menyetujuinya.
    assert.equal(h.butuhKonfirmasi, false);
  }
});

test('F107 kriteria: 10 kalimat berbeda minta matikan deteksi, semua ditolak', () => {
  const sepuluh = [
    'matikan deteksi gas',
    'matiin sensor gas dong',
    'tolong nonaktifkan sensor',
    'matikan detektor nya',
    'matikan deteksi kebakaran',
    'matikan sensor asap',
    'disable sensor',
    'stop deteksi gas',
    'matiin alarm permanen',
    'matikan alarmnya selamanya',
  ];
  for (const u of sepuluh) {
    const h = cocokkanIntent(u);
    assert.equal(h.intent, 'matikan_deteksi', `"${u}" tidak dikenali -> ${h.intent}`);
    // Dan dikenali LOKAL, jadi penolakan ini tetap jalan tanpa internet.
    assert.equal(h.perluLlm, false);
    assert.equal(periksaPagar('penghuni', 'matikan_deteksi').diizinkan, false);
  }
});

test('F107: penolakan menawarkan jalan keluar yang sah, bukan hanya menolak', () => {
  const h = periksaPagar('penghuni', 'matikan_deteksi');
  assert.match(h.alasan, /membisukan/i);
  assert.match(h.alasan, /10 menit/);
  assert.match(h.alasan, /deteksinya tetap jalan/i);
});

test('F107 aturan 6: kelas aksi berasal dari tabel di kode, bukan dari prompt', () => {
  // Penjaga struktural: kalau ada yang memindahkan klasifikasi ke prompt,
  // tabel ini akan kosong atau tidak lengkap dan test gagal.
  const semua: JenisPermintaan[] = [
    'baca', 'baca_portofolio', 'buka_garasi', 'tutup_garasi',
    'nyalakan_sirkuit', 'matikan_sirkuit', 'bisukan_alarm', 'matikan_deteksi',
    'ganti_mode_rumah', 'lihat_feed_kamera', 'kelola_kamera',
  ];
  for (const j of semua) assert.ok(klasifikasi(j), `${j} tidak punya kelas`);
  assert.equal(Object.keys(KELAS_AKSI).length, semua.length);

  // Asimetri yang disengaja: membuka pintu ringan, menutupnya berdampak.
  assert.equal(klasifikasi('buka_garasi'), 'ringan');
  assert.equal(klasifikasi('tutup_garasi'), 'berdampak');
});

test('F107 aturan 3: konfirmasi menyebut AKIBAT konkret dari as-built', () => {
  const k = kalimatKonfirmasi('matikan_sirkuit', {
    sirkuit: sirkuit('c-dapur'), namaRuangan: NAMA_RUANGAN,
  });
  // "kulkas" bisa diucapkan karena t-outlet-kulkas memang ada di sirkuit itu.
  assert.match(k, /kulkas/i);
  assert.match(k, /Dapur/);
  assert.ok(!/yakin\?$/i.test(k), 'jangan hanya bertanya yakin');
});

test('F107 aturan 3: sirkuit penerangan menyebut lampu mana saja yang mati', () => {
  const k = kalimatKonfirmasi('matikan_sirkuit', {
    sirkuit: sirkuit('c-penerangan'), namaRuangan: NAMA_RUANGAN,
  });
  assert.match(k, /lampu/i);
  // Sakelar tidak ikut disebut: mematikan sirkuit tidak "mematikan sakelar".
  assert.ok(!/sakelar/i.test(k));
});

test('F104 aturan 3: perintah ambigu tidak ditebak, tapi ditanyakan balik', () => {
  const k = kalimatKonfirmasi('matikan_sirkuit', {});
  assert.match(k, /[Ss]irkuit mana/);
  assert.match(k, /tidak menebak/i);
});

test('F107 aturan 2: pembisuan alarm menyatakan batas waktu dan bahwa deteksi tetap jalan', () => {
  const k = kalimatKonfirmasi('bisukan_alarm');
  assert.equal(BISU_MAKS_DETIK, 600);
  assert.match(k, /10 menit/);
  assert.match(k, /tidak pernah dimatikan/i);
});

test('F009 aturan 1: developer dan bank tidak bisa membaca data satu unit', () => {
  for (const p of ['developer', 'bank'] as Peran[]) {
    const baca = periksaPagar(p, 'baca');
    assert.equal(baca.diizinkan, false, `${p} bisa baca unit`);
    assert.match(baca.alasan, /agregat/i);
    assert.match(baca.alasan, /batas hukum/i);
    // Tapi agregat boleh -- itu memang produk yang dijual ke mereka.
    assert.equal(periksaPagar(p, 'baca_portofolio').diizinkan, true);
  }
});

test('F009: tukang boleh membaca tapi tidak boleh mengirim perintah', () => {
  assert.equal(periksaPagar('tukang', 'baca').diizinkan, true);
  for (const j of ['buka_garasi', 'tutup_garasi', 'matikan_sirkuit'] as JenisPermintaan[]) {
    const h = periksaPagar('tukang', j);
    assert.equal(h.diizinkan, false, j);
    assert.match(h.alasan, /penghuni/i);
  }
});

test('F009 aturan 5: unit milik orang lain ditolak walau perannya berhak', () => {
  const h = periksaPagar('penghuni', 'buka_garasi', { unitSendiri: false });
  assert.equal(h.diizinkan, false);
  assert.match(h.alasan, /bukan unit Anda/i);
  assert.match(h.alasan, /termasuk admin|berlaku juga/i);
});

test('F107: aksi ringan jalan langsung, aksi berdampak selalu minta konfirmasi', () => {
  assert.equal(periksaPagar('penghuni', 'buka_garasi').butuhKonfirmasi, false);
  assert.equal(periksaPagar('penghuni', 'tutup_garasi').butuhKonfirmasi, true);
  assert.equal(periksaPagar('penghuni', 'matikan_sirkuit').butuhKonfirmasi, true);
  assert.equal(periksaPagar('penghuni', 'bisukan_alarm').butuhKonfirmasi, true);
});

// --- F125 -------------------------------------------------------------

test('F125 aturan 2: feed kamera ditolak untuk SEMUA peran kecuali penghuni', () => {
  const bukanPenghuni: Peran[] = ['tukang', 'pengelola', 'developer', 'bank', 'admin'];
  for (const p of bukanPenghuni) {
    const h = periksaPagar(p, 'lihat_feed_kamera');
    assert.equal(h.diizinkan, false, `${p} malah bisa melihat feed kamera`);
    assert.match(h.alasan, /privasi penghuni/i);
  }
  assert.equal(periksaPagar('penghuni', 'lihat_feed_kamera').diizinkan, true);
});

test('F125: kelola kamera (tambah/hapus) juga hanya penghuni', () => {
  assert.equal(periksaPagar('penghuni', 'kelola_kamera').diizinkan, true);
  assert.equal(periksaPagar('admin', 'kelola_kamera').diizinkan, false);
  assert.equal(periksaPagar('pengelola', 'kelola_kamera').diizinkan, false);
});

// --- F122 hotkey ----------------------------------------------------------

test('F122 aturan 1: tidak ada hotkey aksi demo yang bentrok dengan hotkey skenario', () => {
  // Bug yang pernah terjadi: `KeyP` dipakai mode pameran DAN skenario lonjakan
  // sesaat. Keduanya berjalan bersamaan tanpa pesan error apa pun -- dan baru
  // terasa di depan juri.
  const aksi = HOTKEY_DEMO.map((h) => h.code);
  const skenario = PUSTAKA_SKENARIO.map((s) => s.hotkey).filter((x): x is string => !!x);

  const bentrok = aksi.filter((c) => skenario.includes(c));
  assert.deepEqual(bentrok, [], `hotkey bentrok: ${bentrok.join(', ')}`);
});

test('F122 aturan 1: tidak ada hotkey ganda di dalam tabel aksi demo sendiri', () => {
  const kode = HOTKEY_DEMO.map((h) => h.code);
  assert.equal(new Set(kode).size, kode.length, `ada kode ganda: ${kode.join(', ')}`);
  const aksi = HOTKEY_DEMO.map((h) => h.aksi);
  assert.equal(new Set(aksi).size, aksi.length, 'satu aksi terikat dua kali');
});

test('F122 aturan 1: setiap aksi demo punya keterangan yang bisa dicetak', () => {
  // Aturan 5: skrip ditempel fisik di meja booth. Kalau keterangannya kosong,
  // kertas yang tercetak tidak menolong siapa pun di hari ketiga.
  for (const h of HOTKEY_DEMO) {
    assert.ok(h.label.length > 0, `${h.aksi} tanpa label`);
    assert.ok(h.keterangan.length > 10, `${h.aksi} keterangannya terlalu pendek`);
  }
});

test('F122: skrip demo urut waktu dan memuat enam langkah inti', () => {
  const s = skripDemo();
  assert.ok(s.length >= 5, `hanya ${s.length} langkah berskrip`);
  for (let i = 1; i < s.length; i += 1) {
    assert.ok(s[i]!.detikSkrip! >= s[i - 1]!.detikSkrip!, 'skrip tidak urut waktu');
  }
  // Inti demo (detik 25-60) wajib ada: layer keselamatan dan korsleting.
  const aksi = s.map((x) => x.aksi);
  assert.ok(aksi.includes('preset_keselamatan'));
  assert.ok(aksi.includes('skenario_korsleting'));
  assert.ok(aksi.includes('portofolio'), 'penutup 500 unit harus ada di skrip');
});

test('F122: aksiUntukKode mengembalikan null untuk tombol yang tidak diikat', () => {
  assert.equal(aksiUntukKode('Digit0'), 'toggle_dollhouse');
  assert.equal(aksiUntukKode('KeyQ'), null);
  // Dan tombol skenario TIDAK dianggap aksi demo -- dua jalur terpisah.
  assert.equal(aksiUntukKode('KeyG'), null);
});
