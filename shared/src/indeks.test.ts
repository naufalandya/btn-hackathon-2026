/**
 * F052 indeks kelayakhunian dan F091 hierarki portofolio.
 *
 * Yang diuji di sini adalah hal-hal yang membuat angka ini layak dipakai bank:
 * temuan kritis tidak bisa disembunyikan rata-rata, komponen yang tidak
 * terukur tidak diam-diam dianggap baik, dan daftar prioritas benar-benar
 * bisa dikerjakan.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NAMA_CLUSTER, spesifikasiCluster, TIPE36_V1 } from '@sigap/fixtures';
import { instansiasiUnit } from './instantiate.ts';
import {
  BATAS_INDEKS_TEMUAN_KRITIS, BOBOT, indeksKelayakhunian, MIN_KELENGKAPAN_BANDING,
} from './indeks.ts';
import {
  agregat, AMBANG_SISTEMIK, daftarPrioritas, distribusi, hierarkiCluster, temuanSistemik,
} from './portofolio.ts';
import type { AgregatTermal } from './termal.ts';

const SPEC = spesifikasiCluster();
const unitDari = (i: number) => instansiasiUnit(TIPE36_V1, SPEC[i]!).unit;
const blokDari = (unitId: string) => unitId.split('-')[2]!.charAt(0);

const semua = () => SPEC.map((s) => indeksKelayakhunian(instansiasiUnit(TIPE36_V1, s).unit));

const TERMAL_PANAS: AgregatTermal = {
  jamDiAtasAmbang: 18, jamTerpantau: 24, suhuMaksC: 34, indeksMaksC: 45,
  layakDisebutHarian: true,
};
const TERMAL_ADEM: AgregatTermal = {
  jamDiAtasAmbang: 0, jamTerpantau: 24, suhuMaksC: 28, indeksMaksC: 28,
  layakDisebutHarian: true,
};

// --- F052 -----------------------------------------------------------------

test('F052: bobot komponen berjumlah tepat 100', () => {
  assert.equal(Object.values(BOBOT).reduce((s, n) => s + n, 0), 100);
});

test('F052 aturan 2: komponen tak terukur TIDAK diasumsikan baik', () => {
  // Tanpa data termal, komponen termal bernilai null -- bukan 50, bukan 100.
  const tanpa = indeksKelayakhunian(unitDari(0));
  const termal = tanpa.komponen.find((k) => k.komponen === 'termal')!;
  assert.equal(termal.nilai, null);

  // Dan kelengkapan turun karenanya, bukan tetap 100%.
  assert.ok(tanpa.kelengkapanPersen < 100);
  assert.ok(tanpa.kelengkapanPersen <= 100 - BOBOT.termal);
});

test('F052 aturan 2: udara dan pencahayaan belum ada, dan itu TERLIHAT di kelengkapan', () => {
  // F053 dan F056 belum dibangun. Kelengkapan 100% tidak boleh pernah muncul
  // selama itu masih benar -- laporan yang mengaku lengkap padahal bolong
  // tidak akan lolos audit.
  const h = indeksKelayakhunian(unitDari(0), {
    termal: TERMAL_ADEM, perangkat: { total: 5, sehat: 5 },
  });
  assert.equal(h.komponen.find((k) => k.komponen === 'udara')!.nilai, null);
  assert.equal(h.komponen.find((k) => k.komponen === 'pencahayaan')!.nilai, null);
  assert.equal(h.kelengkapanPersen, 100 - BOBOT.udara - BOBOT.pencahayaan);
});

test('F052 aturan 2: kelengkapan rendah menandai indeks belum sebanding', () => {
  const tanpaSensor = indeksKelayakhunian(unitDari(0));
  assert.ok(tanpaSensor.kelengkapanPersen < MIN_KELENGKAPAN_BANDING);
  assert.equal(tanpaSensor.layakDibandingkan, false);

  const denganSensor = indeksKelayakhunian(unitDari(0), {
    termal: TERMAL_ADEM, perangkat: { total: 5, sehat: 5 },
  });
  assert.ok(denganSensor.kelengkapanPersen >= MIN_KELENGKAPAN_BANDING);
  assert.equal(denganSensor.layakDibandingkan, true);
});

test('F052 aturan 1: temuan kritis MEMBATASI indeks, bukan mengurangi sedikit', () => {
  // Unit dengan MCB 25A pada kabel 1,5 mm2 melanggar E01 secara kritis.
  const unit = structuredClone(unitDari(0)) as ReturnType<typeof unitDari>;
  const penerangan = unit.sirkuitListrik.find((c) => c.penerangan)!;
  (penerangan as { mcbAmpere: number }).mcbAmpere = 25;

  const h = indeksKelayakhunian(unit, {
    termal: TERMAL_ADEM, perangkat: { total: 5, sehat: 5 },
  });
  assert.equal(h.dibatasiTemuanKritis, true);
  assert.ok(h.indeks <= BATAS_INDEKS_TEMUAN_KRITIS,
    `indeks ${h.indeks} melebihi batas temuan kritis`);
  assert.equal(h.tingkatTerburuk, 'kritis');
});

test('F052 aturan 3: tiga penyebab utama muncul otomatis, temuan kritis di depan', () => {
  const unit = structuredClone(unitDari(0)) as ReturnType<typeof unitDari>;
  (unit.sirkuitListrik.find((c) => c.penerangan)! as { mcbAmpere: number }).mcbAmpere = 25;

  const h = indeksKelayakhunian(unit, { termal: TERMAL_PANAS });
  assert.ok(h.penyebabUtama.length > 0 && h.penyebabUtama.length <= 3);
  assert.match(h.penyebabUtama[0]!, /^E01:/, 'temuan kritis harus di depan');
  assert.ok(h.penyebabUtama.some((s) => /jam per hari di atas 30/.test(s)));
});

test('F052: termal panas menurunkan indeks dibanding termal adem', () => {
  const unit = unitDari(0);
  const panas = indeksKelayakhunian(unit, { termal: TERMAL_PANAS });
  const adem = indeksKelayakhunian(unit, { termal: TERMAL_ADEM });
  assert.ok(adem.indeks > panas.indeks + 15,
    `selisih terlalu kecil: adem ${adem.indeks} vs panas ${panas.indeks}`);
});

test('F052: jendela termal yang belum harian TIDAK diekstrapolasi jadi skor', () => {
  // Menskalakan 2 jam pengamatan menjadi angka harian adalah ekstrapolasi
  // yang tidak kita punya dasarnya.
  const pendek: AgregatTermal = {
    jamDiAtasAmbang: 2, jamTerpantau: 2, suhuMaksC: 33, indeksMaksC: 41,
    layakDisebutHarian: false,
  };
  const h = indeksKelayakhunian(unitDari(0), { termal: pendek });
  assert.equal(h.komponen.find((k) => k.komponen === 'termal')!.nilai, null);
});

test('F052: temuan sanitasi membuat unit TIDAK berstatus aman', () => {
  // `validasiUnit` hanya memeriksa kesahihan skema -- unit dengan septic
  // 3,4 m dari sumur lolos validasi skema dengan sempurna. Kalau tingkat
  // terburuk hanya diambil dari situ, 98% cluster akan tampil "aman".
  const h = semua();
  const aman = h.filter((x) => x.tingkatTerburuk === 'aman');
  assert.equal(aman.length, 0,
    `${aman.length} unit berstatus aman padahal septiknya terlalu dekat`);
});

test('F052 kriteria: indeks terhitung untuk 500 unit di bawah 2 detik', () => {
  const t0 = performance.now();
  const h = semua();
  const durasi = performance.now() - t0;
  assert.equal(h.length, 500);
  assert.ok(durasi < 2000, `${durasi.toFixed(0)} ms`);
  for (const x of h) {
    assert.ok(x.indeks >= 0 && x.indeks <= 100, `${x.unitId} indeks ${x.indeks}`);
    assert.ok(x.kelengkapanPersen > 0, `${x.unitId} kelengkapan nol`);
  }
});

// --- F091 -----------------------------------------------------------------

test('F091 aturan 2: agregat membawa DISTRIBUSI, bukan hanya rata-rata', () => {
  // Rata-rata 78 menyembunyikan 12 unit berindeks 40. Yang perlu ditindak
  // adalah 12 itu, jadi p10 dan terburuk wajib ada.
  const a = agregat('cluster', NAMA_CLUSTER, semua());
  assert.ok(a.distribusi.pita.length === 10);
  assert.equal(a.distribusi.pita.reduce((s, p) => s + p.jumlah, 0), 500);
  assert.ok(a.distribusi.terburuk <= a.distribusi.median);
  assert.ok(a.distribusi.p10 <= a.distribusi.p90);
  // Dan yang terburuk tidak tenggelam di rata-rata.
  assert.ok(a.distribusi.terburuk < a.distribusi.rata);
});

test('F091 aturan 5: kelengkapan tampil di setiap tingkat', () => {
  const h = hierarkiCluster(NAMA_CLUSTER, semua(), blokDari);
  assert.ok(h.cluster.kelengkapanRataPersen > 0);
  assert.ok(h.cluster.unitBelumSebanding > 0, 'tanpa sensor, semua masih sementara');
  for (const b of h.blok) {
    assert.ok(b.kelengkapanRataPersen > 0, `blok ${b.id} tanpa kelengkapan`);
  }
});

test('F091 aturan 1: agregasi ke atas otomatis, jumlah blok = jumlah cluster', () => {
  const h = hierarkiCluster(NAMA_CLUSTER, semua(), blokDari);
  const dariBlok = h.blok.reduce((s, b) => s + b.jumlahUnit, 0);
  assert.equal(dariBlok, h.cluster.jumlahUnit);
  assert.equal(h.blok.length, 5);
});

test('F091: temuan yang ada di hampir semua unit ditandai SISTEMIK', () => {
  // Pada kavling 72 m2 kepatuhan SNI 10 m secara geometris tidak mungkin,
  // jadi temuan septic muncul di hampir seluruh unit. Itu cacat standar tata
  // letak, dan alamatnya pengembang -- bukan daftar kunjungan tukang.
  const s = temuanSistemik(semua());
  assert.ok(s.length > 0, 'tidak ada temuan sistemik terdeteksi');
  assert.match(s[0]!.sebab, /septic/i);
  assert.ok(s[0]!.proporsi > AMBANG_SISTEMIK);
  assert.ok(s[0]!.proporsi > 0.9, `proporsi ${s[0]!.proporsi}`);
});

test('F092 aturan 3: daftar prioritas maksimal 12 baris', () => {
  const p = daftarPrioritas(semua());
  assert.ok(p.length <= 12, `${p.length} baris`);
  assert.ok(p.length > 0, 'daftar prioritas kosong');
});

test('F092 aturan 4: setiap baris prioritas menyebut sebab yang MEMBEDAKAN', () => {
  // Daftar 12 baris yang semuanya berbunyi "septic terlalu dekat" tidak
  // memberi tahu tukang harus ke rumah mana.
  const p = daftarPrioritas(semua());
  const sistemik = new Set(temuanSistemik(semua()).map((t) => t.sebab));

  for (const baris of p) {
    assert.ok(baris.sebabPembeda.length > 10, `${baris.unitId} tanpa sebab`);
    assert.ok(!sistemik.has(baris.sebabPembeda),
      `${baris.unitId} memakai sebab sistemik: ${baris.sebabPembeda}`);
  }
  // Dan sebabnya tidak seragam -- kalau seragam, bukan pembeda.
  assert.ok(new Set(p.map((x) => x.sebabPembeda)).size > 1);
});

test('F092 aturan 1: unit diurutkan oleh temuan TERBURUK, bukan indeks saja', () => {
  const buatan = [
    { ...indeksKelayakhunian(unitDari(0)), unitId: 'X-aman-90', indeks: 90, tingkatTerburuk: 'aman' as const, penyebabUtama: ['sebab unik aman'] },
    { ...indeksKelayakhunian(unitDari(0)), unitId: 'X-kritis-95', indeks: 95, tingkatTerburuk: 'kritis' as const, penyebabUtama: ['sebab unik kritis'] },
  ];
  const p = daftarPrioritas(buatan);
  // Indeks 95 tapi kritis harus di atas indeks 90 yang aman.
  assert.equal(p[0]!.unitId, 'X-kritis-95');
});

test('F091: distribusi menoleransi masukan kosong tanpa NaN', () => {
  const d = distribusi([]);
  assert.equal(d.rata, 0);
  assert.equal(d.median, 0);
  assert.ok(Number.isFinite(d.p10) && Number.isFinite(d.p90));
  const a = agregat('blok', 'kosong', []);
  assert.equal(a.jumlahUnit, 0);
  assert.equal(a.kelengkapanRataPersen, 0);
});

test('F091 kriteria: 500 unit teragregasi di bawah 2 detik', () => {
  const h = semua();
  const t0 = performance.now();
  hierarkiCluster(NAMA_CLUSTER, h, blokDari);
  const durasi = performance.now() - t0;
  assert.ok(durasi < 2000, `${durasi.toFixed(0)} ms`);
});
