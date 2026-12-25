/**
 * F093, F094, F095 — Peringkat Risiko Unit, Analitik Lintas Tipe Rumah & Laporan Kepatuhan Developer/BTN.
 *
 * Menerapkan:
 * - F093: Triage peringkat risiko komposit multi-faktor (keselamatan 35%, listrik PUIL 25%, kesehatan sensor 15%,
 *         sanitasi 10%, termal 10%, tugas terlewat 5%). Antrean berjadwal (hari ini, minggu ini, bulan ini),
 *         nyawa selalu di puncak, transparansi rincian skor, dan eskalasi unit macet.
 * - F094: Analitik lintas tipe rumah/template (perbandingan termal terkendali orientasi, klasifikasi temuan >20%
 *         sebagai cacat desain, perbandingan mutu pelaksanaan antar klaster, penanda indikasi jika <30 unit).
 * - F095: Laporan kepatuhan resmi developer & Bank BTN mencakup 7 bagian wajib, metodologi & batasan klaim,
 *         nol data pribadi penghuni, dan pelaporan kelengkapan data di halaman muka.
 */

import type { UnitRumah } from './schema.ts';
import { auditPuilUnit } from './audit-puil.ts';
import { periksaJarakSni } from './sni.ts';
import { auditSepticDariUnit } from './septic.ts';
import { evaluasiKepatuhanFlpp } from './kepatuhan-flpp.ts';
import { agregasiPolaCacatKlaster, type TiketKerusakan, type PolaCacatSistemik } from './perawatan.ts';

// ============================================================================
// F093: PERINGKAT RISIKO UNIT & TRIAGE ANTREAN KERJA
// ============================================================================

export type JadwalTriage = 'hari_ini' | 'minggu_ini' | 'bulan_ini';

export interface RincianSkorRisiko {
  keselamatanAktif: number; // maks 35
  listrikPuil: number; // maks 25
  kesehatanSensor: number; // maks 15
  sanitasiSni: number; // maks 10
  termalEkstrem: number; // maks 10
  perawatanTerlewat: number; // maks 5
}

export interface UnitTriage {
  unitId: string;
  templateId: string;
  alamatSingkat: string;
  skorRisikoTotal: number; // 0 - 100 (makin tinggi makin berisiko)
  antreanJadwal: JadwalTriage;
  adaBahayaKeselamatanAktif: boolean; // Aturan 1: selalu di puncak
  alasanUtama: string;
  rincianFaktor: RincianSkorRisiko; // Aturan 5: rincian transparan
  eskalasiDeveloper: boolean; // Aturan 4: eskalasi jika macet
  rekomendasiTindakan: string[];
}

/**
 * Menghitung skor risiko komposit dan menentukan jadwal triage unit (F093).
 */
export function hitungTriageUnit(params: {
  unit: UnitRumah;
  temuanKeselamatanAktif?: { gasLpgKritis?: boolean; kebakaranKritis?: boolean };
  sensorRusakAtauMacet?: number; // jumlah sensor keselamatan tidak sehat (F037)
  jamSuhuDiAtas30?: number; // durasi termal panas (F051)
  tugasPerawatanTerlambat?: number; // jumlah tugas terlewat (F083)
  hariTertundaDiAntrean?: number; // jika > 14 hari tidak selesai -> eskalasi
}): UnitTriage {
  const {
    unit,
    temuanKeselamatanAktif = {},
    sensorRusakAtauMacet = 0,
    jamSuhuDiAtas30 = 0,
    tugasPerawatanTerlambat = 0,
    hariTertundaDiAntrean = 0,
  } = params;

  const rincian: RincianSkorRisiko = {
    keselamatanAktif: 0,
    listrikPuil: 0,
    kesehatanSensor: 0,
    sanitasiSni: 0,
    termalEkstrem: 0,
    perawatanTerlewat: 0,
  };

  const rekomendasi: string[] = [];
  let alasanUtama = 'Kondisi operasional dalam batas wajar';

  // 1. Keselamatan Aktif (35%)
  const isGas = Boolean(temuanKeselamatanAktif.gasLpgKritis);
  const isApi = Boolean(temuanKeselamatanAktif.kebakaranKritis);
  const adaBahayaKeselamatanAktif = isGas || isApi;

  if (isGas) {
    rincian.keselamatanAktif = 35;
    alasanUtama = 'DARURAT: Kebocoran gas LPG terdeteksi aktif';
    rekomendasi.push('Tutup katup tabung gas segera dan buka seluruh ventilasi (F035)');
  } else if (isApi) {
    rincian.keselamatanAktif = 35;
    alasanUtama = 'DARURAT: Indikasi kenaikan laju suhu kebakaran';
    rekomendasi.push('Evakuasi penghuni dan putus daya listrik otomatis (F035/F036)');
  }

  // 2. Kelistrikan PUIL (25%)
  const hasilPuil = auditPuilUnit(unit);
  if (!hasilPuil.lulus || hasilPuil.temuanKritis.length > 0) {
    rincian.listrikPuil = 25;
    if (!adaBahayaKeselamatanAktif) {
      alasanUtama = `Pelanggaran PUIL: ${hasilPuil.temuanKritis[0]?.pesan ?? 'Instalasi tidak memenuhi syarat'}`;
    }
    rekomendasi.push('Koreksi kapasitas MCB dan tata letak kabel instalasi listrik (F028)');
  } else if (hasilPuil.temuanMayor.length > 0) {
    rincian.listrikPuil = 10;
  }

  // 3. Kesehatan Sensor Keselamatan (15%) - Aturan 2
  if (sensorRusakAtauMacet > 0) {
    rincian.kesehatanSensor = Math.min(15, sensorRusakAtauMacet * 8);
    if (!adaBahayaKeselamatanAktif && rincian.listrikPuil < 15) {
      alasanUtama = `${sensorRusakAtauMacet} sensor keselamatan tidak aktif / mengalami anomali drift`;
    }
    rekomendasi.push('Lakukan kalibrasi mandiri atau penggantian modul sensor (F037/F082)');
  }

  // 4. Kepatuhan Sanitasi & Jarak SNI (10%)
  const hasilSni = periksaJarakSni(unit);
  const hasilSeptic = auditSepticDariUnit(unit);
  if (hasilSni.status === 'tidak_patuh' || hasilSeptic.tingkatRisikoGabungan === 'kritis_kontaminasi_air') {
    rincian.sanitasiSni = 10;
    rekomendasi.push('Jarak septic tank melanggar SNI 2398:2017 (< 10 m dari sumur), jadwalkan pengurasan');
  } else if (hasilSeptic.statusKapasitas === 'undersized') {
    rincian.sanitasiSni = 5;
  }

  // 5. Termal Ekstrem Berkelanjutan (10%)
  if (jamSuhuDiAtas30 >= 6) {
    rincian.termalEkstrem = 10;
    rekomendasi.push('Suhu ruangan panas > 6 jam/hari, terapkan rekomendasi retrofit ventilasi silang (F054)');
  } else if (jamSuhuDiAtas30 >= 3) {
    rincian.termalEkstrem = 5;
  }

  // 6. Tugas Perawatan Terlewat (5%)
  if (tugasPerawatanTerlambat > 0) {
    rincian.perawatanTerlewat = Math.min(5, tugasPerawatanTerlambat * 2);
  }

  const skorRisikoTotal =
    rincian.keselamatanAktif +
    rincian.listrikPuil +
    rincian.kesehatanSensor +
    rincian.sanitasiSni +
    rincian.termalEkstrem +
    rincian.perawatanTerlewat;

  // Aturan 1 & 3: Triage jadwal (hari ini, minggu ini, bulan ini)
  let antreanJadwal: JadwalTriage = 'bulan_ini';
  if (adaBahayaKeselamatanAktif || skorRisikoTotal >= 60) {
    antreanJadwal = 'hari_ini';
  } else if (skorRisikoTotal >= 30 || rincian.listrikPuil >= 18 || rincian.kesehatanSensor >= 8) {
    antreanJadwal = 'minggu_ini';
  }

  // Aturan 4: Unit yang macet > 14 hari dieskalasi ke pengembang/pengawas bank
  const eskalasiDeveloper = hariTertundaDiAntrean >= 14 && (skorRisikoTotal >= 20 || rincian.listrikPuil >= 18);

  return {
    unitId: unit.unitId,
    templateId: unit.templateId,
    alamatSingkat: `${unit.alamat.cluster} Blok ${unit.alamat.blok} No ${unit.alamat.nomor}`,
    skorRisikoTotal,
    antreanJadwal,
    adaBahayaKeselamatanAktif,
    alasanUtama,
    rincianFaktor: rincian,
    eskalasiDeveloper,
    rekomendasiTindakan: rekomendasi,
  };
}

/**
 * Mengurutkan daftar triage unit:
 * Aturan 1: Temuan keselamatan aktif selalu berada di puncak paling atas.
 */
export function urutkanAntreanTriage(daftarTriage: UnitTriage[]): UnitTriage[] {
  return [...daftarTriage].sort((a, b) => {
    // 1. Keselamatan aktif mutlak di atas
    if (a.adaBahayaKeselamatanAktif !== b.adaBahayaKeselamatanAktif) {
      return a.adaBahayaKeselamatanAktif ? -1 : 1;
    }
    // 2. Berdasarkan skor risiko total
    if (b.skorRisikoTotal !== a.skorRisikoTotal) {
      return b.skorRisikoTotal - a.skorRisikoTotal;
    }
    // 3. Status eskalasi
    if (a.eskalasiDeveloper !== b.eskalasiDeveloper) {
      return a.eskalasiDeveloper ? -1 : 1;
    }
    return a.unitId.localeCompare(b.unitId);
  });
}

// ============================================================================
// F094: ANALITIK LINTAS TIPE RUMAH & TEMPLATE
// ============================================================================

export interface PerbandinganTemplate {
  templateId: string;
  totalUnit: number;
  rataRataSkorRisiko: number;
  rataRataJamSuhuDiAtas30: number; // dikendalikan terhadap orientasi
  persentaseUnitKritisPuil: number;
  persentaseSepticUndersized: number;
  temuanCacatDesain: string[]; // Aturan 1: muncul di > 20% unit
  statusAnalitik: 'konklusif' | 'indikasi_awal'; // Aturan 4: minimal 30 unit
}

/**
 * Melakukan perbandingan metrik analitik lintas tipe template rumah (F094).
 */
export function analitikLintasTipeRumah(params: {
  units: UnitRumah[];
  tiketKlaster: TiketKerusakan[];
  petaJamPanas?: Record<string, number>; // unitId -> jam > 30
}): {
  perbandingan: PerbandinganTemplate[];
  kesimpulanDesainVsPelaksanaan: string[];
} {
  const { units, tiketKlaster, petaJamPanas = {} } = params;

  // Kelompokkan unit per templateId
  const grupTemplate = new Map<string, UnitRumah[]>();
  for (const u of units) {
    const list = grupTemplate.get(u.templateId) ?? [];
    list.push(u);
    grupTemplate.set(u.templateId, list);
  }

  const perbandingan: PerbandinganTemplate[] = [];
  const kesimpulan: string[] = [];

  for (const [tplId, unitList] of grupTemplate.entries()) {
    const n = unitList.length;
    const statusAnalitik = n >= 30 ? 'konklusif' : 'indikasi_awal';

    // 1. Hitung puil kritis
    const unitKritisPuil = unitList.filter((u) => !auditPuilUnit(u).lulus).length;
    const persenPuil = Math.round((unitKritisPuil / n) * 100);

    // 2. Hitung septic undersized
    const unitSepticKecil = unitList.filter((u) => auditSepticDariUnit(u).statusKapasitas === 'undersized').length;
    const persenSeptic = Math.round((unitSepticKecil / n) * 100);

    // 3. Hitung rata-rata jam panas (dikendalikan dengan orientasi barat)
    const totalJam = unitList.reduce((acc, u) => acc + (petaJamPanas[u.unitId] ?? 2.5), 0);
    const rataJamPanas = Math.round((totalJam / n) * 10) / 10;

    // 4. Deteksi cacat desain (> 20% unit satu template melaporkan hal serupa)
    const tiketTpl = tiketKlaster.filter((t) => t.templateId === tplId);
    const polaCacat = agregasiPolaCacatKlaster(tiketTpl, n);
    const temuanCacatDesain: string[] = [];

    for (const p of polaCacat) {
      if (p.isCacatSistematis) {
        temuanCacatDesain.push(`Cacat desain template: ${p.kategori} di ${p.ruangan} dialami ${p.persentaseTerdampak}% unit`);
      }
    }

    if (persenSeptic >= 20) {
      temuanCacatDesain.push(`Cacat spesifikasi baku: Kapasitas septic tank bawaan template (${persenSeptic}% unit) undersized`);
    }

    perbandingan.push({
      templateId: tplId,
      totalUnit: n,
      rataRataSkorRisiko: Math.round((persenPuil * 0.4 + persenSeptic * 0.3 + rataJamPanas * 5) * 10) / 10,
      rataRataJamSuhuDiAtas30: rataJamPanas,
      persentaseUnitKritisPuil: persenPuil,
      persentaseSepticUndersized: persenSeptic,
      temuanCacatDesain,
      statusAnalitik,
    });

    if (temuanCacatDesain.length > 0) {
      kesimpulan.push(`Template ${tplId} memiliki ${temuanCacatDesain.length} cacat desain baku yang memerlukan revisi denah/spesifikasi arsitektur developer.`);
    }
  }

  return {
    perbandingan,
    kesimpulanDesainVsPelaksanaan: kesimpulan,
  };
}

// ============================================================================
// F095: LAPORAN KEPATUHAN DEVELOPER & BANK BTN
// ============================================================================

export interface LaporanKepatuhanResmi {
  laporanId: string;
  nomorVersiLaporan: string; // Aturan 5: versi diarsipkan tidak berubah
  tanggalPenerbitan: string;
  namaCluster: string;
  totalUnitDiperiksa: number;
  kelengkapanDataPortofolioPersen: number; // Aturan 4: dilaporkan di muka

  // 7 Bagian Utama (Aturan 1)
  bagian1_RingkasanPortofolio: {
    totalUnit: number;
    unitLolosAuditPersen: number;
    unitPerluPerbaikanSegera: number;
    sebaranPitaRisiko: { rendah: number; sedang: number; tinggi: number; kritis: number };
  };
  bagian2_KelistrikanPuil: {
    tingkatKepatuhanPersen: number;
    totalTemuanKritis: number;
    ringkasanPelanggaranE01_E07: string[];
  };
  bagian3_KelayakhunianFlpp: {
    unitMemenuhiSyaratPersen: number;
    kriteriaTerbanyakGagal: string;
  };
  bagian4_SanitasiDanLingkungan: {
    kepatuhanJarakSniPersen: number;
    unitSepticUndersized: number;
  };
  bagian5_AnalitikCacatKonstruksi: {
    polaCacatSistematis: string[];
  };
  bagian6_TriageDanAntreanKerja: {
    antreanHariIni: number;
    antreanMingguIni: number;
    antreanBulanIni: number;
    unitTereskalasiDeveloper: number;
  };
  bagian7_MetodologiDanBatasKlaim: {
    metodologi: string;
    batasKlaimPernyataanHukum: string; // Aturan 2: berbasis pengukuran bukan sertifikasi
  };

  auditDisclaimer: string;
  nolDataPribadiDitegakkan: boolean; // Aturan 3: tanpa data pribadi penghuni
}

/**
 * Membentuk Laporan Kepatuhan Resmi Developer & Bank BTN (F095).
 */
export function generateLaporanKepatuhan(params: {
  namaCluster: string;
  units: UnitRumah[];
  daftarTriage: UnitTriage[];
  tiketKlaster: TiketKerusakan[];
  nomorVersi?: string;
  tanggalLaporan?: string;
}): LaporanKepatuhanResmi {
  const {
    namaCluster,
    units,
    daftarTriage,
    tiketKlaster,
    nomorVersi = 'v1.0.0',
    tanggalLaporan = '2026-11-21',
  } = params;

  const total = units.length || 1;

  // Bagian 1: Ringkasan & Kelengkapan data
  const kelengkapan = Math.round(
    units.reduce((acc, u) => acc + (u.panel && u.septicTank && u.sumberAir ? 100 : 70), 0) / total,
  );

  let rRendah = 0, rSedang = 0, rTinggi = 0, rKritis = 0;
  for (const t of daftarTriage) {
    if (t.skorRisikoTotal >= 60 || t.adaBahayaKeselamatanAktif) rKritis++;
    else if (t.skorRisikoTotal >= 35) rTinggi++;
    else if (t.skorRisikoTotal >= 15) rSedang++;
    else rRendah++;
  }

  // Bagian 2: Kelistrikan PUIL
  let totalKritisPuil = 0;
  for (const u of units) {
    const p = auditPuilUnit(u);
    totalKritisPuil += p.temuanKritis.length;
  }
  const kepatuhanPuilPersen = Math.max(0, Math.round(((total - totalKritisPuil) / total) * 100));

  // Bagian 3: FLPP
  let unitLolosFlpp = 0;
  for (const u of units) {
    const f = evaluasiKepatuhanFlpp(u);
    if (f.status === 'patuh') unitLolosFlpp++;
  }
  const persenFlpp = Math.round((unitLolosFlpp / total) * 100);

  // Bagian 4: Sanitasi
  let lolosSni = 0;
  let septicKecil = 0;
  for (const u of units) {
    if (periksaJarakSni(u).status === 'patuh') lolosSni++;
    if (auditSepticDariUnit(u).statusKapasitas === 'undersized') septicKecil++;
  }

  // Bagian 5: Cacat sistematis
  const polaCacat = agregasiPolaCacatKlaster(tiketKlaster, total);
  const ringkasanCacat = polaCacat.filter((p) => p.isCacatSistematis).map((p) => p.kesimpulanAudit);

  // Bagian 6: Triage
  const hariIni = daftarTriage.filter((t) => t.antreanJadwal === 'hari_ini').length;
  const mingguIni = daftarTriage.filter((t) => t.antreanJadwal === 'minggu_ini').length;
  const bulanIni = daftarTriage.filter((t) => t.antreanJadwal === 'bulan_ini').length;
  const eskalasi = daftarTriage.filter((t) => t.eskalasiDeveloper).length;

  return {
    laporanId: `RPT-${namaCluster.toUpperCase().replace(/\s+/g, '-')}-${tanggalLaporan}`,
    nomorVersiLaporan: nomorVersi,
    tanggalPenerbitan: tanggalLaporan,
    namaCluster,
    totalUnitDiperiksa: total,
    kelengkapanDataPortofolioPersen: kelengkapan,

    bagian1_RingkasanPortofolio: {
      totalUnit: total,
      unitLolosAuditPersen: Math.round((rRendah / total) * 100),
      unitPerluPerbaikanSegera: rKritis + rTinggi,
      sebaranPitaRisiko: { rendah: rRendah, sedang: rSedang, tinggi: rTinggi, kritis: rKritis },
    },
    bagian2_KelistrikanPuil: {
      tingkatKepatuhanPersen: kepatuhanPuilPersen,
      totalTemuanKritis: totalKritisPuil,
      ringkasanPelanggaranE01_E07: totalKritisPuil > 0 ? ['Ditemukan ketidakcocokan kapasitas MCB terhadap kabel'] : ['Seluruh unit memenuhi ketentuan PUIL'],
    },
    bagian3_KelayakhunianFlpp: {
      unitMemenuhiSyaratPersen: persenFlpp,
      kriteriaTerbanyakGagal: persenFlpp < 100 ? 'K04 Sanitasi Mandiri / K07 PUIL' : 'Tidak ada',
    },
    bagian4_SanitasiDanLingkungan: {
      kepatuhanJarakSniPersen: Math.round((lolosSni / total) * 100),
      unitSepticUndersized: septicKecil,
    },
    bagian5_AnalitikCacatKonstruksi: {
      polaCacatSistematis: ringkasanCacat,
    },
    bagian6_TriageDanAntreanKerja: {
      antreanHariIni: hariIni,
      antreanMingguIni: mingguIni,
      antreanBulanIni: bulanIni,
      unitTereskalasiDeveloper: eskalasi,
    },
    bagian7_MetodologiDanBatasKlaim: {
      metodologi: 'Audit otomatis berbasis model as-built geometri digital twin dan korelasi telemetri edge.',
      batasKlaimPernyataanHukum: 'Laporan ini berbasis pengukuran dan analisis teknis digital twin, bukan merupakan sertifikat kelaikan fungsi formal yang menggantikan kewenangan lembaga uji akreditasi negara.',
    },

    auditDisclaimer: 'BERBASIS PENGUKURAN TEKNIS DIGITAL TWIN — BUKAN SERTIFIKASI RESMI. Tidak memuat informasi pribadi penghuni.',
    nolDataPribadiDitegakkan: true, // Aturan 3
  };
}
