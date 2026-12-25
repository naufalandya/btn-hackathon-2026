/**
 * F051 - pemantauan termal.
 *
 * Yang diuji terutama adalah KEJUJURAN ANGKANYA: indeks panas tidak dipakai
 * di luar rentang berlakunya, jam di atas ambang tidak diklaim harian dari
 * jendela pendek, dan ruangan tanpa sensor tidak pernah dilaporkan sebagai
 * terukur.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '@sigap/fixtures';
import {
  agregatTermal, AMBANG_PANAS_C, diSisiBarat, indeksPanas, KOREKSI_SISI_BARAT_C,
  MIN_JAM_UNTUK_HARIAN, narasiTermal, narasiTermalRingkas, statusTermal, tingkatTermal,
  type SampelTermal,
} from './termal.ts';

const T0 = 1_700_000_000_000;

test('F051 aturan 2: kelembapan mengubah indeks panas secara berarti', () => {
  // 31 derajat pada 80% RH jauh lebih berat daripada 31 pada 50%. Heatmap yang
  // diwarnai suhu mentah akan menyamakan keduanya, dan itu salah.
  const lembap = indeksPanas(31, 80);
  const kering = indeksPanas(31, 50);

  assert.ok(lembap.berlaku && kering.berlaku);
  assert.ok(lembap.indeksC > kering.indeksC + 5,
    `selisih terlalu kecil: ${lembap.indeksC} vs ${kering.indeksC}`);
  // Nilai acuan dari tabel indeks panas NWS: 88F @ 80% RH kira-kira 106F.
  assert.ok(Math.abs(lembap.indeksC - 41) < 2, `indeks ${lembap.indeksC}`);
});

test('F051: indeks panas TIDAK dipakai di luar rentang berlakunya', () => {
  // Rumus Rothfusz tidak berlaku di bawah ~27 derajat atau di bawah 40% RH;
  // di sana ia bisa mengembalikan angka lebih rendah dari suhu sebenarnya.
  const dingin = indeksPanas(24, 90);
  assert.equal(dingin.berlaku, false);
  assert.equal(dingin.indeksC, 24, 'di luar rentang, indeks = suhu apa adanya');

  const kering = indeksPanas(33, 20);
  assert.equal(kering.berlaku, false);
  assert.equal(kering.indeksC, 33);
});

test('F051 aturan 3: pita heatmap diwarnai indeks panas, bukan suhu mentah', () => {
  // 31 derajat kering masih "hangat", 31 derajat lembap sudah "panas".
  assert.equal(tingkatTermal(indeksPanas(31, 45).indeksC), 'hangat');
  assert.equal(tingkatTermal(indeksPanas(35, 70).indeksC), 'panas');
  assert.equal(tingkatTermal(indeksPanas(40, 60).indeksC), 'berbahaya');
  assert.equal(tingkatTermal(26), 'nyaman');
});

test('F051 aturan 1: jam di atas ambang dihitung dari SELANG WAKTU, bukan jumlah sampel', () => {
  // Dua riwayat dengan jumlah sampel sangat berbeda tapi jendela waktu sama
  // harus menghasilkan jam yang sama. Kalau dihitung per sampel, rumah yang
  // sensornya melambat (mode hemat baterai F010) akan terlihat lebih adem.
  const rapat: SampelTermal[] = Array.from({ length: 61 }, (_, i) => ({
    ts: T0 + i * 60_000, suhuC: 32, rhPersen: 75,
  }));
  const jarang: SampelTermal[] = Array.from({ length: 7 }, (_, i) => ({
    ts: T0 + i * 600_000, suhuC: 32, rhPersen: 75,
  }));

  const a = agregatTermal(rapat);
  const b = agregatTermal(jarang);
  assert.ok(Math.abs(a.jamDiAtasAmbang - 1) < 0.02, `rapat: ${a.jamDiAtasAmbang}`);
  assert.ok(Math.abs(b.jamDiAtasAmbang - 1) < 0.02, `jarang: ${b.jamDiAtasAmbang}`);
});

test('F051: suhu di bawah ambang tidak pernah ikut terhitung', () => {
  const sampel: SampelTermal[] = [
    { ts: T0, suhuC: 28, rhPersen: 75 },
    { ts: T0 + 3_600_000, suhuC: 31, rhPersen: 75 },
    { ts: T0 + 7_200_000, suhuC: 27, rhPersen: 75 },
    { ts: T0 + 10_800_000, suhuC: 26, rhPersen: 75 },
  ];
  const a = agregatTermal(sampel);
  // Hanya selang kedua (31 derajat selama 1 jam) yang di atas ambang.
  assert.ok(Math.abs(a.jamDiAtasAmbang - 1) < 0.01, `${a.jamDiAtasAmbang}`);
  assert.ok(Math.abs(a.jamTerpantau - 3) < 0.01);
  assert.equal(a.suhuMaksC, 31);
});

test('F051: angka dari jendela pendek TIDAK diklaim sebagai angka harian', () => {
  // "6 jam di atas 30" tanpa konteks terbaca seperti 6 dari 24. Itu cara
  // tercepat dibantai juri yang teliti.
  const pendek = agregatTermal(Array.from({ length: 13 }, (_, i) => ({
    ts: T0 + i * 600_000, suhuC: 33, rhPersen: 78,
  })));
  assert.equal(pendek.layakDisebutHarian, false);
  assert.ok(pendek.jamTerpantau < MIN_JAM_UNTUK_HARIAN);
  assert.match(narasiTermalRingkas(pendek), /belum cukup panjang/i);
  assert.match(narasiTermalRingkas(pendek), /dari \d+,\d+ jam yang terpantau/);

  const penuh = agregatTermal(Array.from({ length: 24 * 6 + 1 }, (_, i) => ({
    ts: T0 + i * 600_000, suhuC: 33, rhPersen: 78,
  })));
  assert.equal(penuh.layakDisebutHarian, true);
  assert.ok(!/belum cukup panjang/i.test(narasiTermalRingkas(penuh)));
});

test('F051: narasi ringkas tepat satu kalimat, narasi penuh dua', () => {
  // Chat dibatasi 3 kalimat (F101 aturan 5), jadi versi ringkas harus benar
  // benar satu kalimat -- bukan satu kalimat panjang berisi titik.
  const a = agregatTermal(Array.from({ length: 24 * 6 + 1 }, (_, i) => ({
    ts: T0 + i * 600_000, suhuC: 33, rhPersen: 78,
  })));
  const hitung = (s: string) => s.split(/[.!?]+\s/).filter((x) => x.trim()).length;
  assert.equal(hitung(narasiTermalRingkas(a)), 1, narasiTermalRingkas(a));
  assert.equal(hitung(narasiTermal(a)), 2, narasiTermal(a));
});

test('F051: riwayat kosong menghasilkan nol, bukan NaN atau Infinity', () => {
  const a = agregatTermal([]);
  assert.equal(a.jamDiAtasAmbang, 0);
  assert.equal(a.jamTerpantau, 0);
  assert.equal(a.layakDisebutHarian, false);
  assert.ok(Number.isFinite(a.suhuMaksC));
  assert.ok(Number.isFinite(a.indeksMaksC));
  assert.match(narasiTermalRingkas(a), /[Bb]elum ada data/);
});

test('F051 aturan 4: ruangan tanpa sensor DIESTIMASI dan ditandai', () => {
  const st = statusTermal(TIPE36_V1.ruangan, new Map([
    ['r-dapur', { suhuC: 33.5, rhPersen: 78 }],
    ['r-kamar-1', { suhuC: 31.2, rhPersen: 72 }],
  ]), 135);

  const terukur = st.filter((x) => !x.estimasi).map((x) => x.ruanganId).sort();
  assert.deepEqual(terukur, ['r-dapur', 'r-kamar-1']);

  for (const x of st.filter((y) => y.estimasi)) {
    assert.notEqual(x.dasarEstimasi, null, `${x.ruanganId} estimasi tanpa dasar`);
    assert.ok(terukur.includes(x.dasarEstimasi!),
      `${x.ruanganId} diestimasi dari ruangan yang juga estimasi`);
  }
  // Setiap ruangan denah terwakili, tidak ada yang hilang diam-diam.
  assert.equal(st.length, TIPE36_V1.ruangan.length);
});

test('F051: tanpa satu pun sensor, heatmap KOSONG -- bukan penuh estimasi', () => {
  // Heatmap yang terisi penuh tanpa satu sensor pun adalah heatmap yang
  // berbohong, dan di booth itu persis yang akan diperiksa juri.
  assert.deepEqual(statusTermal(TIPE36_V1.ruangan, new Map()), []);
});

test('F051: koreksi sisi barat hanya menambah, dan hanya pada estimasi', () => {
  const acuan = new Map([['r-dapur', { suhuC: 32, rhPersen: 75 }]]);
  const st = statusTermal(TIPE36_V1.ruangan, acuan, 0);

  for (const x of st) {
    if (!x.estimasi) continue;
    assert.ok(x.suhuC >= 32 - 1e-9, `${x.ruanganId} estimasi lebih dingin dari acuan`);
    assert.ok(x.suhuC <= 32 + KOREKSI_SISI_BARAT_C + 1e-9);
  }
  // Ruangan terukur tidak pernah dikoreksi.
  assert.equal(st.find((x) => x.ruanganId === 'r-dapur')!.suhuC, 32);
});

test('F051: orientasi unit mengubah ruangan mana yang dianggap sisi barat', () => {
  // Argumen "1 template, 500 unit berbeda nasib" berdiri di atas ini: dua
  // unit identik dengan arah hadap berbeda tidak boleh punya sisi barat sama.
  const r = TIPE36_V1.ruangan;
  const barat0 = r.filter((x) => diSisiBarat(x, r, 0)).map((x) => x.id);
  const barat180 = r.filter((x) => diSisiBarat(x, r, 180)).map((x) => x.id);

  assert.ok(barat0.length > 0, 'tidak ada ruangan di sisi barat pada orientasi 0');
  assert.notDeepEqual(barat0, barat180);
  // Dan tidak ada ruangan yang di barat pada kedua orientasi berlawanan.
  assert.deepEqual(barat0.filter((id) => barat180.includes(id)), []);
});

test('F051: jendela pendek dinyatakan dalam menit, bukan "0,0 jam"', () => {
  // "0,0 jam di atas 30 derajat dari 0,0 jam yang terpantau" benar secara
  // aritmetika dan tidak berarti apa pun bagi pembacanya.
  const duaMenit = agregatTermal([
    { ts: T0, suhuC: 33, rhPersen: 78 },
    { ts: T0 + 120_000, suhuC: 33, rhPersen: 78 },
  ]);
  const teks = narasiTermalRingkas(duaMenit);
  assert.match(teks, /menit/);
  assert.ok(!/0,0 jam/.test(teks), teks);
});

test('F051: ambang kelayakhunian tetap 30 derajat, tidak diam-diam digeser', () => {
  // Angka ini dipakai untuk membandingkan antar unit dan sebelum-sesudah
  // retrofit. Menggesernya membuat seluruh perbandingan tidak berarti.
  assert.equal(AMBANG_PANAS_C, 30);
});
