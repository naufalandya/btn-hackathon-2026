/**
 * F066 - Kualitas Air & Risiko Kontaminasi
 *
 * Menggabungkan proksi fisik air (TDS, kekeruhan, pH), hasil uji laboratorium resmi,
 * dan risiko geometris jarak septic tank (F064/F065).
 *
 * Aturan:
 * 1. JANGAN mengklaim deteksi bakteri otomatis. TDS/kekeruhan/pH adalah PROKSI fisik.
 * 2. Hasil uji laboratorium akreditasi diakui sebagai data berotoritas tinggi.
 * 3. Peta risiko menggabungkan 4 faktor: jarak SNI, status septic, proksi air, dan riwayat lab.
 * 4. Rekomendasi konkret dan terjangkau: rebus air, pasang filter sedimen/karbon, sambung PDAM.
 * 5. Data hasil uji milik penghuni (F009).
 */

export interface ProksiKualitasAir {
  ts: number;
  tdsPpm: number;           // Standar Permenkes 2/2023: < 300 ppm baik, > 500 ppm waspada
  kekeruhanNtu: number;     // Standar Permenkes: < 3 NTU baik, > 5 NTU keruh
  ph: number;               // Standar: 6.5 - 8.5
  suhuC: number;
}

export interface HasilUjiLaboratorium {
  nomorLab: string;
  tanggalUji: string;
  namaLab: string;
  eColiCfuPer100ml: number; // Nilai resmi hasil uji laboratorium basah
  coliformTotal: number;
  kesimpulan: 'memenuhi_syarat' | 'tidak_memenuhi_syarat';
}

export interface ParameterRisikoKontaminasi {
  unitId: string;
  jarakSepticKeSumurM: number | null; // dari F065
  septicUndersizedAtauPenuh: boolean;  // dari F064
  proksiTerkini: ProksiKualitasAir | null;
  ujiLabTerakhir: HasilUjiLaboratorium | null;
}

export type TingkatRisikoAir = 'aman' | 'waspada' | 'tinggi' | 'kritis';

export interface EvaluasiKualitasAir {
  unitId: string;
  tingkatRisiko: TingkatRisikoAir;
  ringkasanKondisi: string;
  faktorPemicu: string[];
  rekomendasiTindakan: string[];
  catatanMetodologi: string;
}

export function evaluasiKualitasAirUnit(param: ParameterRisikoKontaminasi): EvaluasiKualitasAir {
  const faktor: string[] = [];
  const tindakan: string[] = [];

  let skorRisiko = 0;

  // 1. Faktor Geometris Jarak SNI (F065: ambang batas 10m)
  if (param.jarakSepticKeSumurM !== null && param.jarakSepticKeSumurM < 10) {
    skorRisiko += 30;
    faktor.push(`Jarak sumur ke septic tank (${param.jarakSepticKeSumurM.toFixed(1)} m) melanggar SNI 2398:2017 (< 10 m).`);
  }

  // 2. Faktor Status Septic Tank (F064)
  if (param.septicUndersizedAtauPenuh) {
    skorRisiko += 25;
    faktor.push('Septic tank terindikasi penuh atau berukuran di bawah standar (undersized).');
  }

  // 3. Faktor Proksi Fisik Air (TDS, Kekeruhan, pH)
  if (param.proksiTerkini) {
    if (param.proksiTerkini.tdsPpm > 500) {
      skorRisiko += 15;
      faktor.push(`Zat padat terlarut (TDS ${param.proksiTerkini.tdsPpm} ppm) melebihi batas anjuran sanitasi.`);
    }
    if (param.proksiTerkini.kekeruhanNtu > 5) {
      skorRisiko += 15;
      faktor.push(`Tingkat kekeruhan air (${param.proksiTerkini.kekeruhanNtu} NTU) tergolong keruh.`);
    }
    if (param.proksiTerkini.ph < 6.0 || param.proksiTerkini.ph > 9.0) {
      skorRisiko += 10;
      faktor.push(`Derajat keasaman (pH ${param.proksiTerkini.ph}) berada di luar rentang netral.`);
    }
  }

  // 4. Faktor Uji Lab Otoritatif (F066 aturan 2)
  if (param.ujiLabTerakhir) {
    if (param.ujiLabTerakhir.kesimpulan === 'tidak_memenuhi_syarat' || param.ujiLabTerakhir.eColiCfuPer100ml > 0) {
      skorRisiko = Math.max(skorRisiko, 85); // Uji lab resmi berbobot penentu
      faktor.push(`Uji laboratorium ${param.ujiLabTerakhir.namaLab} (${param.ujiLabTerakhir.tanggalUji}) menyatakan air tidak memenuhi syarat minum.`);
    }
  }

  let tingkat: TingkatRisikoAir = 'aman';
  if (skorRisiko >= 70) tingkat = 'kritis';
  else if (skorRisiko >= 45) tingkat = 'tinggi';
  else if (skorRisiko >= 25) tingkat = 'waspada';

  // F066 aturan 4: Rekomendasi terjangkau konkret
  if (tingkat === 'kritis' || tingkat === 'tinggi') {
    tindakan.push('Wajib merebus air hingga mendidih bergolak minimal 3-5 menit sebelum dikonsumsi.');
    tindakan.push('Pasang tabung filter sedimen dan karbon aktif pada jalur keluaran pompa.');
    if (param.jarakSepticKeSumurM !== null && param.jarakSepticKeSumurM < 5) {
      tindakan.push('Pertimbangkan beralih ke sambungan PDAM atau air perpipaan komunal bila tersedia.');
    }
  } else if (tingkat === 'waspada') {
    tindakan.push('Lakukan pembersihan berkala pada kuras toren dan ganti spun filter sedimen.');
  } else {
    tindakan.push('Kualitas fisik air dalam batas wajar. Lakukan uji laboratorium berkala 6 bulan sekali.');
  }

  return {
    unitId: param.unitId,
    tingkatRisiko: tingkat,
    ringkasanKondisi:
      tingkat === 'aman'
        ? 'Indikator fisik air jernih dan jarak sanitasi aman.'
        : `Potensi risiko kontaminasi air teridentifikasi (${tingkat}).`,
    faktorPemicu: faktor,
    rekomendasiTindakan: tindakan,
    catatanMetodologi:
      'Penilaian ini menggabungkan proksi fisik terukur dan geometri lingkungan, bukan pembacaan biologi instan.',
  };
}
