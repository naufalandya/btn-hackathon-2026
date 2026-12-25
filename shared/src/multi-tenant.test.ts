import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buatSesiTukang,
  periksaSesiTukang,
  buatCatatanAuditAkses,
  periksaPagar,
  filterClusterAksesPeran,
  type InfoCluster,
} from './index.ts';

const UNIT = 'BTN-CLS01-A014';
const T0 = 1_700_000_000_000;

test('F009 aturan 1: Developer dan Bank mencoba membaca telemetri mentah satu unit ditolak oleh pagar', () => {
  const cekDev = periksaPagar('developer', 'baca');
  assert.equal(cekDev.diizinkan, false);
  assert.match(cekDev.alasan, /Peran developer tidak berhak/);

  const cekBank = periksaPagar('bank', 'baca');
  assert.equal(cekBank.diizinkan, false);
  assert.match(cekBank.alasan, /Peran bank tidak berhak/);

  // Penghuni sendiri diizinkan membaca unit miliknya
  const cekPenghuni = periksaPagar('penghuni', 'baca');
  assert.equal(cekPenghuni.diizinkan, true);
});

test('F009 aturan 2: Sesi akses tukang memiliki batas waktu dan kedaluwarsa otomatis', () => {
  const sesi = buatSesiTukang(UNIT, 'tk-08', 'Pak Slamet', 120, 'Perbaikan keran air dapur', T0);
  assert.equal(sesi.unitId, UNIT);
  assert.equal(sesi.aktif, true);

  // 1. Pada menit ke-30: sesi masih sah, sisa 90 menit
  const cek1 = periksaSesiTukang(sesi, T0 + 30 * 60_000);
  assert.equal(cek1.valid, true);
  assert.equal(cek1.sisaMenit, 90);

  // 2. Pada menit ke-120: kedaluwarsa tepat waktu
  const cek2 = periksaSesiTukang(sesi, T0 + 120 * 60_000);
  assert.equal(cek2.valid, false);
  assert.match(cek2.alasan, /kedaluwarsa otomatis/);

  // 3. Pada menit ke-150: tetap tidak sah
  const cek3 = periksaSesiTukang(sesi, T0 + 150 * 60_000);
  assert.equal(cek3.valid, false);

  // 4. Penghuni mencabut sesi secara manual
  sesi.aktif = false;
  const cek4 = periksaSesiTukang(sesi, T0 + 10 * 60_000);
  assert.equal(cek4.valid, false);
  assert.match(cek4.alasan, /dicabut oleh penghuni/);
});

test('F009 aturan 3: Catatan audit log menyimpan setiap upaya akses lintas peran untuk transparansi penghuni', () => {
  const audit1 = buatCatatanAuditAkses(
    UNIT,
    'developer',
    'admin-dev-pt-adhi',
    'baca_telemetri_mentah',
    false,
    'Ditolak: Developer hanya memiliki akses agregat portofolio (F009 aturan 1).',
    T0 + 1000,
  );
  assert.equal(audit1.berhasil, false);
  assert.equal(audit1.peranAkses, 'developer');
  assert.match(audit1.alasan, /Developer hanya memiliki akses agregat/);

  const audit2 = buatCatatanAuditAkses(
    UNIT,
    'tukang',
    'tk-08-slamet',
    'baca_skema_pipa',
    true,
    'Diizinkan melalui sesi kerja aktif nomor sesi-tk-08.',
    T0 + 2000,
  );
  assert.equal(audit2.berhasil, true);
  assert.equal(audit2.peranAkses, 'tukang');
});

test('F009 aturan 5: Isolasi tenant cluster mencegah kebocoran antar pengembang', () => {
  const mockClusters: InfoCluster[] = [
    {
      clusterId: 'CLS-01',
      nama: 'Griya Harapan',
      kota: 'Bekasi',
      developerId: 'dev-perkasa',
      hasilUnit: [],
    },
    {
      clusterId: 'CLS-02',
      nama: 'Permata Asri',
      kota: 'Karawang',
      developerId: 'dev-bumi-indah',
      hasilUnit: [],
    },
  ];

  // Developer A hanya melihat Griya Harapan
  const hasilDevA = filterClusterAksesPeran(mockClusters, 'developer', 'dev-perkasa');
  assert.equal(hasilDevA.length, 1);
  assert.equal(hasilDevA[0]!.nama, 'Griya Harapan');
  assert.equal(hasilDevA.some((c) => c.developerId === 'dev-bumi-indah'), false);

  // Developer B hanya melihat Permata Asri
  const hasilDevB = filterClusterAksesPeran(mockClusters, 'developer', 'dev-bumi-indah');
  assert.equal(hasilDevB.length, 1);
  assert.equal(hasilDevB[0]!.nama, 'Permata Asri');
  assert.equal(hasilDevB.some((c) => c.developerId === 'dev-perkasa'), false);
});
