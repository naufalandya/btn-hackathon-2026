import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buatKonfigurasiKepedulian,
  evaluasiAktivitasHarian,
  type KontakDarurat,
} from './anomali-perilaku.ts';

const kontakKeluarga: KontakDarurat[] = [
  { nama: 'Budi (Anak)', hubungan: 'anak', telepon: '08123456789' },
];

test('F047 aturan 4: sebelum 14 hari data historis, deteksi diam dan berstatus belum_cukup_data', () => {
  const cfg = buatKonfigurasiKepedulian('u-01', kontakKeluarga, 10); // baru 10 hari
  const hasil = evaluasiAktivitasHarian(cfg, { jamAwalAktif: 6, jamAkhirAktif: 21, ruanganUtama: ['r-kamar-1'] }, 11, 0, 300);

  assert.equal(hasil.anomali, false);
  assert.equal(hasil.keyakinan, 'belum_cukup_data');
  assert.equal(hasil.tujuanNotifikasi.length, 0);
});

test('F047 aturan 2 & 3: anomali memicu notifikasi faktual hanya ke keluarga tanpa istilah medis', () => {
  const cfg = buatKonfigurasiKepedulian('u-01', kontakKeluarga, 20); // 20 hari
  // Jam 11:00 siang, tidak ada pergerakan selama 300 menit (5 jam sejak jam 06:00)
  const hasil = evaluasiAktivitasHarian(cfg, { jamAwalAktif: 6, jamAkhirAktif: 21, ruanganUtama: ['r-kamar-1'] }, 11, 0, 300);

  assert.equal(hasil.anomali, true);
  assert.equal(hasil.keyakinan, 'tinggi');
  assert.equal(hasil.tujuanNotifikasi.length, 1);
  assert.equal(hasil.tujuanNotifikasi[0]!.nama, 'Budi (Anak)');

  // Verifikasi nol istilah medis (F047 aturan 3)
  assert.match(hasil.pesanPemberitahuan!, /Tidak ada pergerakan terdeteksi/);
  assert.doesNotMatch(hasil.pesanPemberitahuan!, /sakit|pingsan|stroke|darurat medis|gejala/i);
});
