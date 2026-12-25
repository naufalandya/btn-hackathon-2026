/**
 * F057 — Kepatuhan Kelayakhunian FLPP.
 *
 * Mengukur dan memverifikasi kelayakhunian rumah subsidi FLPP pasca serah terima
 * berdasarkan Kepmen PUPR No. 242/KPTS/M/2020 dan UU No. 1/2011 (PKP):
 * K01: Luas Lantai Bangunan (minimal 21 m2, standar FLPP tipe 36: 36 m2)
 * K02: Luas Tanah/Kavling (minimal 60 m2)
 * K03: Ketinggian Plafon Ruang Utama (minimal 2,75 m untuk sirkulasi udara sehat)
 * K04: Fasilitas Sanitasi Mandiri (kamar mandi internal dan septic tank)
 * K05: Akses Air Bersih (sambungan PDAM atau sumur terlindung)
 * K06: Akses Listrik PLN (daya terpasang min 900 VA)
 * K07: Keselamatan Struktur & Instalasi (pembumian panel dan zero temuan kritis)
 *
 * Aturan:
 * 1. Disclaimer "Berbasis pengukuran dan data as-built, bukan sertifikasi resmi" di setiap laporan.
 * 2. Pemetaan ke kriteria regulasi dapat dilacak lengkap (dasar hukum, metrik acuan, nilai terukur).
 * 3. Unit dengan kelengkapan data < 60% berstatus "data_tidak_memadai" (tidak boleh diklaim patuh/tidak patuh).
 * 4. Laporan cluster menampilkan distribusi proporsi, bukan rata-rata.
 * 5. Riwayat kepatuhan append-only.
 */

import type { UnitRumah } from './schema.ts';
import { auditPuilUnit } from './audit-puil.ts';

export const DISCLAIMER_FLPP =
  'Berbasis pengukuran dan data as-built, bukan sertifikasi resmi. Evaluasi kepatuhan kelayakhunian ini bertujuan untuk audit mutu teknis dan pemantauan pasca serah terima rumah subsidi FLPP bagi pengembang dan Bank BTN.';

export type StatusKepatuhanFlpp = 'patuh' | 'tidak_patuh' | 'data_tidak_memadai';

export interface EvaluasiKriteriaFlpp {
  kode: 'K01' | 'K02' | 'K03' | 'K04' | 'K05' | 'K06' | 'K07';
  nama: string;
  dasarHukum: string;
  metrikAcuan: string;
  nilaiTerukur: string | number;
  ambangBatas: string;
  status: 'lolos' | 'gagal' | 'tidak_cukup_data';
  catatan: string;
}

export interface HasilKepatuhanFlppUnit {
  unitId: string;
  status: StatusKepatuhanFlpp;
  kelengkapanPersen: number;
  kriteria: EvaluasiKriteriaFlpp[];
  alasanKetidakpatuhan: string[];
  disclaimer: string;
}

export interface LaporanKepatuhanKlasterFlpp {
  totalUnit: number;
  distribusiStatus: {
    patuh: number;
    tidak_patuh: number;
    data_tidak_memadai: number;
  };
  persenPatuh: number;
  distribusiPerKriteria: Record<
    string,
    { lolos: number; gagal: number; tidak_cukup_data: number }
  >;
  daftarUnitTidakPatuh: {
    unitId: string;
    blok: string;
    nomor: number;
    masalah: string[];
  }[];
  disclaimer: string;
}

/**
 * Menghitung estimasi kelengkapan data teknis unit rumah (0..100%).
 */
export function hitungKelengkapanDataUnit(unit: UnitRumah): number {
  let bobot = 0;
  let terisi = 0;

  // Ruangan dan geometri (20%)
  bobot += 20;
  if (unit.ruangan && unit.ruangan.length >= 3) terisi += 20;

  // Bukaan pintu dan jendela (15%)
  bobot += 15;
  if (unit.bukaan && unit.bukaan.length >= 4) terisi += 15;

  // Kelistrikan as-built (20%)
  bobot += 20;
  if (unit.panel && unit.sirkuitListrik && unit.sirkuitListrik.length >= 2) terisi += 20;

  // Jalur pipa & sanitasi (25%)
  bobot += 25;
  if (unit.septicTank && unit.jalurPipa && unit.jalurPipa.length >= 1) terisi += 25;

  // Sumber air (10%)
  bobot += 10;
  if (unit.sumberAir && unit.sumberAir.posisi !== null) terisi += 10;

  // Data kepemilikan / akad (10%)
  bobot += 10;
  if (unit.kepemilikan && unit.kepemilikan.statusSubsidi) terisi += 10;

  return Math.round((terisi / bobot) * 100);
}

/**
 * Evaluasi kepatuhan kelayakhunian FLPP untuk satu unit rumah.
 */
export function evaluasiKepatuhanFlpp(unit: UnitRumah): HasilKepatuhanFlppUnit {
  const kelengkapanPersen = hitungKelengkapanDataUnit(unit);
  const kriteria: EvaluasiKriteriaFlpp[] = [];
  const masalah: string[] = [];

  // K01: Luas Lantai Bangunan
  const luasBangunan = unit.luasBangunanM2 || 0;
  const lolosK01 = luasBangunan >= 35.5; // Toleransi pembulatan 36 m2
  kriteria.push({
    kode: 'K01',
    nama: 'Luas Lantai Bangunan',
    dasarHukum: 'UU No. 1/2011 Pasal 22 & Kepmen PUPR 242/2020',
    metrikAcuan: 'luasBangunanM2',
    nilaiTerukur: `${luasBangunan.toFixed(1)} m²`,
    ambangBatas: '≥ 36.0 m²',
    status: lolosK01 ? 'lolos' : 'gagal',
    catatan: lolosK01
      ? 'Memenuhi standar luas minimum rumah tapak FLPP'
      : 'Luas bangunan di bawah standar minimum 36 m²',
  });
  if (!lolosK01) masalah.push('Luas lantai bangunan di bawah standar FLPP');

  // K02: Luas Tanah/Kavling
  const luasTanah = unit.luasTanahM2 || 0;
  const lolosK02 = luasTanah >= 60.0;
  kriteria.push({
    kode: 'K02',
    nama: 'Luas Kavling Tanah',
    dasarHukum: 'Kepmen PUPR 242/KPTS/M/2020',
    metrikAcuan: 'luasTanahM2',
    nilaiTerukur: `${luasTanah.toFixed(1)} m²`,
    ambangBatas: '≥ 60.0 m²',
    status: lolosK02 ? 'lolos' : 'gagal',
    catatan: lolosK02
      ? 'Luas kavling tanah memenuhi batas minimum 60 m²'
      : 'Luas kavling di bawah ketentuan minimum 60 m²',
  });
  if (!lolosK02) masalah.push('Luas tanah di bawah ketentuan minimum 60 m²');

  // K03: Ketinggian Plafon Ruang Utama
  const ruangUtama = unit.ruangan.find(
    (r) => r.fungsi === 'living' || r.id.toLowerCase().includes('tamu'),
  );
  const tinggiPlafon = ruangUtama ? ruangUtama.tinggiM : 0;
  const lolosK03 = tinggiPlafon >= 2.75;
  kriteria.push({
    kode: 'K03',
    nama: 'Tinggi Plafon Ruang Utama',
    dasarHukum: 'Standar Teknis Rumah Sehat Tropis PUPR',
    metrikAcuan: 'tinggiM',
    nilaiTerukur: `${tinggiPlafon.toFixed(2)} m`,
    ambangBatas: '≥ 2.75 m',
    status: lolosK03 ? 'lolos' : 'gagal',
    catatan: lolosK03
      ? 'Tinggi ruang memadai untuk sirkulasi udara dan termal tropis'
      : 'Tinggi plafon terlalu rendah, risiko panas berlebih dan sirkulasi buruk',
  });
  if (!lolosK03) masalah.push('Tinggi plafon ruang utama di bawah 2.75 m');

  // K04: Fasilitas Sanitasi Mandiri
  const adaKamarMandi = unit.ruangan.some(
    (r) =>
      r.fungsi === 'kamar_mandi' ||
      r.nama.toLowerCase().includes('kamar mandi') ||
      r.nama.toLowerCase().includes('wc'),
  );
  const adaSeptic = unit.septicTank !== null;
  const lolosK04 = adaKamarMandi && adaSeptic;
  kriteria.push({
    kode: 'K04',
    nama: 'Fasilitas Sanitasi Mandiri',
    dasarHukum: 'Kepmen PUPR 242/2020 Kriteria Rumah Sehat',
    metrikAcuan: 'adaKamarMandi && septicTank',
    nilaiTerukur: adaKamarMandi && adaSeptic ? 'Lengkap (KM + Septic Tank)' : 'Tidak Lengkap',
    ambangBatas: 'Wajib KM internal & Septic Tank',
    status: lolosK04 ? 'lolos' : 'gagal',
    catatan: lolosK04
      ? 'Memiliki kamar mandi internal dan pengolahan limbah mandiri'
      : 'Sanitasi tidak memenuhi syarat (KM atau Septic Tank belum terpasang)',
  });
  if (!lolosK04) masalah.push('Fasilitas sanitasi kamar mandi/septic tank tidak lengkap');

  // K05: Akses Air Bersih
  const lolosK05 = unit.sumberAir !== null && unit.sumberAir.jenis !== undefined;
  kriteria.push({
    kode: 'K05',
    nama: 'Akses Air Bersih',
    dasarHukum: 'Standar Kelayakan Prasarana Utilitas Umum FLPP',
    metrikAcuan: 'sumberAir.jenis',
    nilaiTerukur: unit.sumberAir ? `Tersedia (${unit.sumberAir.jenis})` : 'Tidak Ada',
    ambangBatas: 'PDAM / Sumur Terlindung',
    status: lolosK05 ? 'lolos' : 'gagal',
    catatan: lolosK05
      ? 'Sumber air bersih terdefinisi'
      : 'Tidak ada sumber air bersih terverifikasi di unit',
  });
  if (!lolosK05) masalah.push('Tidak memiliki sumber air bersih terverifikasi');

  // K06: Akses Listrik PLN
  const dayaVa = unit.panel ? unit.panel.dayaTerpasangVA : 0;
  const lolosK06 = dayaVa >= 900;
  kriteria.push({
    kode: 'K06',
    nama: 'Akses Daya Listrik PLN',
    dasarHukum: 'Permen ESDM & Kepmen PUPR FLPP',
    metrikAcuan: 'panel.dayaTerpasangVA',
    nilaiTerukur: `${dayaVa} VA`,
    ambangBatas: '≥ 900 VA',
    status: lolosK06 ? 'lolos' : 'gagal',
    catatan: lolosK06
      ? 'Daya listrik PLN memenuhi batas minimum sambungan rumah subsidi'
      : 'Daya listrik di bawah batas minimum sambungan 900 VA',
  });
  if (!lolosK06) masalah.push('Daya listrik di bawah 900 VA');

  // K07: Keselamatan Instalasi & Pembumian
  const auditPuil = auditPuilUnit(unit);
  const lolosK07 = auditPuil.lulus;
  kriteria.push({
    kode: 'K07',
    nama: 'Keselamatan Instalasi Listrik (PUIL)',
    dasarHukum: 'SNI 0225:2011 / PUIL 2011',
    metrikAcuan: 'auditPuil.lulus',
    nilaiTerukur: lolosK07 ? 'Nol Temuan Kritis' : `${auditPuil.temuanKritis.length} Temuan Kritis`,
    ambangBatas: 'Lulus Audit PUIL (Nol Kritis)',
    status: lolosK07 ? 'lolos' : 'gagal',
    catatan: lolosK07
      ? 'Instalasi kelistrikan aman dari bahaya korsleting kritis'
      : `Ditemukan pelanggaran instalasi kelistrikan kritis: ${auditPuil.temuanKritis.map((t) => t.kode).join(', ')}`,
  });
  if (!lolosK07) masalah.push('Gagal audit keselamatan instalasi listrik PUIL');

  // Aturan 3: Kelengkapan data < 60% = data_tidak_memadai
  let status: StatusKepatuhanFlpp;
  if (kelengkapanPersen < 60) {
    status = 'data_tidak_memadai';
  } else if (masalah.length === 0) {
    status = 'patuh';
  } else {
    status = 'tidak_patuh';
  }

  return {
    unitId: unit.unitId,
    status,
    kelengkapanPersen,
    kriteria,
    alasanKetidakpatuhan: masalah,
    disclaimer: DISCLAIMER_FLPP,
  };
}

/**
 * Menghasilkan laporan kepatuhan FLPP untuk seluruh unit dalam klaster portofolio.
 * Aturan 4: Menampilkan distribusi proporsi, bukan hanya rata-rata.
 */
export function evaluasiKepatuhanKlasterFlpp(
  units: readonly UnitRumah[],
): LaporanKepatuhanKlasterFlpp {
  const distribusiStatus = {
    patuh: 0,
    tidak_patuh: 0,
    data_tidak_memadai: 0,
  };

  const distribusiPerKriteria: Record<
    string,
    { lolos: number; gagal: number; tidak_cukup_data: number }
  > = {};

  const daftarUnitTidakPatuh: {
    unitId: string;
    blok: string;
    nomor: number;
    masalah: string[];
  }[] = [];

  for (const u of units) {
    const hasil = evaluasiKepatuhanFlpp(u);
    distribusiStatus[hasil.status] += 1;

    if (hasil.status === 'tidak_patuh') {
      daftarUnitTidakPatuh.push({
        unitId: u.unitId,
        blok: u.alamat.blok,
        nomor: u.alamat.nomor,
        masalah: hasil.alasanKetidakpatuhan,
      });
    }

    for (const k of hasil.kriteria) {
      if (!distribusiPerKriteria[k.kode]) {
        distribusiPerKriteria[k.kode] = { lolos: 0, gagal: 0, tidak_cukup_data: 0 };
      }
      distribusiPerKriteria[k.kode]![k.status] += 1;
    }
  }

  const total = units.length || 1;
  const persenPatuh = Math.round((distribusiStatus.patuh / total) * 100);

  return {
    totalUnit: units.length,
    distribusiStatus,
    persenPatuh,
    distribusiPerKriteria,
    daftarUnitTidakPatuh,
    disclaimer: DISCLAIMER_FLPP,
  };
}
