import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buatIzinAksesSementara,
  validasiPenggunaanAkses,
  cabutIzinAkses,
} from './akses.ts';

// ============================================================================
// F042: KONTROL AKSES & KUNCI SEMENTARA
// ============================================================================

test('F042 aturan 4: pengelola atau developer dilarang menerbitkan akses sementara (hak eksklusif penghuni)', () => {
  assert.throws(
    () => {
      buatIzinAksesSementara({
        id: 'acc-001',
        unitId: 'unit-01',
        namaPenerima: 'Pak Joko (Tukang)',
        peran: 'tukang',
        waktuMulai: '2026-11-21T08:00:00Z',
        waktuSelesai: '2026-11-21T17:00:00Z',
        pemberiAksesPeran: 'developer', // Ditolak!
        catatanKeperluan: 'Perbaikan plester retak',
      });
    },
    /F042 aturan 4/i,
    'Developer dilarang menerbitkan izin akses rumah penghuni',
  );
});

test('F042 aturan 1 & 2: akses berjangka waktu otomatis kedaluwarsa dan tercatat di log audit terikat tiket', () => {
  const izin = buatIzinAksesSementara({
    id: 'acc-002',
    unitId: 'unit-01',
    tiketId: 'tkt-pipa-01',
    namaPenerima: 'Pak Joko (Tukang)',
    peran: 'tukang',
    waktuMulai: '2026-11-21T08:00:00Z',
    waktuSelesai: '2026-11-21T17:00:00Z',
    pemberiAksesPeran: 'penghuni',
    catatanKeperluan: 'Perbaikan pipa bocor di dapur',
  });

  assert.equal(izin.status, 'aktif');
  assert.ok(izin.kodeAksesSekaliPakai.length === 6);

  // Percobaan 1: Penggunaan valid dalam jendela waktu (jam 10:00)
  const cekValid = validasiPenggunaanAkses({
    izin,
    kodeInput: izin.kodeAksesSekaliPakai,
    waktuAkses: '2026-11-21T10:00:00Z',
  });

  assert.equal(cekValid.statusPercobaan, 'berhasil');
  assert.equal(cekValid.log.tiketId, 'tkt-pipa-01', 'Log audit wajib terikat tiket');

  // Percobaan 2: Penggunaan di luar jendela waktu (jam 20:00) -> kedaluwarsa
  const cekLewat = validasiPenggunaanAkses({
    izin,
    kodeInput: izin.kodeAksesSekaliPakai,
    waktuAkses: '2026-11-21T20:00:00Z',
  });

  assert.equal(cekLewat.statusPercobaan, 'ditolak_kedaluwarsa');
  assert.equal(cekLewat.izinTerbaru.status, 'kedaluwarsa');
});

test('F042 aturan 3: pencabutan izin akses oleh penghuni berlaku langsung seketika', () => {
  const izin = buatIzinAksesSementara({
    id: 'acc-003',
    unitId: 'unit-01',
    namaPenerima: 'Kurir Paket',
    peran: 'tamu',
    waktuMulai: '2026-11-21T08:00:00Z',
    waktuSelesai: '2026-11-21T17:00:00Z',
    pemberiAksesPeran: 'penghuni',
    catatanKeperluan: 'Titip paket di teras',
  });

  // Penghuni mencabut akses pada jam 11:00
  const izinDicabut = cabutIzinAkses(izin, '2026-11-21T11:00:00Z');
  assert.equal(izinDicabut.status, 'dicabut');

  // Percobaan akses pada jam 12:00 dengan kode yang benar -> tetap ditolak karena dicabut
  const hasil = validasiPenggunaanAkses({
    izin: izinDicabut,
    kodeInput: izin.kodeAksesSekaliPakai,
    waktuAkses: '2026-11-21T12:00:00Z',
  });

  assert.equal(hasil.statusPercobaan, 'ditolak_dicabut');
  assert.match(hasil.log.keterangan, /telah dicabut oleh penghuni/i);
});
