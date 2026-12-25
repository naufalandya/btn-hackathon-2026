import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inisialisasiArsip,
  catatPerubahan,
  saringArsipPeran,
  cetakLembarSkemaTukang,
  type ArsipRumah,
} from './arsip.ts';
import type { UnitRumah } from './schema.ts';

const UNIT_CONTOH: UnitRumah = {
  schemaVersion: '1.0.0',
  unitId: 'U-001',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: {
    cluster: 'Bukit Indah',
    blok: 'A',
    nomor: 12,
    kota: 'Bogor',
    lintang: -6.5,
    bujur: 106.8,
  },
  orientasiUtaraDerajat: 0,
  cermin: false,
  luasBangunanM2: 36,
  luasTanahM2: 72,
  ruangan: [
    { id: 'r-tamu', nama: 'Ruang Tamu', fungsi: 'living', polygon: [[0, 0], [3, 0], [3, 3], [0, 3]], tinggiM: 2.8 },
  ],
  bukaan: [],
  panel: {
    id: 'panel-1',
    posisi: [0.2, 1.5, 1.5],
    ruangan: 'r-tamu',
    dayaTerpasangVA: 1300,
    pembumian: true,
  },
  sirkuitListrik: [
    {
      id: 'c-dapur',
      nama: 'Dapur',
      mcbAmpere: 10,
      kabel: { tipe: 'NYM', luasMm2: 2.5 },
      penerangan: false,
      segmen: [],
      titikBeban: [{ id: 't-outlet-1', jenis: 'outlet', posisi: [1, 2, 0.4], ruangan: 'r-tamu', vaNominal: 450, kontrolSlotId: null }],
    },
  ],
  jalurPipa: [
    {
      id: 'p-bersih',
      jenis: 'air_bersih',
      diameterInci: 0.5,
      bahan: 'PVC',
      segmen: [],
      keluaran: [{ id: 'o-keran-1', jenis: 'keran', posisi: [1, 2, 0.8], ruangan: 'r-tamu' }],
      menujuSeptic: null,
    },
  ],
  septicTank: {
    id: 'st-01',
    posisi: [6.5, -1.2, 0],
    volumeM3: 1.5,
    jenis: 'konvensional',
  },
  sumberAir: {
    jenis: 'sumur_bor',
    posisi: [1, -3, 0],
  },
  slotPerangkat: [],
  kamera: [],
  kepemilikan: {
    statusSubsidi: 'FLPP',
    tanggalAkad: '2024-01-01',
    lockTahun: 5,
    jumlahPenghuni: 3,
  },
  catatanPenyimpangan: null,
};

test('F081 aturan 1: inisialisasi arsip membuat versi awal tanpa menimpa', () => {
  const arsip = inisialisasiArsip(UNIT_CONTOH, '2024-01-15T08:00:00Z');
  assert.equal(arsip.unitId, 'U-001');
  assert.equal(arsip.riwayat.length, 1);
  assert.equal(arsip.riwayat[0]?.nomorVersi, 1);
  assert.equal(arsip.riwayat[0]?.keyakinan, 'tinggi');
  assert.equal(arsip.riwayat[0]?.aktor.peran, 'developer');
});

test('F081 aturan 1: catatPerubahan adalah append-only dan menambah nomor versi', () => {
  const arsipAwal = inisialisasiArsip(UNIT_CONTOH, '2024-01-15T08:00:00Z');
  const arsipV2 = catatPerubahan(
    arsipAwal,
    {
      aktor: { peran: 'tukang', nama: 'Pak Budi', id: 'TKG-07' },
      kategori: 'listrik',
      alasan: 'Penambahan stop kontak untuk kulkas di dapur',
      perubahan: [{ op: 'tambah', path: 'sirkuitListrik/c-dapur/titikBeban' }],
      bukti: { adaFoto: true, urlFoto: 'https://sigap.id/foto/budi-outlet.jpg' },
    },
    '2024-06-20T10:00:00Z',
  );

  // Arsip awal tidak termutasi
  assert.equal(arsipAwal.riwayat.length, 1);
  // Arsip baru memiliki 2 versi
  assert.equal(arsipV2.riwayat.length, 2);
  assert.equal(arsipV2.riwayat[1]?.nomorVersi, 2);
  assert.equal(arsipV2.riwayat[1]?.aktor.nama, 'Pak Budi');
  assert.equal(arsipV2.riwayat[1]?.aktor.peran, 'tukang');
  assert.equal(arsipV2.riwayat[1]?.keyakinan, 'tinggi');
});

test('F081 aturan 2: perubahan tanpa foto ditandai keyakinan rendah', () => {
  const arsipAwal = inisialisasiArsip(UNIT_CONTOH, '2024-01-15T08:00:00Z');
  const arsipV2 = catatPerubahan(arsipAwal, {
    aktor: { peran: 'penghuni', nama: 'Pak Ahmad' },
    kategori: 'listrik',
    alasan: 'Ganti sakelar ruang tamu sendiri',
    perubahan: [],
    bukti: { adaFoto: false, catatan: 'Klaim lisan tanpa foto dokumentasi' },
  });

  assert.equal(arsipV2.riwayat[1]?.keyakinan, 'rendah');
});

test('F081 aturan 2: perubahan tanpa alasan ditolak', () => {
  const arsipAwal = inisialisasiArsip(UNIT_CONTOH);
  assert.throws(() => {
    catatPerubahan(arsipAwal, {
      aktor: { peran: 'penghuni', nama: 'Pak Ahmad' },
      kategori: 'struktur',
      alasan: '   ', // Alasan kosong / whitespace
      perubahan: [],
      bukti: { adaFoto: false },
    });
  }, /wajib mencantumkan alasan/);
});

test('F081 aturan 4: penghuni melihat seluruh riwayat, developer hanya melihat teknis', () => {
  const a0 = inisialisasiArsip(UNIT_CONTOH);
  const a1 = catatPerubahan(a0, {
    aktor: { peran: 'tukang', nama: 'Pak Budi' },
    kategori: 'listrik',
    alasan: 'Ganti MCB pompa',
    perubahan: [],
    bukti: { adaFoto: true },
  });
  const a2 = catatPerubahan(a1, {
    aktor: { peran: 'penghuni', nama: 'Bu Siti' },
    kategori: 'finishing',
    alasan: 'Cat dinding ruang tamu warna biru telur asin',
    perubahan: [],
    bukti: { adaFoto: true },
  });

  assert.equal(a2.riwayat.length, 3);

  // Penghuni melihat ketiganya
  const untukPenghuni = saringArsipPeran(a2, 'penghuni');
  assert.equal(untukPenghuni.riwayat.length, 3);

  // Developer dan Bank hanya melihat aspek teknis (struktur & listrik), bukan finishing
  const untukDeveloper = saringArsipPeran(a2, 'developer');
  assert.equal(untukDeveloper.riwayat.length, 2);
  assert.ok(untukDeveloper.riwayat.every((v) => v.kategori !== 'finishing'));
});

test('F081 aturan 3: cetak lembar skema tukang memuat data listrik, pipa, dan riwayat', () => {
  const arsip = inisialisasiArsip(UNIT_CONTOH, '2024-01-15T08:00:00Z');
  const arsipV2 = catatPerubahan(arsip, {
    aktor: { peran: 'tukang', nama: 'Pak Joko', id: 'TKG-12' },
    kategori: 'sanitasi',
    alasan: 'Perbaikan sambungan pipa dapur',
    perubahan: [],
    bukti: { adaFoto: true },
  });

  const lembar = cetakLembarSkemaTukang(UNIT_CONTOH, arsipV2);
  assert.match(lembar, /LEMBAR AS-BUILT & PANDUAN INSTALASI TUKANG/);
  assert.match(lembar, /U-001/);
  assert.match(lembar, /Dapur/);
  assert.match(lembar, /1300 VA/);
  assert.match(lembar, /Pak Joko/);
  assert.match(lembar, /Perbaikan sambungan pipa dapur/);
  assert.match(lembar, /PENGESAHAN TUKANG PELAKSANA/);
});
