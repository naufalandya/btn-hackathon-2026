import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungTriageUnit,
  urutkanAntreanTriage,
  analitikLintasTipeRumah,
  generateLaporanKepatuhan,
} from './triage.ts';
import { instansiasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import type { TiketKerusakan } from './perawatan.ts';

const buatSpecUnit = (id: string, overrides: any[] = []) => ({
  unitId: id,
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Cluster Cendana', blok: 'B', nomor: 12, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 90,
  cermin: false,
  override: overrides,
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP' as const, tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
});

// ============================================================================
// F093: PERINGKAT RISIKO UNIT & TRIAGE
// ============================================================================

test('F093 aturan 1 & 5: temuan keselamatan aktif selalu di puncak antrean dan skor transparan', () => {
  const { unit: unitNormal } = instansiasiUnit(TIPE36_V1, buatSpecUnit('unit-normal'));
  const { unit: unitGas } = instansiasiUnit(TIPE36_V1, buatSpecUnit('unit-gas'));
  const { unit: unitPuil } = instansiasiUnit(TIPE36_V1, buatSpecUnit('unit-puil', [
    { op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 25 }, // Pelanggaran PUIL E01
  ]));

  const triageNormal = hitungTriageUnit({ unit: unitNormal });
  const triagePuil = hitungTriageUnit({ unit: unitPuil });
  const triageGas = hitungTriageUnit({
    unit: unitGas,
    temuanKeselamatanAktif: { gasLpgKritis: true }, // Darurat keselamatan aktif
  });

  // Aturan 5: Rincian faktor skor transparan
  assert.equal(triageGas.rincianFaktor.keselamatanAktif, 35);
  assert.ok(triagePuil.rincianFaktor.listrikPuil >= 18);
  assert.equal(triageNormal.skorRisikoTotal < triagePuil.skorRisikoTotal, true);

  // Aturan 1: Temuan keselamatan aktif selalu di puncak antrean
  const urutan = urutkanAntreanTriage([triageNormal, triagePuil, triageGas]);
  assert.equal(urutan[0]!.unitId, 'unit-gas', 'Unit dengan gas bocor wajib di posisi teratas!');
  assert.equal(urutan[0]!.antreanJadwal, 'hari_ini');
});

test('F093 aturan 3 & 4: triage antrean kerja hari ini/minggu ini/bulan ini dan eskalasi unit macet', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, buatSpecUnit('unit-macet', [
    { op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 25 },
  ]));

  // Unit berisiko yang tertunda > 14 hari dieskalasi ke developer
  const hasil = hitungTriageUnit({
    unit,
    hariTertundaDiAntrean: 18,
  });

  assert.equal(hasil.eskalasiDeveloper, true, 'Unit macet > 14 hari dieskalasi');
  assert.equal(hasil.antreanJadwal, 'minggu_ini');
});

// ============================================================================
// F094: ANALITIK LINTAS TIPE RUMAH
// ============================================================================

test('F094 aturan 1, 3, 4: analitik lintas tipe mengidentifikasi cacat desain dan status indikasi vs konklusif', () => {
  const units: any[] = [];
  // Buat 15 unit (sampel < 30 -> indikasi_awal)
  for (let i = 1; i <= 15; i++) {
    const { unit } = instansiasiUnit(TIPE36_V1, buatSpecUnit(`unit-${i}`));
    units.push(unit);
  }

  // Buat tiket: 6 dari 15 unit (40% > 20%) melaporkan retak_dinding di r-kamar-1
  const tiketKlaster: TiketKerusakan[] = [];
  for (let i = 1; i <= 6; i++) {
    tiketKlaster.push({
      id: `tkt-${i}`,
      unitId: `unit-${i}`,
      templateId: 'tipe36-v1',
      kategori: 'retak_dinding',
      judul: 'Retak dinding',
      deskripsi: 'Retak struktural',
      ruangan: 'r-kamar-1',
      titikLokasi3D: [1, 2, 1],
      fotoUrls: [],
      tanggalLapor: '2024-05-01',
      usiaUnitBulanSaatLapor: 4,
      klasifikasi: 'cacat_konstruksi',
      dalamMasaGaransi: true,
      prioritas: 'garansi_darurat',
      status: 'diajukan',
    });
  }

  const analitik = analitikLintasTipeRumah({ units, tiketKlaster });
  assert.equal(analitik.perbandingan.length, 1);
  const tpl36 = analitik.perbandingan[0]!;

  assert.equal(tpl36.statusAnalitik, 'indikasi_awal', 'Sampel < 30 unit berstatus indikasi_awal');
  assert.ok(tpl36.temuanCacatDesain.length > 0, 'Cacat > 20% diklasifikasikan sebagai cacat desain template');
  assert.match(tpl36.temuanCacatDesain[0]!, /cacat desain template/i);
});

// ============================================================================
// F095: LAPORAN KEPATUHAN DEVELOPER & BANK BTN
// ============================================================================

test('F095 aturan 1, 2, 3, 4, 5: laporan kepatuhan 7 bagian lengkap dengan disclaimer dan nol data pribadi', () => {
  const units: any[] = [];
  const triageList: any[] = [];

  for (let i = 1; i <= 10; i++) {
    const { unit } = instansiasiUnit(TIPE36_V1, buatSpecUnit(`unit-${i}`));
    units.push(unit);
    triageList.push(hitungTriageUnit({ unit }));
  }

  const laporan = generateLaporanKepatuhan({
    namaCluster: 'Cendana Permai',
    units,
    daftarTriage: triageList,
    tiketKlaster: [],
    nomorVersi: 'v1.0.0',
    tanggalLaporan: '2026-11-21',
  });

  // Aturan 4: Kelengkapan data dilaporkan di muka
  assert.ok(laporan.kelengkapanDataPortofolioPersen >= 70);

  // Aturan 1: 7 Bagian utama terisi
  assert.ok(laporan.bagian1_RingkasanPortofolio.totalUnit === 10);
  assert.ok(laporan.bagian2_KelistrikanPuil.tingkatKepatuhanPersen >= 0);
  assert.ok(laporan.bagian3_KelayakhunianFlpp.unitMemenuhiSyaratPersen >= 0);
  assert.ok(laporan.bagian4_SanitasiDanLingkungan.kepatuhanJarakSniPersen >= 0);
  assert.ok(Array.isArray(laporan.bagian5_AnalitikCacatKonstruksi.polaCacatSistematis));
  assert.ok(laporan.bagian6_TriageDanAntreanKerja.antreanBulanIni >= 0);
  assert.ok(laporan.bagian7_MetodologiDanBatasKlaim.metodologi.length > 10);

  // Aturan 2: Metodologi & Disclaimer resmi di setiap laporan
  assert.match(laporan.auditDisclaimer, /BUKAN SERTIFIKASI RESMI/i);
  assert.match(laporan.bagian7_MetodologiDanBatasKlaim.batasKlaimPernyataanHukum, /bukan merupakan sertifikat/i);

  // Aturan 3: Nol data pribadi penghuni ditegakkan
  assert.equal(laporan.nolDataPribadiDitegakkan, true);

  // Aturan 5: Versi laporan tersimpan
  assert.equal(laporan.nomorVersiLaporan, 'v1.0.0');
});
