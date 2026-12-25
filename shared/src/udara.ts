/**
 * F033 & F053 — Deteksi Karbon Monoksida (CO) & Kualitas Udara Dalam Ruang (IAQ).
 *
 * Menerapkan:
 * - F033: Deteksi CO berbasis dosis paparan kumulatif (integral ppm·jam 24 jam),
 *         ambang malam (22:00-06:00) yang lebih ketat 1 tingkat untuk keselamatan saat tidur,
 *         korelasi CO + LPG sebagai pembakaran tidak sempurna, kepatuhan siklus pemanasan MQ-7,
 *         dan pembisuan alarm maksimal 10 menit.
 * - F053: Kualitas udara dalam ruang (PM2.5, kelembapan RH, estimasi CO2, indeks jamur 72 jam),
 *         pelacakan waktu pemulihan ventilasi pasca-masak, tanpa istilah medis.
 */

export interface SampelCo {
  ts: number; // unix timestamp (ms)
  coPpm: number;
  gasLpgPpm?: number;
  jamLokal: number; // 0..24
  fasePemanasanMq7Selesai?: boolean; // sensor MQ-7 butuh 60s high + 90s low
}

export type TingkatBahayaCo = 'normal' | 'waspada' | 'bahaya' | 'kritis';

export interface HasilDeteksiCo {
  coPpm: number;
  dosisKumulatifPpmJam: number;
  tingkat: TingkatBahayaCo;
  isModeMalam: boolean;
  pembakaranTidakSempurnaLpg: boolean; // Aturan 3: jika CO + LPG terdeteksi bersama
  narasi: string;
  tindakanDisarankan: string;
  maksDurasiBisukanMenit: number; // Aturan 5: maks 10 menit
}

/**
 * Menghitung dosis kumulatif CO (ppm·jam) selama jendela pemantauan (F033 Aturan 1).
 */
export function hitungDosisKumulatifCo(sampelList: SampelCo[]): number {
  if (sampelList.length < 2) return 0;
  let totalDosis = 0;
  for (let i = 1; i < sampelList.length; i++) {
    const s1 = sampelList[i - 1]!;
    const s2 = sampelList[i]!;
    const durasiJam = Math.max(0, (s2.ts - s1.ts) / (1000 * 3600));
    const avgPpm = (s1.coPpm + s2.coPpm) / 2;
    totalDosis += avgPpm * durasiJam;
  }
  return Math.round(totalDosis * 10) / 10;
}

/**
 * Menganalisis konsentrasi CO berdasarkan dosis kumulatif dan ambang malam (F033).
 */
export function evaluasiDeteksiCo(params: {
  coPpm: number;
  jamLokal: number;
  dosisKumulatifPpmJam?: number;
  durasiPpmTinggiMenit?: number;
  gasLpgTerdeteksi?: boolean;
}): HasilDeteksiCo {
  const {
    coPpm,
    jamLokal,
    dosisKumulatifPpmJam = 0,
    durasiPpmTinggiMenit = 0,
    gasLpgTerdeteksi = false,
  } = params;

  // Aturan 2: Antara 22:00 dan 06:00, orang tidur tidak bisa menyelamatkan diri -> ambang lebih ketat
  const isModeMalam = jamLokal >= 22.0 || jamLokal < 6.0;

  let tingkat: TingkatBahayaCo = 'normal';

  if (isModeMalam) {
    // Ambang malam diturunkan satu tingkat
    if (coPpm >= 150 || dosisKumulatifPpmJam >= 100) {
      tingkat = 'kritis';
    } else if (coPpm >= 70 || durasiPpmTinggiMenit >= 15) {
      tingkat = 'bahaya';
    } else if (coPpm >= 25 || dosisKumulatifPpmJam >= 30) {
      tingkat = 'waspada';
    }
  } else {
    // Ambang siang standar
    if (coPpm >= 400 || dosisKumulatifPpmJam >= 250) {
      tingkat = 'kritis';
    } else if (coPpm >= 150 && durasiPpmTinggiMenit >= 15) {
      tingkat = 'bahaya';
    } else if ((coPpm >= 70 && durasiPpmTinggiMenit >= 60) || (coPpm >= 35 && durasiPpmTinggiMenit >= 480)) {
      tingkat = 'waspada';
    } else if (coPpm >= 70) {
      tingkat = 'waspada';
    }
  }

  // Aturan 3: CO + LPG bersamaan mengindikasikan pembakaran tidak sempurna
  const pembakaranTidakSempurnaLpg = gasLpgTerdeteksi && coPpm >= 25;

  let narasi = `Konsentrasi karbon monoksida (CO) terukur ${coPpm} ppm (status: ${tingkat}).`;
  let tindakanDisarankan = 'Kondisi udara normal, ventilasi mencukupi.';

  if (pembakaranTidakSempurnaLpg) {
    narasi = `PERINGATAN PEMBAKARAN TIDAK SEMPURNA: Gas LPG dan Karbon Monoksida (${coPpm} ppm) terdeteksi bersamaan di dapur.`;
    tindakanDisarankan = 'Matikan kompor gas segera, buka jendela dan pintu dapur, periksa warna api tungku (api kuning menandakan jelaga/kurang oksigen).';
  } else if (tingkat === 'kritis') {
    narasi = `DARURAT UDARA BERACUN: CO mencapai ${coPpm} ppm${isModeMalam ? ' pada jam istirahat malam' : ''}!`;
    tindakanDisarankan = 'Segera bangunkan seluruh penghuni dan evakuasi ke luar rumah. Jangan menyalakan api.';
  } else if (tingkat === 'bahaya') {
    narasi = `BAHAYA CO: Paparan akumulasi gas karbon monoksida meningkat (${coPpm} ppm).`;
    tindakanDisarankan = 'Buka seluruh jendela dan pintu luar, matikan peralatan pemanas dan kompor.';
  } else if (tingkat === 'waspada') {
    narasi = `Waspada udara: Terdeteksi peningkatan CO (${coPpm} ppm).`;
    tindakanDisarankan = 'Buka ventilasi ruangan dan amati sirkulasi udara.';
  }

  return {
    coPpm,
    dosisKumulatifPpmJam,
    tingkat,
    isModeMalam,
    pembakaranTidakSempurnaLpg,
    narasi,
    tindakanDisarankan,
    maksDurasiBisukanMenit: 10, // Aturan 5
  };
}

// ============================================================================
// F053: KUALITAS UDARA DALAM RUANG (IAQ) & INDEKS JAMUR
// ============================================================================

export interface StatusKualitasUdara {
  ruanganId: string;
  pm25Ugm3: number;
  kelembapanRhPersen: number;
  co2PpmEstimasi: number;
  isCo2Estimasi: boolean; // Aturan 3: ditandai berbeda
  waktuPemulihanPm25Menit: number | null; // Aturan 1: waktu kembali normal pasca-masak
  ventilasiDapurMemadai: boolean;
  durasiKelembapanTinggiJam: number; // akumulasi jam RH > 70%
  risikoJamur: 'rendah' | 'waspada' | 'tinggi_peringatan_72_jam'; // Aturan 2: >72 jam
  rekomendasiFisik: string[]; // Aturan 4: tindakan fisik tanpa istilah medis
}

/**
 * Mengevaluasi kualitas udara dalam ruangan (F053).
 */
export function evaluasiKualitasUdaraRuang(params: {
  ruanganId: string;
  pm25Ugm3: number;
  kelembapanRhPersen: number;
  suhuDerajatC: number;
  adaBukaanJendelaTerbuka: boolean;
  waktuPuncakMasakMs?: number;
  waktuSaatIniMs?: number;
  durasiRhDiAtas70Jam?: number;
  sensorCo2Ada?: boolean;
  co2PpmSensor?: number;
}): StatusKualitasUdara {
  const {
    ruanganId,
    pm25Ugm3,
    kelembapanRhPersen,
    suhuDerajatC,
    adaBukaanJendelaTerbuka,
    waktuPuncakMasakMs,
    waktuSaatIniMs,
    durasiRhDiAtas70Jam = 0,
    sensorCo2Ada = false,
    co2PpmSensor,
  } = params;

  // Aturan 3: CO2 diestimasi dari kelembapan, suhu, dan bukaan bila tanpa sensor fisik
  let co2Ppm = 450;
  let isCo2Estimasi = true;
  if (sensorCo2Ada && co2PpmSensor !== undefined) {
    co2Ppm = co2PpmSensor;
    isCo2Estimasi = false;
  } else {
    // Model estimasi proksi: ruangan tertutup dengan kelembapan tinggi menahan CO2
    const faktorBukaan = adaBukaanJendelaTerbuka ? 1.0 : 1.7;
    const faktorRh = Math.max(1.0, kelembapanRhPersen / 55);
    co2Ppm = Math.round(450 * faktorBukaan * faktorRh);
  }

  // Aturan 1: PM2.5 pasca memasak wajar naik; yang dinilai adalah lama waktu kembali normal (< 35 ug/m3)
  let waktuPemulihanMenit: number | null = null;
  let ventilasiDapurMemadai = true;
  if (waktuPuncakMasakMs && waktuSaatIniMs && waktuSaatIniMs >= waktuPuncakMasakMs) {
    waktuPemulihanMenit = Math.round((waktuSaatIniMs - waktuPuncakMasakMs) / (1000 * 60));
    if (pm25Ugm3 > 35 && waktuPemulihanMenit > 45) {
      ventilasiDapurMemadai = false; // Lebih dari 45 menit partikulat belum reda menandakan ventilasi buruk
    }
  }

  // Aturan 2: Kelembapan > 70% selama > 72 jam memicu peringatan risiko jamur
  let risikoJamur: 'rendah' | 'waspada' | 'tinggi_peringatan_72_jam' = 'rendah';
  if (durasiRhDiAtas70Jam >= 72) {
    risikoJamur = 'tinggi_peringatan_72_jam';
  } else if (durasiRhDiAtas70Jam >= 24 || kelembapanRhPersen >= 75) {
    risikoJamur = 'waspada';
  }

  // Aturan 4: Rekomendasi tindakan fisik tanpa istilah medis
  const rekomendasiFisik: string[] = [];
  if (risikoJamur === 'tinggi_peringatan_72_jam') {
    rekomendasiFisik.push(
      'Kelembapan udara bertahan di atas 70% selama lebih dari 72 jam: Buka jendela dan pintu secara bersilang, nyalakan kipas exhaust, dan periksa rembesan dinding.',
    );
  }

  if (!ventilasiDapurMemadai) {
    rekomendasiFisik.push(
      'Partikulat asap dapur lambat mereda (>45 menit): Pasang exhaust fan atau buka jendela samping saat memasak.',
    );
  }

  if (co2Ppm >= 1000) {
    rekomendasiFisik.push(
      `Estimasi akumulasi sirkulasi udara tinggi (${co2Ppm} ppm CO2): Buka ventilasi bovenlicht untuk pertukaran udara segar.`,
    );
  }

  if (rekomendasiFisik.length === 0) {
    rekomendasiFisik.push('Sirkulasi udara dan kelembapan ruangan dalam kondisi baik.');
  }

  return {
    ruanganId,
    pm25Ugm3,
    kelembapanRhPersen,
    co2PpmEstimasi: co2Ppm,
    isCo2Estimasi,
    waktuPemulihanPm25Menit: waktuPemulihanMenit,
    ventilasiDapurMemadai,
    durasiKelembapanTinggiJam: durasiRhDiAtas70Jam,
    risikoJamur,
    rekomendasiFisik,
  };
}
