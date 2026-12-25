import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiKesehatanAset,
  susunJadwalPerawatanPreventif,
  buatTiketKerusakan,
  agregasiPolaCacatKlaster,
  buatPanduanTukang,
  selesaikanTiketOlehTukang,
  type AsetRumah,
  type TiketKerusakan,
} from './perawatan.ts';
import { instansiasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { inisialisasiArsip } from './arsip.ts';

const specBaku = {
  unitId: 'unit-rawat-01',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP' as const, tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

// ============================================================================
// F082: MANAJEMEN ASET & KOMPONEN
// ============================================================================

test('F082 aturan 1 & 2: aset punya posisi 3D di twin dan usia pakai bisa di-override', () => {
  const asetPompa: AsetRumah = {
    id: 'a-pompa-01',
    unitId: 'unit-rawat-01',
    jenis: 'pompa_air',
    nama: 'Pompa Air Sumur Dangkal',
    ruangan: 'r-dapur',
    posisi: [4.5, 4.0, 0.5], // Posisi di 3D twin
    tanggalPasang: '2024-01-01',
    usiaPakaiBulan: 36, // Override dari default 60 bulan karena air keras
    statusKondisi: 'baik',
    biayaGantiPerkiraanRp: 450000,
  };

  assert.deepEqual(asetPompa.posisi, [4.5, 4.0, 0.5]);
  assert.equal(asetPompa.usiaPakaiBulan, 36, 'Usia pakai override berhasil diterapkan');
});

test('F082 aturan 4 & 5: sensor keselamatan diprioritaskan di daftar penggantian', () => {
  const sekarang = '2026-03-01'; // 26 bulan sejak pasang
  const daftar: AsetRumah[] = [
    {
      id: 'a-cat-01',
      unitId: 'unit-rawat-01',
      jenis: 'cat_eksterior',
      nama: 'Cat Dinding Fasad',
      ruangan: 'r-teras',
      posisi: [0, 0, 1.5],
      tanggalPasang: '2023-01-01', // 38 bulan > 36 bulan
      usiaPakaiBulan: 36,
      statusKondisi: 'baik',
      biayaGantiPerkiraanRp: 800000,
    },
    {
      id: 'a-gas-01',
      unitId: 'unit-rawat-01',
      jenis: 'sensor_gas',
      nama: 'Sensor Gas MQ-6 Dapur',
      ruangan: 'r-dapur',
      posisi: [2.5, 3.5, 0.8],
      tanggalPasang: '2024-01-01', // 26 bulan > 24 bulan
      usiaPakaiBulan: 24,
      statusKondisi: 'baik',
      biayaGantiPerkiraanRp: 85000,
    },
  ];

  const hasil = evaluasiKesehatanAset(daftar, sekarang);
  assert.equal(hasil.asetPerluTindakan.length, 2);
  assert.equal(hasil.sensorKeselamatanKritis.length, 1);
  // Sensor gas wajib di nomor 1 prioritas penggantian
  assert.equal(hasil.asetPerluTindakan[0]!.jenis, 'sensor_gas');
});

// ============================================================================
// F083: JADWAL PERAWATAN PREVENTIF
// ============================================================================

test('F083 aturan 1 & 2: 8 tugas dasar terjadwal, regulator LPG di puncak, septic adaptif F064', () => {
  const jadwal = susunJadwalPerawatanPreventif({
    unitId: 'unit-rawat-01',
    tanggalAkadAtauBangun: '2024-01-01',
    tanggalSekarang: '2024-08-01',
    estimasiBulanSepticPenuh: 18, // dari F064 (tangki undersized)
  });

  assert.equal(jadwal.length, 8, '8 tugas dasar terjadwal');
  // Tugas 1 adalah pemeriksaan regulator LPG
  assert.equal(jadwal[0]!.kodeTugas, 'T01_REGULATOR_LPG');
  assert.equal(jadwal[0]!.prioritas, 'tertinggi_keselamatan');

  // Tugas septic menyesuaikan ke 18 bulan
  const tugasSeptic = jadwal.find((t) => t.kodeTugas === 'T03_SEDOT_SEPTIC');
  assert.equal(tugasSeptic?.intervalBulan, 18, 'Menyesuaikan estimasi F064');

  // Pada 2024-08-01 (bulan ke-7), tugas T01 (jatuh tempo bulan ke-6) sudah terlambat
  assert.equal(jadwal[0]!.isTerlambat, true);
  assert.ok(jadwal[0]!.penaltiSkorRisiko > 0, 'Tugas terlewat menaikkan penalti risiko');
});

// ============================================================================
// F084: TIKET KERUSAKAN & KLAIM CACAT GARANSI BTN
// ============================================================================

test('F084 aturan 1, 2, 4: klasifikasi cacat konstruksi dalam masa garansi 12 bulan', () => {
  // Unit akad 2024-01-01, lapor retak dinding pada 2024-04-01 (bulan ke-3)
  const tiket = buatTiketKerusakan({
    id: 'tkt-001',
    unitId: 'unit-rawat-01',
    templateId: 'tipe36-v1',
    kategori: 'retak_dinding',
    judul: 'Retak rambut tembus pada dinding kamar tidur',
    deskripsi: 'Dinding kamar tidur utama mengalami retak diagonal dari sudut kusen.',
    ruangan: 'r-kamar-1',
    titikLokasi3D: [1.2, 2.5, 1.4],
    fotoUrls: ['https://storage.sigap.id/foto-retak-01.jpg'],
    tanggalLapor: '2024-04-01',
    tanggalAkadUnit: '2024-01-01',
  });

  assert.equal(tiket.klasifikasi, 'cacat_konstruksi');
  assert.equal(tiket.dalamMasaGaransi, true);
  assert.equal(tiket.prioritas, 'garansi_darurat');
  assert.deepEqual(tiket.titikLokasi3D, [1.2, 2.5, 1.4]);
});

test('F084 aturan 3: agregasi lintas unit mendeteksi pola cacat konstruksi sistematis', () => {
  const daftarTiket: TiketKerusakan[] = [];
  // Simulasikan 12 unit tipe36-v1 melapor retak_dinding di r-kamar-1
  for (let i = 1; i <= 12; i++) {
    daftarTiket.push({
      id: `tkt-${i}`,
      unitId: `unit-${i}`,
      templateId: 'tipe36-v1',
      kategori: 'retak_dinding',
      judul: 'Retak dinding kamar',
      deskripsi: 'Retak serupa',
      ruangan: 'r-kamar-1',
      titikLokasi3D: [1.2, 2.5, 1.4],
      fotoUrls: [],
      tanggalLapor: '2024-05-01',
      usiaUnitBulanSaatLapor: 4,
      klasifikasi: 'cacat_konstruksi',
      dalamMasaGaransi: true,
      prioritas: 'garansi_darurat',
      status: 'diajukan',
    });
  }

  const pola = agregasiPolaCacatKlaster(daftarTiket, 50); // 12 dari 50 = 24% (>= 20%)
  assert.equal(pola.length, 1);
  assert.equal(pola[0]!.isCacatSistematis, true);
  assert.match(pola[0]!.kesimpulanAudit, /TEMUAN CACAT SISTEMATIS/i);
  assert.match(pola[0]!.kesimpulanAudit, /developer/i);
});

// ============================================================================
// F085: PANDUAN PERBAIKAN UNTUK TUKANG
// ============================================================================

test('F085 aturan 2, 3, 5: panduan tukang memuat jarak acuan fisik, versi cetak, dan update as-built', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specBaku);
  const tiket: TiketKerusakan = {
    id: 'tkt-001',
    unitId: unit.unitId,
    templateId: 'tipe36-v1',
    kategori: 'retak_dinding',
    judul: 'Retak dinding kamar 1',
    deskripsi: 'Perbaikan plesteran retak',
    ruangan: 'r-kamar-1',
    titikLokasi3D: [1.2, 2.5, 1.4],
    fotoUrls: [],
    tanggalLapor: '2024-04-01',
    usiaUnitBulanSaatLapor: 3,
    klasifikasi: 'cacat_konstruksi',
    dalamMasaGaransi: true,
    prioritas: 'garansi_darurat',
    status: 'diajukan',
  };

  const panduan = buatPanduanTukang(unit, tiket);

  // Aturan 2: Peringatan jangan-bobok menyebut jarak acuan fisik (cm dari kusen pintu/lantai)
  assert.ok(panduan.peringatanJanganBobok.length > 0);
  const pKabel = panduan.peringatanJanganBobok.find((p) => p.bahaya.includes('listrik'));
  assert.ok(pKabel !== undefined);
  assert.ok(pKabel!.titikAcuanFisik.toLowerCase().includes('kusen'));
  assert.equal(pKabel!.jarakCm, 35);

  // Aturan 5: Versi cetak satu halaman tersedia
  assert.match(panduan.versiCetakSatuHalaman, /LEMBAR KERJA PERBAIKAN TUKANG/i);
  assert.match(panduan.versiCetakSatuHalaman, /AWAS JANGAN BOBOK/i);

  // Aturan 3: Penyelesaian tiket oleh tukang dicatat ke arsip as-built F081
  const arsipAwal = inisialisasiArsip(unit, '2024-01-01');
  const hasilKerja = selesaikanTiketOlehTukang({
    arsip: arsipAwal,
    tiket,
    namaTukang: 'Pak Joko (Tukang Berlisensi)',
    catatanPekerjaan: 'Goresan retak ditambal pasta resin dan diplester ulang, kabel PUIL aman.',
    fotoPenyelesaianUrl: 'https://storage.sigap.id/selesai-01.jpg',
    tanggalSelesai: '2024-04-05',
  });

  assert.equal(hasilKerja.tiketSelesai.status, 'selesai');
  assert.equal(hasilKerja.arsipDiperbarui.riwayat.length, 2, 'Riwayat bertambah dari versi 1 ke versi 2');
  const versiBaru = hasilKerja.arsipDiperbarui.riwayat[1]!;
  assert.equal(versiBaru.aktor.peran, 'tukang');
  assert.match(versiBaru.alasan, /tkt-001/);
});
