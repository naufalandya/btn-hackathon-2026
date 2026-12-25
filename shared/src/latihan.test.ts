import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mulaiSesiLatihan, catatAksiLatihan, selesaikanSesiLatihan, agregatPartisipasiKlaster,
} from './latihan.ts';

test('F038 aturan 1: mode latihan selalu menampilkan banner dan mematikan eskalasi eksternal', () => {
  const sesi = mulaiSesiLatihan('u-01', 'sken-gas-01', 'gas_lpg');
  assert.match(sesi.bannerLatihan, /LATIHAN DARURAT/);
  assert.equal(sesi.eskalasiEksternalAktif, false, 'Eskalasi eksternal wajib nonaktif saat latihan');
});

test('F038 aturan 2: pola buzzer latihan berbeda dari alarm nyata', () => {
  const sesi = mulaiSesiLatihan('u-01', 'sken-gas-01', 'gas_lpg');
  assert.equal(sesi.polaBuzzer, 'latihan_beep_intermiten_lambat');
});

test('F038 aturan 3: kesalahan fatal menyalakan sakelar saat gas terdeteksi dan menggagalkan kelulusan', () => {
  const t0 = 1732150000000;
  let sesi = mulaiSesiLatihan('u-01', 'sken-gas-01', 'gas_lpg', t0);

  // Penghuni salah tindakan: menyalakan sakelar lampu
  sesi = catatAksiLatihan(sesi, { ts: t0 + 10000, jenis: 'nyalakan_sakelar', ruangan: 'r-dapur' });
  // Kemudian keluar lewat pintu depan
  sesi = catatAksiLatihan(sesi, { ts: t0 + 40000, jenis: 'evakuasi_pintu_depan' });

  const hasil = selesaikanSesiLatihan(sesi, t0 + 45000);
  assert.equal(hasil.kesalahanFatal, true);
  assert.equal(hasil.lulus, false);
  assert.match(hasil.catatanEdukasi.join(' '), /sakelar listrik saat kebocoran gas/i);
});

test('F038 aturan 4: pengelola hanya melihat total partisipasi, bukan nilai individu', () => {
  const t0 = 1732150000000;
  const sesi1 = mulaiSesiLatihan('u-01', 'sken-gas', 'gas_lpg', t0);
  const sesi2 = mulaiSesiLatihan('u-02', 'sken-gas', 'gas_lpg', t0);

  const ringkasan = agregatPartisipasiKlaster('Griya Harapan', '2026-11', [sesi1, sesi2]);
  assert.equal(ringkasan.totalPesertaLatihan, 2);
  assert.equal((ringkasan as any).daftarNilai, undefined, 'Tidak boleh ada rincian nilai individual');
});
