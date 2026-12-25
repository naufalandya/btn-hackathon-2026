/**
 * F023 pemantauan beban dan F024 baseline.
 *
 * Yang paling penting di sini: angka beban as-built dan angka beban terukur
 * TIDAK boleh tertukar, dan baseline tidak boleh dipakai sebelum 72 jam.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '@sigap/fixtures';
import {
  AMBANG_KUNING, AMBANG_MERAH, AMBANG_TEGANGAN_RENDAH_V, arusBatasRumah,
  bangunBaseline, bebanNominalSirkuit, DURASI_KUNING_DETIK, DURASI_MERAH_DETIK,
  MIN_JAM_BASELINE, periksaPenyimpangan, periksaTegangan, tingkatBebanTerukur,
  periksaKonsumsiHantu, warnaHeatmapBeban, peringkatSirkuitBerisiko, type SampelBeban,
} from './beban.ts';

const T0 = Date.UTC(2026, 10, 15, 0, 0, 0);
const BATAS = arusBatasRumah(TIPE36_V1.panelBaku!.dayaTerpasangVA);

/** Riwayat dengan pola harian: subuh pompa, siang kosong, malam puncak. */
function riwayat(jam: number, mutu: SampelBeban['mutu'] = 'ok'): SampelBeban[] {
  return Array.from({ length: jam * 6 }, (_, i) => {
    const ts = T0 + i * 600_000;
    const h = new Date(ts).getUTCHours();
    const pola = h >= 18 && h < 22 ? 3.2 : h >= 5 && h < 8 ? 2.1 : 1.0;
    return { ts, arusA: pola + ((i % 7) - 3) * 0.02, mutu };
  });
}

// --- F023 -----------------------------------------------------------------

test('F023 aturan 1: persentase dihitung terhadap MCB SIRKUIT, bukan daya rumah', () => {
  // Total beban terpasang melebihi daya rumah, tapi yang membakar kabel adalah
  // beban per sirkuit -- dan tiap sirkuitnya masih di bawah ambang.
  const nominal = TIPE36_V1.sirkuitBaku.map(bebanNominalSirkuit);
  const totalVA = nominal.reduce((s, n) => s + n.vaNominal, 0);
  assert.ok(totalVA > TIPE36_V1.panelBaku!.dayaTerpasangVA);

  for (const n of nominal) {
    const diharap = n.arusNominalA / n.mcbAmpere;
    assert.ok(Math.abs(n.rasioMcb - diharap) < 0.01, n.nama);
    assert.equal(n.tingkat, 'normal', `${n.nama} ${n.rasioMcb}`);
  }
});

test('F023: sirkuit yang bebannya mendekati MCB ditandai dari data saja', () => {
  const outlet = TIPE36_V1.sirkuitBaku.find((c) => c.id === 'c-outlet')!;

  // Apa adanya, beban 1050 VA = 4,77 A pada MCB 10A masih aman.
  assert.equal(bebanNominalSirkuit(outlet).tingkat, 'normal');

  // Tambah satu outlet 150 VA lalu MCB diturunkan ke 6A: 5,45 A = 91% MCB.
  // Ini kasus nyata saat penghuni menambah stop kontak di kamar.
  const padat = bebanNominalSirkuit({
    ...outlet,
    mcbAmpere: 6,
    titikBeban: [
      ...outlet.titikBeban,
      { id: 't-outlet-tambahan', jenis: 'outlet', posisi: [3, 1, 0.35],
        ruangan: 'r-kamar-1', vaNominal: 150, kontrolSlotId: null },
    ],
  });
  assert.ok(padat.rasioMcb >= AMBANG_KUNING, `rasio ${padat.rasioMcb}`);
  assert.ok(padat.rasioMcb < AMBANG_MERAH);
  assert.equal(padat.tingkat, 'kuning');
  assert.match(padat.catatan!, /sebelum ada alat tambahan/);

  // MCB diturunkan lebih jauh ke 4A: sudah lewat batas merah.
  assert.equal(bebanNominalSirkuit({ ...outlet, mcbAmpere: 4 }).tingkat, 'merah');
});

test('F023 aturan 2: ambang butuh DURASI, lonjakan sesaat tidak memicu apa pun', () => {
  // Tanpa durasi, lonjakan saat kulkas start akan menyalakan merah tiap
  // beberapa menit, dan penghuni mencabut alatnya dalam seminggu.
  const arusMerah = BATAS * 0.98;
  assert.equal(tingkatBebanTerukur(arusMerah, BATAS, 5, 5).tingkat, 'normal');
  assert.equal(
    tingkatBebanTerukur(arusMerah, BATAS, DURASI_MERAH_DETIK + 1, 90).tingkat, 'merah');

  const arusKuning = BATAS * 0.85;
  assert.equal(tingkatBebanTerukur(arusKuning, BATAS, 0, 10).tingkat, 'normal');
  assert.equal(
    tingkatBebanTerukur(arusKuning, BATAS, 0, DURASI_KUNING_DETIK + 1).tingkat, 'kuning');
});

test('F023: beban terukur selalu menyebut CAKUPANNYA, supaya tidak dibaca per sirkuit', () => {
  // Satu titik ukur di panel mengukur seluruh rumah. Angka 90% yang terbaca
  // sebagai "sirkuit dapur 90%" adalah klaim yang tidak kita miliki.
  const h = tingkatBebanTerukur(BATAS * 0.9, BATAS, 0, 90, 'rumah');
  assert.equal(h.cakupan, 'rumah');
  assert.match(h.catatan, /seluruh rumah/);
  assert.ok(!/sirkuit/.test(h.catatan));
});

test('F023 aturan 3: tegangan di bawah 190 V ditandai dengan sebab fisiknya', () => {
  assert.equal(periksaTegangan(219).rendah, false);
  assert.equal(periksaTegangan(219).catatan, null);

  const rendah = periksaTegangan(183);
  assert.equal(rendah.rendah, true);
  assert.ok(183 < AMBANG_TEGANGAN_RENDAH_V);
  // Bukan soal lampu meredup: motor menarik arus lebih besar, dan itu panas.
  assert.match(rendah.catatan!, /arus lebih besar/i);
  assert.match(rendah.catatan!, /panas berlebih/i);
});

test('F023: batas arus diturunkan dari daya terpasang, bukan di-hardcode', () => {
  // Rumah 1300 VA dan 2200 VA punya ambang 80% yang berbeda.
  assert.ok(Math.abs(arusBatasRumah(1300) - 1300 / 220) < 1e-9);
  assert.ok(arusBatasRumah(2200) > arusBatasRumah(1300));
});

// --- F024 baseline --------------------------------------------------------

test('F024 aturan 1: baseline di bawah 72 jam TIDAK dipakai mendeteksi', () => {
  const pendek = bangunBaseline(riwayat(10));
  assert.equal(pendek.siap, false);
  assert.ok(pendek.jamTerpantau < MIN_JAM_BASELINE);
  // Walau bacaannya jelas aneh, tidak ada penyimpangan yang dilaporkan.
  assert.equal(periksaPenyimpangan(pendek, 9.9, T0 + 5 * 3_600_000), null);

  assert.equal(bangunBaseline(riwayat(80)).siap, true);
});

test('F023 aturan 5: sampel mutu curiga DIBUANG dari baseline, dan dilaporkan', () => {
  const bersih = riwayat(80);
  const dicurigai = bersih.map((s, i) => (i % 2 === 0 ? { ...s, mutu: 'curiga' as const } : s));
  const b = bangunBaseline(dicurigai);

  assert.equal(b.sampelDibuang, Math.ceil(bersih.length / 2));
  assert.equal(b.sampelDipakai, bersih.length - b.sampelDibuang);
  // Baseline yang diam-diam dibangun dari separuh data tidak bisa
  // dipertanggungjawabkan, jadi jumlah yang dibuang wajib ikut.
  assert.ok(b.sampelDibuang > 0);
});

test('F024: seluruh sampel curiga menghasilkan baseline kosong, bukan baseline palsu', () => {
  const b = bangunBaseline(riwayat(80, 'curiga'));
  assert.equal(b.siap, false);
  assert.equal(b.sampelDipakai, 0);
  assert.ok(b.sampelDibuang > 0);
  assert.ok(b.perJam.every((x) => x === null));
});

test('F024: bacaan yang SAMA bisa normal di satu jam dan menyimpang di jam lain', () => {
  // Inilah lapisan yang tidak dimiliki perangkat konsumen. Memakai satu
  // rata-rata harian akan menganggap puncak malam sebagai anomali tiap hari.
  const b = bangunBaseline(riwayat(80));
  const malam = Date.UTC(2026, 10, 18, 20, 0, 0);
  const siang = Date.UTC(2026, 10, 18, 12, 0, 0);

  assert.equal(periksaPenyimpangan(b, 3.2, malam), null, '3,2 A malam itu biasa');
  const anomali = periksaPenyimpangan(b, 3.2, siang);
  assert.notEqual(anomali, null, '3,2 A tengah hari seharusnya menyimpang');
  assert.ok(anomali!.zSkor > 3);
  assert.match(anomali!.catatan, /lebih tinggi/);
  assert.match(anomali!.catatan, /jam 12/);
});

test('F024: simpangan SELURUH jendela tidak boleh dipakai sebagai pembagi', () => {
  // Bug yang pernah terjadi: simpangan seluruh jendela didominasi pola
  // hariannya sendiri (1,0 A siang vs 3,2 A malam), bukan derau di dalam satu
  // jam. Akibatnya 3,3 A tengah hari -- tiga kali kebiasaan jam itu -- lolos
  // sebagai normal. Penjaganya: simpangan per jam harus jauh lebih kecil.
  const b = bangunBaseline(riwayat(80));
  const siang = b.perJam[12]!;
  assert.ok(siang.simpanganA < b.simpanganA / 2,
    `per jam ${siang.simpanganA} vs global ${b.simpanganA}`);
});

test('F024: rumah yang jadi SEPI juga terdeteksi, bukan hanya yang menaik', () => {
  // Beban rendah saat biasanya puncak bisa berarti MCB jeglek atau PLN mati.
  const b = bangunBaseline(riwayat(80));
  const h = periksaPenyimpangan(b, 0.9, Date.UTC(2026, 10, 18, 20, 0, 0));
  assert.notEqual(h, null);
  assert.ok(h!.zSkor < 0);
  assert.match(h!.catatan, /lebih rendah/);
});

test('F024 aturan 2: keyakinan dinyatakan dalam KATA, bukan angka', () => {
  // Angka 0,72 tidak berarti apa pun bagi penghuni (F105 aturan 1).
  const b = bangunBaseline(riwayat(80));
  const h = periksaPenyimpangan(b, 3.2, Date.UTC(2026, 10, 18, 12, 0, 0))!;
  assert.ok(['belum pasti', 'mungkin', 'kemungkinan besar'].includes(h.keyakinan));
  assert.match(h.catatan, /belum pasti|mungkin|kemungkinan besar/);
});

test('F024: jam yang belum pernah terpantau tidak menghasilkan penyimpangan', () => {
  const sebagian = riwayat(80).filter((s) => new Date(s.ts).getUTCHours() < 6);
  const b = bangunBaseline(sebagian);
  assert.equal(b.perJam[20], null);
  assert.equal(periksaPenyimpangan(b, 9, Date.UTC(2026, 10, 18, 20, 0, 0)), null);
});

test('F024: baseline kosong tidak menghasilkan NaN', () => {
  const b = bangunBaseline([]);
  assert.equal(b.siap, false);
  assert.ok(Number.isFinite(b.rataA) && Number.isFinite(b.simpanganA));
  assert.equal(periksaPenyimpangan(b, 5, T0), null);
});

test('F023: ambang kuning dan merah tidak diam-diam digeser', () => {
  assert.equal(AMBANG_KUNING, 0.8);
  assert.equal(AMBANG_MERAH, 0.95);
  assert.equal(DURASI_KUNING_DETIK, 60);
  assert.equal(DURASI_MERAH_DETIK, 30);
});

test('F024 + F044: konsumsi_hantu terdeteksi saat mode pergi/liburan dengan beban > 1,2 A', () => {
  // Rumah kosong tapi arus 1,8 A (lupa mematikan AC/setrika/pompa terus jalan)
  const hantu = periksaKonsumsiHantu(1.8, 'pergi');
  assert.notEqual(hantu, null);
  assert.equal(hantu!.terdeteksi, true);
  assert.equal(hantu!.keyakinan, 'rendah');
  assert.match(hantu!.narasi, /mode pergi/);

  // Arus normal standby kulkas (0,5 A) tidak memicu konsumsi hantu
  assert.equal(periksaKonsumsiHantu(0.5, 'pergi'), null);

  // Arus 1,8 A saat orang di rumah adalah wajar, bukan konsumsi hantu
  assert.equal(periksaKonsumsiHantu(1.8, 'di_rumah'), null);
  assert.equal(periksaKonsumsiHantu(1.8, 'renovasi'), null);
});

// --- F025 Heatmap Beban & Sirkuit Berisiko ---------------------------------

test('F025: warnaHeatmapBeban mengikuti skala warna beban terhadap MCB', () => {
  // < 50% = biru
  assert.equal(warnaHeatmapBeban(0.35, false), '#38bdf8');
  // 50-79% = hijau
  assert.equal(warnaHeatmapBeban(0.65, false), '#22c55e');
  // 80-94% = kuning
  assert.equal(warnaHeatmapBeban(0.85, false), '#eab308');
  // >= 95% = merah
  assert.equal(warnaHeatmapBeban(0.98, false), '#ef4444');

  // Pelanggaran as-built selalu merah bahaya bahkan saat beban 0%
  assert.equal(warnaHeatmapBeban(0.0, true), '#e8453c');
});

test('F025: peringkatSirkuitBerisiko mengurutkan sirkuit dari beban paling kritis', () => {
  const ranking = peringkatSirkuitBerisiko(TIPE36_V1.sirkuitBaku);
  assert.equal(ranking.length, TIPE36_V1.sirkuitBaku.length);
  // Harus terurut rasioMcb menurun
  for (let i = 0; i < ranking.length - 1; i++) {
    assert.ok(ranking[i]!.rasioMcb >= ranking[i + 1]!.rasioMcb);
  }
});

