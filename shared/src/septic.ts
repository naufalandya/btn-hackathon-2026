/**
 * F064 — Septic Tank: Kapasitas & Jadwal Sedot.
 *
 * Mengaudit kapasitas tangki septik terhadap jumlah penghuni (SNI 2398:2017),
 * memperkirakan laju akumulasi lumpur, memproyeksikan jadwal penyedotan berkala (F083),
 * mendeteksi cacat konstruksi septic tank undersized (F095), dan
 * mengidentifikasi kombinasi risiko tertinggi ketika septic tank penuh berdekatan
 * dengan sumber air sumur dangkal (< 10 m SNI 2398:2017).
 */

import type { UnitRumah, Titik3D } from './schema.ts';
import { jarakHorizontal, SNI_JARAK_MIN_M } from './sni.ts';

/** Standar laju akumulasi lumpur tinja per orang per tahun (SNI 2398:2017): 30-40 L/orang/thn -> 35 L = 0.035 m3. */
export const LAJU_LUMPUR_M3_PER_ORANG_TAHUN = 0.035;

/** Proporsi volume ruang lumpur efektif terhadap total volume tangki septik konvensional (~45%). */
export const RASIO_RUANG_LUMPUR_EFEKTIF = 0.45;

/** Interval penyedotan preventif standar SNI (dalam tahun): 2 sampai 3 tahun. */
export const PERIODE_SEDOT_STANDAR_TAHUN = 2.5;

export interface RiwayatSedot {
  tanggal: string; // ISO date YYYY-MM-DD
  volumeSedotM3: number;
  pelaksana?: string;
  catatan?: string;
}

export interface InputAuditSeptic {
  unitId: string;
  volumeSepticM3: number | null;
  jumlahPenghuni: number;
  posisiSeptic: Titik3D | null;
  posisiSumberAir: Titik3D | null;
  tahunTerpasang?: number;
  riwayatSedotTerakhir?: RiwayatSedot | null;
  tanggalSekarang?: string; // ISO date YYYY-MM-DD
}

export type StatusKapasitasSeptic = 'memadai' | 'undersized' | 'data_kurang';
export type TingkatRisikoSeptic = 'rendah' | 'waspada' | 'tinggi' | 'kritis_kontaminasi_air';

export interface HasilAuditSeptic {
  unitId: string;
  volumeSepticM3: number | null;
  jumlahPenghuni: number;
  standarMinVolumeM3: number;
  statusKapasitas: StatusKapasitasSeptic;
  persentaseKapasitasLumpur: number | null;
  volumeLumpurTerakumulasiM3: number | null;
  ruangLumpurEfektifM3: number | null;
  estimasiBulanPenuh: number | null;
  estimasiHariPenuh: number | null;
  estimasiTanggalSedot: string | null;
  isPerluSedotSegera: boolean;
  jarakKeSumberAirM: number | null;
  pelanggaranJarakSni: boolean;
  tingkatRisikoGabungan: TingkatRisikoSeptic;
  temuanKonstruksi: string | null;
  jadwalSedotPreventifBulan: number;
  rekomendasiTindakan: string[];
  catatanEstimasi: string;
}

/**
 * Menghitung volume basah minimum tangki septik sesuai standar SNI 2398:2017
 * berdasarkan jumlah penghuni riil.
 */
export function hitungStandarKapasitasSeptic(jumlahPenghuni: number): number {
  if (jumlahPenghuni <= 4) {
    return 1.5; // Standar baku rumah tangga kecil-menengah (1-4 jiwa): 1,5 m3
  }
  if (jumlahPenghuni <= 6) {
    return 2.0; // Standar rumah tangga 5-6 jiwa: 2,0 m3
  }
  // Di atas 6 jiwa: 2.0 m3 + 0.3 m3 per jiwa tambahan
  return Math.round((2.0 + (jumlahPenghuni - 6) * 0.3) * 10) / 10;
}

/**
 * Mengaudit kapasitas dan jadwal penyedotan septic tank (F064).
 */
export function auditKapasitasSeptic(input: InputAuditSeptic): HasilAuditSeptic {
  const {
    unitId,
    volumeSepticM3,
    jumlahPenghuni,
    posisiSeptic,
    posisiSumberAir,
    tahunTerpasang = 2024,
    riwayatSedotTerakhir = null,
    tanggalSekarang = '2026-11-21',
  } = input;

  const standarMin = hitungStandarKapasitasSeptic(jumlahPenghuni);
  const catatanEstimasi =
    'Estimasi laju lumpur dihitung berdasarkan SNI 2398:2017 (35 L/orang/tahun) dengan ruang lumpur efektif 45% volume tangki.';

  // Evaluasi jarak ke sumber air (F065)
  let jarakKeSumberAirM: number | null = null;
  let pelanggaranJarakSni = false;
  if (posisiSeptic && posisiSumberAir) {
    jarakKeSumberAirM = Math.round(jarakHorizontal(posisiSeptic, posisiSumberAir) * 10) / 10;
    pelanggaranJarakSni = jarakKeSumberAirM < SNI_JARAK_MIN_M;
  }

  // Jika data volume septic tank belum tercatat
  if (volumeSepticM3 === null || volumeSepticM3 <= 0) {
    return {
      unitId,
      volumeSepticM3: null,
      jumlahPenghuni,
      standarMinVolumeM3: standarMin,
      statusKapasitas: 'data_kurang',
      persentaseKapasitasLumpur: null,
      volumeLumpurTerakumulasiM3: null,
      ruangLumpurEfektifM3: null,
      estimasiBulanPenuh: null,
      estimasiHariPenuh: null,
      estimasiTanggalSedot: null,
      isPerluSedotSegera: false,
      jarakKeSumberAirM,
      pelanggaranJarakSni,
      tingkatRisikoGabungan: pelanggaranJarakSni ? 'tinggi' : 'waspada',
      temuanKonstruksi: 'Dokumentasi as-built kapasitas septic tank tidak ada (data_kurang).',
      jadwalSedotPreventifBulan: 24,
      rekomendasiTindakan: [
        'Lakukan pengecekan fisik dimensi tangki septik oleh teknisi saat audit lapangan.',
        'Jadwalkan penyedotan preventif berkala tiap 24 bulan sebelum kapasitas terlampaui.',
      ],
      catatanEstimasi,
    };
  }

  // Cek apakah volume tangki undersized terhadap jumlah penghuni (Aturan 1 & 2)
  const isUndersized = volumeSepticM3 < standarMin;
  const statusKapasitas: StatusKapasitasSeptic = isUndersized ? 'undersized' : 'memadai';

  let temuanKonstruksi: string | null = null;
  if (isUndersized) {
    temuanKonstruksi = `Kapasitas septic tank (${volumeSepticM3} m³) undersized terhadap standar SNI 2398:2017 (${standarMin} m³ untuk ${jumlahPenghuni} orang). Merupakan temuan spesifikasi konstruksi developer.`;
  }

  // Hitung akumulasi lumpur sejak sedot terakhir atau sejak terpasang
  const tSekarang = new Date(tanggalSekarang).getTime();
  let tAwal = new Date(`${tahunTerpasang}-01-01`).getTime();
  if (riwayatSedotTerakhir?.tanggal) {
    tAwal = new Date(riwayatSedotTerakhir.tanggal).getTime();
  }

  const selisihHari = Math.max(0, Math.floor((tSekarang - tAwal) / (1000 * 60 * 60 * 24)));
  const tahunBerjalan = selisihHari / 365.25;

  const lajuAkumulasiTahunanM3 = jumlahPenghuni * LAJU_LUMPUR_M3_PER_ORANG_TAHUN;
  const volumeLumpurTerakumulasiM3 = Math.round(lajuAkumulasiTahunanM3 * tahunBerjalan * 1000) / 1000;
  const ruangLumpurEfektifM3 = Math.round(volumeSepticM3 * RASIO_RUANG_LUMPUR_EFEKTIF * 1000) / 1000;

  const rasioLumpur = ruangLumpurEfektifM3 > 0 ? volumeLumpurTerakumulasiM3 / ruangLumpurEfektifM3 : 1;
  const persentaseKapasitasLumpur = Math.min(100, Math.round(rasioLumpur * 100));

  // Estimasi waktu sampai penuh
  const sisaRuangM3 = Math.max(0, ruangLumpurEfektifM3 - volumeLumpurTerakumulasiM3);
  const sisaTahun = lajuAkumulasiTahunanM3 > 0 ? sisaRuangM3 / lajuAkumulasiTahunanM3 : 0;
  const estimasiHariPenuh = Math.round(sisaTahun * 365.25);
  const estimasiBulanPenuh = Math.round(sisaTahun * 12 * 10) / 10;

  // Tanggal target sedot berikutnya
  const tanggalTarget = new Date(tSekarang + estimasiHariPenuh * 24 * 3600 * 1000);
  const estimasiTanggalSedot = tanggalTarget.toISOString().split('T')[0] ?? null;

  const isPerluSedotSegera = persentaseKapasitasLumpur >= 80 || (estimasiBulanPenuh !== null && estimasiBulanPenuh <= 3);

  // Interval preventif: jika undersized, frekuensi lebih rapat (18 bulan vs 30 bulan)
  const jadwalSedotPreventifBulan = isUndersized ? 18 : Math.round(PERIODE_SEDOT_STANDAR_TAHUN * 12);

  // Aturan 5: Kombinasi risiko tertinggi (Septic penuh/hampir penuh + jarak sumur < 10m)
  let tingkatRisikoGabungan: TingkatRisikoSeptic = 'rendah';
  if (pelanggaranJarakSni && (persentaseKapasitasLumpur >= 70 || isPerluSedotSegera)) {
    tingkatRisikoGabungan = 'kritis_kontaminasi_air';
  } else if (isPerluSedotSegera || isUndersized) {
    tingkatRisikoGabungan = 'tinggi';
  } else if (pelanggaranJarakSni || persentaseKapasitasLumpur >= 50) {
    tingkatRisikoGabungan = 'waspada';
  }

  // Rekomendasi tindakan
  const rekomendasiTindakan: string[] = [];
  if (tingkatRisikoGabungan === 'kritis_kontaminasi_air') {
    rekomendasiTindakan.push(
      'DARURAT SANITASI: Septic tank hampir penuh berjarak < 10 m dari sumber air sumur dangkal. Jadwalkan pengurasan segera dalam 7 hari untuk mencegah pencemaran air tanah.',
    );
  } else if (isPerluSedotSegera) {
    rekomendasiTindakan.push(
      `Septic tank telah mencapai ${persentaseKapasitasLumpur}% kapasitas ruang lumpur. Hubungi layanan sedot tinja resmi.`,
    );
  }

  if (isUndersized) {
    rekomendasiTindakan.push(
      `Tangki undersized (${volumeSepticM3} m³): lakukan penyedotan rutin lebih sering (setiap ${jadwalSedotPreventifBulan} bulan), atau rencanakan upgrade tangki resapan biofilter.`,
    );
  } else {
    rekomendasiTindakan.push(
      `Kapasitas memadai. Jadwalkan sedot rutin preventif setiap ${jadwalSedotPreventifBulan} bulan.`,
    );
  }

  return {
    unitId,
    volumeSepticM3,
    jumlahPenghuni,
    standarMinVolumeM3: standarMin,
    statusKapasitas,
    persentaseKapasitasLumpur,
    volumeLumpurTerakumulasiM3,
    ruangLumpurEfektifM3,
    estimasiBulanPenuh,
    estimasiHariPenuh,
    estimasiTanggalSedot,
    isPerluSedotSegera,
    jarakKeSumberAirM,
    pelanggaranJarakSni,
    tingkatRisikoGabungan,
    temuanKonstruksi,
    jadwalSedotPreventifBulan,
    rekomendasiTindakan,
    catatanEstimasi,
  };
}

/**
 * Mengaudit septic tank langsung dari objek UnitRumah.
 */
export function auditSepticDariUnit(
  unit: UnitRumah,
  jumlahPenghuni = 4,
  riwayatSedot?: RiwayatSedot | null,
  tanggalSekarang?: string,
): HasilAuditSeptic {
  const posisiSeptic = unit.septicTank?.posisi ?? null;
  const posisiSumberAir = unit.sumberAir?.posisi ?? null;
  const volumeSepticM3 = unit.septicTank?.volumeM3 ?? null;

  return auditKapasitasSeptic({
    unitId: unit.unitId ?? (unit as any).id ?? 'unit-tanpa-id',
    volumeSepticM3,
    jumlahPenghuni,
    posisiSeptic,
    posisiSumberAir,
    riwayatSedotTerakhir: riwayatSedot,
    tanggalSekarang,
  });
}
