import test from 'node:test';
import assert from 'node:assert/strict';
import { bentukLaporanBerkala } from './laporan-berkala.ts';

// ============================================================================
// F106: LAPORAN BERKALA & RINGKASAN KONDISI
// ============================================================================

test('F106 aturan 1: laporan kosong tanpa peristiwa penting tidak terkirim', () => {
  const hasil = bentukLaporanBerkala({
    unitId: 'unit-01',
    jenis: 'mingguan',
    tanggalLaporan: '2026-11-23',
    statusKeselamatan: 'aman',
  });

  assert.equal(hasil.kirimLaporan, false, 'Laporan kosong dilarang dikirim');
  assert.match(hasil.alasanTidakKirim!, /tidak ada perubahan atau peristiwa penting/i);
});

test('F106 aturan 2 & 3: laporan mingguan maksimal 5 butir dan menyertakan pencapaian positif bila ada', () => {
  const hasil = bentukLaporanBerkala({
    unitId: 'unit-01',
    jenis: 'mingguan',
    tanggalLaporan: '2026-11-23',
    statusKeselamatan: 'aman',
    proyeksiTagihanListrikRp: 135000,
    perubahanTagihanVsBulanLaluRp: -18000, // Hemat Rp 18.000 (Pencapaian!)
    tugasPerawatanSelesai: ['Pemeriksaan regulator gas LPG'],
    tugasPerawatanMingguIni: ['Pembersihan got drainase depan'],
    skorKelayakhunian: 82,
    perubahanSkorVsLalu: 5,
  });

  assert.equal(hasil.kirimLaporan, true);
  // Aturan 2: Maksimal 5 butir
  assert.ok(hasil.butirRingkasan.length <= 5);
  // Aturan 3: Ada pencapaian positif (tagihan hemat)
  assert.ok(hasil.pencapaianPositif !== undefined);
  assert.match(hasil.pencapaianPositif!, /lebih hemat Rp 18\.000/i);
  assert.match(hasil.pesanFormatTeks, /Ringkasan Rumah Mingguan/i);
});

test('F106 aturan 5: laporan berkala dapat dinonaktifkan penghuni, alarm keselamatan tetap wajib', () => {
  const hasil = bentukLaporanBerkala({
    unitId: 'unit-01',
    jenis: 'bulanan',
    tanggalLaporan: '2026-12-01',
    statusKeselamatan: 'aman',
    proyeksiTagihanListrikRp: 140000,
    preferensi: {
      unitId: 'unit-01',
      langgananLaporanBerkala: false, // Dimatikan oleh penghuni
      alarmKeselamatanWajib: true, // Wajib aktif
    },
  });

  assert.equal(hasil.kirimLaporan, false);
  assert.match(hasil.alasanTidakKirim!, /menonaktifkan langganan/i);
});
