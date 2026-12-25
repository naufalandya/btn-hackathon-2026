/**
 * F026 - topologi sirkuit dan lokalisasi titik gangguan.
 *
 * Yang diuji di sini bukan "apakah kodenya jalan", tapi apakah klaimnya jujur:
 * rentang yang dilaporkan harus BENAR-BENAR memuat gangguannya, dan harus
 * melebar sendiri ketika buktinya kurang.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '@sigap/fixtures';
import type { Sirkuit, Titik2D } from './schema.ts';
import { tepiDenah } from './geometry.ts';
import {
  bangunTopologi, bebanHilir, idSegmen, jarak3D, narasiLokalisasi, proyeksi, rentangTersangka,
  segmenHilir, type BuktiBeban,
} from './topologi.ts';

const PANEL = TIPE36_V1.panelBaku!.posisi;
const sirkuit = (id: string): Sirkuit =>
  TIPE36_V1.sirkuitBaku.find((c) => c.id === id)!;

const topo = (id: string) => bangunTopologi(sirkuit(id), PANEL);

test('F026: seluruh segmen 4 sirkuit baku bisa dirunut sampai panel', () => {
  for (const c of TIPE36_V1.sirkuitBaku) {
    const t = bangunTopologi(c, PANEL);
    assert.deepEqual(t.segmenTerputus, [],
      `${c.id} punya segmen yang tidak nyambung ke panel`);
    assert.deepEqual(t.bebanTanpaKabel, [],
      `${c.id} punya titik beban tanpa kabel di dekatnya`);
    assert.equal(t.segmen.length, c.segmen.length);
    // Tepat satu akar: satu sirkuit satu titik keluar dari panel.
    assert.equal(t.segmen.filter((s) => s.indukId === null).length, 1, c.id);
  }
});

test('F026: tap di TENGAH segmen terunut, bukan hanya sambungan ujung', () => {
  // c-outlet: kamar 1 dan kamar 2 di-tap dari tengah jalur lantai ruang tamu,
  // persis seperti instalasi nyata. Kalau hanya ujung yang dicocokkan, kedua
  // cabang ini akan jadi segmen terputus.
  const t = topo('c-outlet');
  const kamar1 = t.segmen.find((s) => s.id === idSegmen('c-outlet', 2))!;
  const kamar2 = t.segmen.find((s) => s.id === idSegmen('c-outlet', 3))!;

  assert.equal(kamar1.indukId, idSegmen('c-outlet', 1));
  assert.equal(kamar2.indukId, idSegmen('c-outlet', 1));
  // Dua tap terpisah 0,2 m harus tetap jadi dua jarak yang berbeda.
  assert.ok(Math.abs(kamar1.jarakPanelMulaiM - kamar2.jarakPanelMulaiM - -0.2) < 1e-6,
    `tap menyatu: ${kamar1.jarakPanelMulaiM} vs ${kamar2.jarakPanelMulaiM}`);
});

test('F026: jarak dari panel adalah panjang KABEL, bukan jarak lurus', () => {
  // Pompa ada di kamar mandi. Garis lurus panel->pompa jauh lebih pendek
  // daripada kabelnya, yang memutar lewat lantai ruang tamu. Tukang membobok
  // mengikuti kabel, jadi angka yang benar adalah panjang kabel.
  const t = topo('c-pompa');
  const ujung = t.segmen[t.segmen.length - 1]!;
  const lurus = Math.hypot(
    ujung.ke[0] - PANEL[0], ujung.ke[1] - PANEL[1], ujung.ke[2] - PANEL[2]);

  assert.ok(ujung.jarakPanelAkhirM > lurus + 1,
    `kabel ${ujung.jarakPanelAkhirM.toFixed(2)} m harus jauh lebih panjang dari garis lurus ${lurus.toFixed(2)} m`);
});

test('F026: beban di persimpangan dipasok segmen yang lebih dekat panel', () => {
  // Lampu ruang tamu persis di titik percabangan plafon. Lampu itu menyala
  // karena kabel yang SAMPAI ke situ, bukan karena cabang sesudahnya.
  const t = topo('c-penerangan');
  const pemasok = t.segmen.find((s) => s.titikBebanId.includes('t-lampu-tamu'))!;
  assert.equal(pemasok.id, idSegmen('c-penerangan', 1));
});

test('F026 aturan 1: titik beban normal di hilir MEMBATALKAN segmen itu', () => {
  const t = topo('c-outlet');
  const bukti: BuktiBeban[] = [
    { titikBebanId: 't-outlet-kamar-1', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-outlet-tamu-1', status: 'normal', asal: 'laporan_penghuni' },
  ];
  const r = rentangTersangka(t, bukti);

  assert.ok(r.konsisten);
  // Outlet ruang tamu masih normal, jadi daya lewat jalur lantai dengan baik.
  // Yang tersisa hanya cabang kamar 1.
  assert.deepEqual(r.segmenId, [idSegmen('c-outlet', 2)]);
  assert.deepEqual(r.ruangan, ['r-kamar-1']);
  assert.ok(!r.segmenId.includes(idSegmen('c-outlet', 1)));
});

test('F026 aturan 2: bukti lebih sedikit menghasilkan rentang lebih LEBAR', () => {
  const t = topo('c-outlet');
  const lengkap = rentangTersangka(t, [
    { titikBebanId: 't-outlet-kamar-1', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-outlet-tamu-1', status: 'normal', asal: 'laporan_penghuni' },
  ]);
  const seadanya = rentangTersangka(t, [
    { titikBebanId: 't-outlet-kamar-1', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-outlet-tamu-1', status: 'tidak_terpantau', asal: 'laporan_penghuni' },
  ]);

  const lebar = (r: typeof lengkap) => r.jarakPanelMaksM - r.jarakPanelMinM;
  assert.ok(seadanya.segmenId.length > lengkap.segmenId.length);
  assert.ok(lebar(seadanya) > lebar(lengkap),
    'rentang tanpa bukti pembatas harus lebih lebar, bukan sama');
  // Yang penting: rentang lebar tetap MEMUAT jawaban yang benar.
  assert.ok(seadanya.segmenId.includes(idSegmen('c-outlet', 2)));
});

test('F026 aturan 2: rentang selalu memuat segmen yang benar-benar terganggu', () => {
  // Uji menyeluruh: untuk SETIAP segmen di setiap sirkuit, bangkitkan bukti
  // yang konsisten dengan gangguan di segmen itu, lalu pastikan lokalisasi
  // tidak pernah melewatkannya. Ini yang menahan klaim presisi tetap jujur.
  for (const c of TIPE36_V1.sirkuitBaku) {
    const t = bangunTopologi(c, PANEL);
    for (const target of t.segmen) {
      const terganggu = new Set(bebanHilir(t, target.id));
      if (terganggu.size === 0) continue; // tanpa beban hilir tidak ada bukti

      const bukti: BuktiBeban[] = c.titikBeban.map((tb) => ({
        titikBebanId: tb.id,
        status: terganggu.has(tb.id) ? 'terganggu' : 'normal',
        asal: 'simulasi',
      }));
      const r = rentangTersangka(t, bukti);

      assert.ok(r.konsisten, `${target.id}: bukti lengkap tapi dinyatakan tidak konsisten`);
      assert.ok(r.segmenId.includes(target.id),
        `${target.id} hilang dari rentang [${r.segmenId}]`);
      assert.ok(r.jarakPanelMinM <= target.jarakPanelMulaiM + 1e-6);
      assert.ok(r.jarakPanelMaksM >= target.jarakPanelAkhirM - 1e-6);
    }
  }
});

test('F026: bukti yang mustahil dinyatakan TIDAK KONSISTEN, bukan ditebak', () => {
  const t = topo('c-penerangan');
  // Lampu kamar 1 terganggu tapi lampu ruang tamu -- yang ada di HULU-nya --
  // normal, sementara lampu dapur juga terganggu. Tidak ada satu segmen pun
  // yang bisa menjelaskan ini. Jawaban yang benar adalah mengaku.
  const r = rentangTersangka(t, [
    { titikBebanId: 't-lampu-kamar-1', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-lampu-dapur', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-lampu-tamu', status: 'normal', asal: 'laporan_penghuni' },
  ]);

  assert.equal(r.konsisten, false);
  assert.deepEqual(r.segmenId, []);
  assert.match(r.catatan, /tidak konsisten/i);
  assert.match(narasiLokalisasi(r), /diverifikasi di lapangan/i);
});

test('F026: tanpa satu pun beban terganggu, segmen TIDAK ditunjuk', () => {
  // Sensor di panel hanya bisa menunjuk sirkuit. Mengarang segmen dari situ
  // adalah presisi palsu, dan itu yang paling cepat dibantai juri teknis.
  const r = rentangTersangka(topo('c-dapur'), [
    { titikBebanId: 't-outlet-kulkas', status: 'normal', asal: 'sensor' },
  ]);
  assert.equal(r.konsisten, false);
  assert.deepEqual(r.segmenId, []);
  assert.match(r.catatan, /[Ss]irkuit bisa ditunjuk, segmen tidak/);
});

test('F026 aturan 3: narasi menyebut jarak dari panel, jalur, dan ruangan', () => {
  const t = topo('c-dapur');
  const nama = new Map(TIPE36_V1.ruangan.map((r) => [r.id, r.nama]));
  const r = rentangTersangka(t, [
    { titikBebanId: 't-outlet-kulkas', status: 'terganggu', asal: 'laporan_penghuni' },
    { titikBebanId: 't-outlet-dapur-1', status: 'terganggu', asal: 'laporan_penghuni' },
  ]);
  const narasi = narasiLokalisasi(r, nama, 'Dapur');

  assert.ok(r.konsisten);
  assert.match(narasi, / m dari panel/, 'wajib ada jarak dalam meter');
  assert.match(narasi, /dinding|plafon|lantai|tanam/, 'wajib ada jalur kabel');
  assert.match(narasi, /Dapur/, 'wajib pakai nama yang dikenal penghuni, bukan id');
  assert.ok(!narasi.includes('r-dapur'), 'id internal tidak boleh bocor ke narasi');
});

test('F026 aturan 2: narasi laporan penghuni TIDAK mengaku hasil ukur', () => {
  const r = rentangTersangka(topo('c-pompa'), [
    { titikBebanId: 't-pompa', status: 'terganggu', asal: 'laporan_penghuni' },
  ]);
  assert.match(narasiLokalisasi(r), /bukan hasil ukur/);
});

// --- F129 ------------------------------------------------------------------

test('F129: setiap titik beban benar-benar disambung, bukan sekadar "dekat"', () => {
  // Mode jalur instalasi (F128) membuat dinding tembus pandang justru supaya
  // ini kelihatan: kalau kabelnya cuma "cukup dekat" (di bawah toleransi
  // F026), yang muncul adalah kotak lampu/outlet yang mengambang, bukan
  // instalasi nyata. Ambang di sini jauh lebih ketat daripada toleransi
  // diagnosa F026 -- ini soal apa yang KELIHATAN, bukan apa yang masih bisa
  // didiagnosis.
  const AMBANG_TERSAMBUNG_M = 0.03;
  for (const c of TIPE36_V1.sirkuitBaku) {
    for (const tb of c.titikBeban) {
      // Jarak ke GARIS segmen (diklem), bukan hanya ke dua ujungnya: tap di
      // tengah jalur (F026, instalasi nyata) sama sahnya dengan disambung di
      // ujung -- yang tidak boleh terjadi adalah device yang tidak ada satu
      // pun segmen lewat dekat posisinya sama sekali.
      const terdekat = Math.min(...c.segmen.map((s) => proyeksi(tb.posisi, s.dari, s.ke).jarak));
      assert.ok(terdekat < AMBANG_TERSAMBUNG_M,
        `${c.id}/${tb.id} mengambang ${terdekat.toFixed(2)} m dari segmen terdekat`);
    }
  }
});

/** Jarak tegak lurus 2D titik ke segmen garis, tanpa dijepit toleransi snapping F011. */
function jarakKeGaris(p: Titik2D, a: Titik2D, b: Titik2D): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

test('F130: ujung segmen berjalur "dinding" benar-benar menempel dinding, bukan melayang', () => {
  // Bug nyata (sesi ini): panel dan riser utamanya dipatok di x=0,25 -- 17,5 cm
  // dari permukaan dinding barat (yang hanya setebal 0,15 m) -- dan itu tidak
  // kelihatan sampai F128 membuat dinding tembus pandang. Ambang sedikit di
  // atas tebal dinding (0,15 m) supaya kotak yang pas flush dengan permukaan
  // dalam tidak gagal karena pembulatan -- ini soal menangkap "melayang di
  // ruang kosong", bukan menuntut presisi milimeter ke permukaan.
  //
  // Yang diperiksa adalah `ke` (ujung tempat segmen itu BERHENTI -- biasanya
  // di kotak/outlet/panel) dan `dari` HANYA pada segmen akar (indukId null).
  // Titik `dari` pada segmen tap (anak) sengaja dilewatkan: titik itu adalah
  // sambungan ke jalur induknya sendiri (lantai/plafon), bukan klaim "ini di
  // dalam dinding" yang berdiri sendiri.
  const AMBANG_M = 0.16;
  const tepi = tepiDenah(TIPE36_V1.ruangan);
  const dekatDinding = (p: Titik2D) => tepi.some((t) => jarakKeGaris(p, t.dari, t.ke) < AMBANG_M);
  const panel = TIPE36_V1.panelBaku!.posisi;

  for (const c of TIPE36_V1.sirkuitBaku) {
    const topo = bangunTopologi(c, panel);
    for (const s of topo.segmen) {
      if (s.jalur !== 'dinding') continue;
      const titik: Array<readonly [number, number, number]> = [s.ke];
      if (s.indukId === null) titik.push(s.dari);
      for (const t of titik) {
        const p2d: Titik2D = [t[0], t[1]];
        assert.ok(dekatDinding(p2d),
          `${c.id}: titik [${t.join(',')}] berjalur 'dinding' tapi tidak dekat dinding manapun`);
      }
    }
  }
});

test('F026: segmenHilir memuat dirinya sendiri dan seluruh keturunan', () => {
  const t = topo('c-penerangan');
  const akar = t.segmen.find((s) => s.indukId === null)!;
  assert.equal(segmenHilir(t, akar.id).length, t.segmen.length);

  const daun = t.segmen.find((s) => s.id === idSegmen('c-penerangan', 2))!;
  assert.deepEqual(segmenHilir(t, daun.id), [daun.id]);
});
