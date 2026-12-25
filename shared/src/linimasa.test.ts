import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  kelompokkanEventKeInsiden,
  filterLinimasaPeran,
  formatWaktuLinimasa,
  type EventLinimasa,
} from './linimasa.ts';

const T0 = 1700000000000;

test('F045 aturan 1 & 2: rangkaian event terkait dikelompokkan menjadi 1 baris insiden', () => {
  const events: EventLinimasa[] = [
    {
      id: 'e1',
      ts: T0,
      kategori: 'keselamatan',
      tingkat: 'waspada',
      sumber: 'fisik',
      insidenId: 'ins-gas-01',
      narasi: 'Konsentrasi gas LPG terdeteksi naik ke 320 ppm di Dapur',
      ruanganId: 'r-dapur',
      dataSnapshot: { gasPpm: 320 },
    },
    {
      id: 'e2',
      ts: T0 + 15000,
      kategori: 'keselamatan',
      tingkat: 'kritis',
      sumber: 'fisik',
      insidenId: 'ins-gas-01',
      narasi: 'Gas LPG mencapai ambang kritis 450 ppm! Alarm buzzer aktif',
      ruanganId: 'r-dapur',
      dataSnapshot: { gasPpm: 450, buzzer: true },
    },
    {
      id: 'e3',
      ts: T0 + 20000,
      kategori: 'keselamatan',
      tingkat: 'kritis',
      sumber: 'fisik',
      insidenId: 'ins-gas-01',
      narasi: 'Mitigasi otomatis F036: Sirkuit non-penerangan diputus',
      ruanganId: 'r-dapur',
      dataSnapshot: { sirkuitDapurMcb: 0 },
    },
    {
      id: 'e4',
      ts: T0 + 45000,
      kategori: 'keselamatan',
      tingkat: 'info',
      sumber: 'fisik',
      insidenId: 'ins-gas-01',
      narasi: 'Penghuni mengakui alarm gas. Situasi kembali terkendali normal',
      ruanganId: 'r-dapur',
      dataSnapshot: { diakui: true },
    },
  ];

  const hasil = kelompokkanEventKeInsiden(events);
  // Harus jadi tepat 1 insiden terkelompok, bukan 4 baris terpisah
  assert.equal(hasil.length, 1);
  const ins = hasil[0]!;
  assert.equal(ins.id, 'ins-gas-01');
  assert.equal(ins.tingkat, 'kritis');
  assert.equal(ins.events.length, 4);
  assert.equal(ins.sumber, 'fisik');
  assert.equal(ins.bisaDiputarUlang, true);
  assert.equal(ins.statusSelesai, true);
  assert.ok(ins.ringkasan.includes('4 rentetan peristiwa'));
});

test('F045 aturan 3: sumber simulasi ditandai bila salah satu sub-event adalah simulasi', () => {
  const events: EventLinimasa[] = [
    {
      id: 'e-sim-1',
      ts: T0,
      kategori: 'kelistrikan',
      tingkat: 'kritis',
      sumber: 'simulasi',
      insidenId: 'ins-listrik-sim',
      narasi: 'Simulasi korsleting segmen c-outlet#2 terdeteksi',
      dataSnapshot: { impedansi: 0.2 },
    },
    {
      id: 'e-sim-2',
      ts: T0 + 5000,
      kategori: 'kelistrikan',
      tingkat: 'waspada',
      sumber: 'simulasi',
      insidenId: 'ins-listrik-sim',
      narasi: 'MCB 6A trip membuka kontak',
    },
  ];

  const hasil = kelompokkanEventKeInsiden(events);
  assert.equal(hasil.length, 1);
  assert.equal(hasil[0]!.sumber, 'simulasi');
});

test('F045 aturan 5: filter linimasa peran menjaga privasi aktivitas harian penghuni', () => {
  const daftarInsiden = kelompokkanEventKeInsiden([
    // 1. Aktivitas harian penghuni (privasi)
    {
      id: 'e-harian-1',
      ts: T0 + 1000,
      kategori: 'keamanan',
      tingkat: 'info',
      sumber: 'fisik',
      narasi: 'Pintu depan dibuka oleh penghuni',
    },
    {
      id: 'e-harian-2',
      ts: T0 + 2000,
      kategori: 'perawatan',
      tingkat: 'info',
      sumber: 'fisik',
      narasi: 'Smart plug rice cooker dinyalakan',
    },
    // 2. Insiden keselamatan
    {
      id: 'e-aman-1',
      ts: T0 + 3000,
      kategori: 'keselamatan',
      tingkat: 'kritis',
      sumber: 'fisik',
      insidenId: 'ins-api-01',
      narasi: 'Asap terdeteksi melebihi ambang batas di Kamar Depan',
    },
  ]);

  // Penghuni dapat melihat semua 3 insiden
  const lihatPenghuni = filterLinimasaPeran(daftarInsiden, 'penghuni');
  assert.equal(lihatPenghuni.length, 3);

  // Pengelola cluster HANYA melihat insiden keselamatan (tidak melihat buka pintu / rice cooker)
  const lihatPengelola = filterLinimasaPeran(daftarInsiden, 'pengelola');
  assert.equal(lihatPengelola.length, 1);
  assert.equal(lihatPengelola[0]!.kategori, 'keselamatan');

  // Developer HANYA melihat keselamatan
  const lihatDeveloper = filterLinimasaPeran(daftarInsiden, 'developer');
  assert.equal(lihatDeveloper.length, 1);
  assert.equal(lihatDeveloper[0]!.kategori, 'keselamatan');
});

test('F045 formatWaktuLinimasa memformat jam dan menit dengan benar', () => {
  const ts = new Date('2026-11-20T19:42:15').getTime();
  const formatted = formatWaktuLinimasa(ts);
  assert.equal(formatted, '19:42:15');
});
