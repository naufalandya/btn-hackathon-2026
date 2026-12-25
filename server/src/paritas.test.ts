import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { VERSI_PROTOKOL, type PesanTelemetri } from '@sigap/shared';
import { Hub } from './hub.ts';

const UNIT = 'BTN-CLS01-A014';
const SLOT = 's-dapur-utama';

/**
 * F114 - KLAIM TEKNIS UTAMA.
 *
 * Kalimat yang akan diucapkan ke juri: "satu node ini fisik, sembilan
 * tersimulasi, dan backend tidak bisa membedakannya."
 * Test di file ini yang membuat kalimat itu benar.
 */

/** Deret telemetri identik yang akan dilewatkan ke dua jenis node. */
const DERET: PesanTelemetri[] = [
  { ts: 1_000, metrik: 'gas_lpg_ppm', nilai: 120, mutu: 'ok' },
  { ts: 2_000, metrik: 'gas_lpg_ppm', nilai: 850, mutu: 'ok' },
  { ts: 3_000, metrik: 'gas_lpg_ppm', nilai: 2400, mutu: 'ok' },
  { ts: 4_000, metrik: 'suhu_c', nilai: 34.2, mutu: 'ok' },
  { ts: 5_000, metrik: 'gas_lpg_ppm', nilai: 3800, mutu: 'curiga' },
];

function jalankan(sumber: 'fisik' | 'simulasi') {
  const h = new Hub([UNIT]);
  const deviceId = `${sumber}-01`;
  const hasil = h.registry.daftar({
    deviceId, unitId: UNIT, slotId: SLOT, sumber,
    firmware: sumber === 'fisik' ? '0.3.1' : '0.3.1-sim',
    versiProtokol: VERSI_PROTOKOL,
    kapabilitas: [
      { jenis: 'sensor', metrik: 'gas_lpg_ppm', interval: 2 },
      { jenis: 'sensor', metrik: 'suhu_c', interval: 10 },
      { jenis: 'aktuator', aksi: 'buzzer', nilai: ['on', 'off'] },
    ],
  });
  assert.ok(hasil.ok, hasil.alasan);

  for (const t of DERET) {
    const r = h.registry.telemetri(deviceId, t);
    assert.ok(r.ok, `${sumber}: ${r.alasan}`);
  }
  const siap = h.registry.siapkanPerintah(deviceId, 'buzzer', 'on', `cmd-${sumber}`, 10);
  assert.ok(siap.ok, siap.alasan);
  h.registry.ack(deviceId, { cmdId: `cmd-${sumber}`, hasil: 'ok', nilaiAkhir: 'on', ts: 6_000 });

  return { hub: h, deviceId };
}

test('F114: telemetri identik menghasilkan event identik, kecuali label sumber', () => {
  const f = jalankan('fisik');
  const s = jalankan('simulasi');

  const normalkan = (hub: Hub, deviceId: string) =>
    hub.bus.cari({ deviceId, jenis: 'telemetry' })
      .map(({ ts, jenis, metrik, nilai, mutu }) => ({ ts, jenis, metrik, nilai, mutu }));

  const dariFisik = normalkan(f.hub, f.deviceId);
  const dariSimulasi = normalkan(s.hub, s.deviceId);

  assert.equal(dariFisik.length, DERET.length);
  assert.deepEqual(dariFisik, dariSimulasi,
    'keluaran jalur data harus identik untuk node fisik dan simulasi');
});

test('F114: label sumber tetap terbawa dan bisa dipisah kembali (F008 aturan 1)', () => {
  const f = jalankan('fisik');
  const s = jalankan('simulasi');
  assert.ok(f.hub.bus.cari({ sumber: 'fisik', jenis: 'telemetry' }).length === DERET.length);
  assert.ok(f.hub.bus.cari({ sumber: 'simulasi', jenis: 'telemetry' }).length === 0);
  assert.ok(s.hub.bus.cari({ sumber: 'simulasi', jenis: 'telemetry' }).length === DERET.length);
  assert.ok(s.hub.bus.cari({ sumber: 'fisik', jenis: 'telemetry' }).length === 0);
});

test('F114: jalur perintah dan ack berperilaku identik', () => {
  const f = jalankan('fisik');
  const s = jalankan('simulasi');
  const ambil = (hub: Hub, deviceId: string) =>
    hub.bus.cari({ deviceId }).filter((e) => e.jenis === 'cmd' || e.jenis === 'ack')
      .map((e) => ({ jenis: e.jenis, aksi: e.data?.aksi ?? null, hasil: e.data?.hasil ?? null }));
  assert.deepEqual(ambil(f.hub, f.deviceId), ambil(s.hub, s.deviceId));

  const rf = f.hub.ringkasan(UNIT)[0]!;
  const rs = s.hub.ringkasan(UNIT)[0]!;
  assert.deepEqual(rf.reported, rs.reported);
  assert.deepEqual(rf.drift, rs.drift);
  assert.equal(rf.status, rs.status);
});

test('F114 aturan 3: node simulasi bisa GAGAL, bukan selalu sempurna', () => {
  const h = new Hub([UNIT]);
  h.isiSlotDenganSimulasi(UNIT, {
    's-garasi': { abaikanPerintah: true },
    's-dapur-utama': { mutuCuriga: true },
    's-kamar-1': { mati: true },
  });
  h.tick(Date.now());

  // Mengabaikan perintah -> drift.
  h.kirimPerintah(`sim-${UNIT}-s-garasi`, 'set_servo', 0, 1);
  h.registry.periksaKedaluwarsa(Date.now() + 2000);
  assert.equal(h.ringkasan(UNIT).find((x) => x.slotId === 's-garasi')!.status, 'drift');

  // Mutu curiga mengalir ke event (F037).
  const curiga = h.bus.cari({ deviceId: `sim-${UNIT}-s-dapur-utama`, jenis: 'telemetry' });
  assert.ok(curiga.length > 0);
  assert.ok(curiga.every((e) => e.mutu === 'curiga'));

  // Node mati tidak pernah mendaftar.
  assert.equal(h.ringkasan(UNIT).some((x) => x.slotId === 's-kamar-1'), false);
});

/**
 * F114 aturan 1 (ditegakkan, bukan diandalkan niat baik):
 * TIDAK ADA cabang kode berdasarkan `sumber` di jalur pemrosesan data.
 *
 * Pengecualian wajib ditandai `paritas-ok:` beserta alasannya, supaya setiap
 * pengecualian bisa diaudit dan tidak tumbuh diam-diam.
 */
test('F114 aturan 1: nol cabang kode berdasarkan sumber di jalur data', () => {
  const akar = join(import.meta.dirname, '..', '..');
  const jalurData = [join(akar, 'server', 'src'), join(akar, 'shared', 'src')];
  const pola = [
    /if\s*\([^)]*\bsumber\b\s*===/,
    /if\s*\([^)]*\bsumber\b\s*!==/,
    /\bsumber\s*===\s*['"]fisik['"]\s*\?/,
    /\bsumber\s*===\s*['"]simulasi['"]\s*\?/,
  ];
  const pelanggaran: string[] = [];

  for (const dir of jalurData) {
    for (const nama of readdirSync(dir)) {
      if (!nama.endsWith('.ts') || nama.endsWith('.test.ts')) continue;
      const semua = readFileSync(join(dir, nama), 'utf8').split(/\r?\n/);
      semua.forEach((baris, i) => {
        if (!pola.some((p) => p.test(baris))) return;
        // Penanda boleh di baris itu sendiri atau dua baris sebelumnya.
        const konteks = [baris, semua[i - 1] ?? '', semua[i - 2] ?? ''].join(' ');
        if (konteks.includes('paritas-ok:')) return;
        pelanggaran.push(`${nama}:${i + 1}  ${baris.trim()}`);
      });
    }
  }
  assert.deepEqual(pelanggaran, [],
    'cabang berdasarkan `sumber` di jalur data harus ditandai `paritas-ok:` beserta alasannya');
});

test('F114: penanda paritas-ok hanya dipakai di tempat yang benar-benar perlu', () => {
  const akar = join(import.meta.dirname, '..', '..');
  let jumlah = 0;
  for (const dir of [join(akar, 'server', 'src'), join(akar, 'shared', 'src')]) {
    for (const nama of readdirSync(dir)) {
      if (!nama.endsWith('.ts') || nama.endsWith('.test.ts')) continue;
      const isi = readFileSync(join(dir, nama), 'utf8');
      jumlah += (isi.match(/paritas-ok:/g) ?? []).length;
    }
  }
  // Dua pengecualian sah: pemisahan agregat (F008) dan penjagaan sumber (F004).
  // Kalau angka ini naik, tinjau ulang -- jangan diam-diam dinaikkan.
  assert.equal(jumlah, 2, `penanda paritas-ok ada ${jumlah}, harap tinjau bila bertambah`);
});
