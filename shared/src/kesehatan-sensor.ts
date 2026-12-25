/**
 * F037 - Uji Mandiri & Kesehatan Sensor (Self-Test & Sensor Health).
 *
 * Mengawasi kesehatan sensor secara otomatis untuk mendeteksi drift,
 * pembekuan nilai (stuck), kerusakan fisik, dan status burn-in.
 * Sesuai prinsip: "Kami tahu sensor berbiaya terjangkau memiliki potensi drift,
 * sehingga sistem mengawasi keandalan sensornya sendiri."
 *
 * Pemeriksaan:
 * - S01: Nilai macet (tidak berubah sama sekali > 1 jam).
 * - S02: Nilai di luar rentang fisik sensor (rusak / open circuit).
 * - S03: Baseline sensor bergeser > 20% dalam 30 hari (drift kalibrasi).
 * - S04: Burn-in belum selesai (< 24 jam sejak pertama kali menyala).
 * - S05: Usia operasional sensor > 24 bulan (perlu penggantian berkala).
 * - S06: Pembacaan bertentangan antar sensor sejenis di ruangan yang sama.
 *
 * Aturan F037:
 * 1. Mutu data (ok / kalibrasi / curiga) mengalir sampai ke UI dan chatbot.
 * 2. Sensor macet/rusak TIDAK menonaktifkan alarm — justru memicu peringatan darurat.
 * 3. Data mutu curiga tidak dimasukkan ke dalam baseline.
 * 4. Burn-in tidak menunda proteksi, hanya mutunya ditandai.
 * 5. Dashboard portofolio menampilkan jumlah unit dengan sensor tidak sehat.
 */
import type { Metrik, MutuData } from './protokol.ts';

export type KodeDiagnosaSensor = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06';
export type StatusKesehatanSensor = 'sehat' | 'kalibrasi' | 'macet' | 'drift' | 'rusak' | 'perlu_ganti';

/** Rentang fisik batas operasional wajar per jenis sensor di lingkungan tropis. */
export const RENTANG_FISIK_SENSOR: Record<Metrik, readonly [min: number, max: number]> = {
  gas_lpg_ppm: [0, 10000],
  asap_ppm: [0, 10000],
  co_ppm: [0, 2000],
  suhu_c: [-5, 85],
  kelembapan_rh: [0, 100],
  arus_a: [0, 120],
  tegangan_v: [40, 350],
  daya_w: [0, 30000],
  faktor_daya: [0, 1.0],
  energi_kwh: [0, 1000000],
  pm25_ugm3: [0, 1000],
  gerak: [0, 1],
  kontak: [0, 1],
  aliran_lpm: [0, 200],
};

export const DURASI_BURN_IN_DETIK = 24 * 3600;       // 24 jam (S04)
export const DURASI_SENSOR_MACET_DETIK = 3600;        // 1 jam (S01)
export const USIA_MAKSIMAL_SENSOR_DETIK = 730 * 86400; // 24 bulan (S05)
export const AMBANG_DRIFT_PERSEN = 0.20;              // 20% (S03)

export interface ProfilSensor {
  deviceId: string;
  slotId: string;
  metrik: Metrik;
  tsPertamaKaliAktif: number;
  baselineAwal?: number;
}

export interface SampelUji {
  ts: number;
  nilai: number;
}

export interface HasilUjiMandiri {
  deviceId: string;
  slotId: string;
  metrik: Metrik;
  status: StatusKesehatanSensor;
  mutu: MutuData;
  kode: KodeDiagnosaSensor[];
  pesan: string;
  alarmTetapAktif: boolean;
  saranPerawatan?: string;
}

/**
 * Memeriksa apakah nilai telemetri berada di luar batas fisik sensor (S02).
 */
export function periksaRentangFisik(metrik: Metrik, nilai: number): boolean {
  const batas = RENTANG_FISIK_SENSOR[metrik];
  if (!batas) return true;
  return nilai >= batas[0] && nilai <= batas[1];
}

/**
 * F037: Evaluasi kesehatan mandiri untuk satu unit sensor.
 *
 * @param profil Data identitas dan riwayat aktivasi sensor.
 * @param nilaiTerakhir Nilai telemetri sensor saat ini.
 * @param riwayat1Jam Sampel data sensor dalam 1 jam terakhir.
 * @param tsSekarang Timestamp waktu evaluasi (ms).
 * @param baselineSekarang Nilai baseline jangka panjang saat ini (opsional untuk S03).
 */
export function evaluasiKesehatanSensor(
  profil: ProfilSensor,
  nilaiTerakhir: number,
  riwayat1Jam: readonly SampelUji[],
  tsSekarang: number,
  baselineSekarang?: number,
): HasilUjiMandiri {
  const kode: KodeDiagnosaSensor[] = [];
  const detikAktif = (tsSekarang - profil.tsPertamaKaliAktif) / 1000;

  // 1. Pemeriksaan S02: Rentang fisik sensor
  if (!periksaRentangFisik(profil.metrik, nilaiTerakhir)) {
    kode.push('S02');
    return {
      deviceId: profil.deviceId,
      slotId: profil.slotId,
      metrik: profil.metrik,
      status: 'rusak',
      mutu: 'curiga',
      kode,
      pesan: `Nilai ${nilaiTerakhir} di luar batas fisik operasional ${profil.metrik}. Sensor rusak atau terputus.`,
      alarmTetapAktif: true, // Sesuai F037 aturan 2
      saranPerawatan: 'Ganti modul sensor dan periksa kabel data/daya.',
    };
  }

  // 2. Pemeriksaan S01: Nilai macet / beku > 1 jam
  if (riwayat1Jam.length >= 10) {
    const rentangWaktuDetik = (riwayat1Jam[riwayat1Jam.length - 1]!.ts - riwayat1Jam[0]!.ts) / 1000;
    if (rentangWaktuDetik >= DURASI_SENSOR_MACET_DETIK - 60) {
      const nilaiPertama = riwayat1Jam[0]!.nilai;
      const semuaSama = riwayat1Jam.every((s) => Math.abs(s.nilai - nilaiPertama) < 1e-6);
      // Kecuali sensor kontak biner (gerak/kontak pintu yang memang bisa diam)
      if (semuaSama && profil.metrik !== 'gerak' && profil.metrik !== 'kontak') {
        kode.push('S01');
      }
    }
  }

  // 3. Pemeriksaan S03: Drift baseline > 20%
  if (
    profil.baselineAwal !== undefined &&
    baselineSekarang !== undefined &&
    profil.baselineAwal > 0
  ) {
    const deviasiPersen = Math.abs(baselineSekarang - profil.baselineAwal) / profil.baselineAwal;
    if (deviasiPersen > AMBANG_DRIFT_PERSEN) {
      kode.push('S03');
    }
  }

  // 4. Pemeriksaan S04: Burn-in belum selesai (< 24 jam)
  if (detikAktif < DURASI_BURN_IN_DETIK) {
    kode.push('S04');
  }

  // 5. Pemeriksaan S05: Usia sensor > 24 bulan
  if (detikAktif >= USIA_MAKSIMAL_SENSOR_DETIK) {
    kode.push('S05');
  }

  // Menentukan status utama dan mutu data
  if (kode.includes('S01')) {
    return {
      deviceId: profil.deviceId,
      slotId: profil.slotId,
      metrik: profil.metrik,
      status: 'macet',
      mutu: 'curiga',
      kode,
      pesan: `Pembacaan nilai ${nilaiTerakhir} tidak berubah sama sekali selama >1 jam. Sensor terindikasi macet.`,
      alarmTetapAktif: true,
      saranPerawatan: 'Lakukan siklus daya (power cycle) modul atau kalibrasi ulang.',
    };
  }

  if (kode.includes('S03')) {
    return {
      deviceId: profil.deviceId,
      slotId: profil.slotId,
      metrik: profil.metrik,
      status: 'drift',
      mutu: 'curiga',
      kode,
      pesan: `Baseline pembacaan bergeser >20% dari kalibrasi awal. Sensor mengalami drift.`,
      alarmTetapAktif: true,
      saranPerawatan: 'Lakukan kalibrasi udara bersih (zero-point calibration).',
    };
  }

  if (kode.includes('S05')) {
    return {
      deviceId: profil.deviceId,
      slotId: profil.slotId,
      metrik: profil.metrik,
      status: 'perlu_ganti',
      mutu: 'ok',
      kode,
      pesan: `Usia sensor telah melampaui masa pakai rekomendasi pabrikan (24 bulan).`,
      alarmTetapAktif: true,
      saranPerawatan: 'Jadwalkan penggantian elemen penginderaan pada jadwal pemeliharaan berkala.',
    };
  }

  if (kode.includes('S04')) {
    const sisaJam = Math.max(0, (DURASI_BURN_IN_DETIK - detikAktif) / 3600);
    return {
      deviceId: profil.deviceId,
      slotId: profil.slotId,
      metrik: profil.metrik,
      status: 'kalibrasi',
      mutu: 'kalibrasi',
      kode,
      pesan: `Sensor dalam fase stabilisasi burn-in (sisa ~${sisaJam.toFixed(1)} jam). Proteksi keselamatan tetap aktif.`,
      alarmTetapAktif: true,
    };
  }

  return {
    deviceId: profil.deviceId,
    slotId: profil.slotId,
    metrik: profil.metrik,
    status: 'sehat',
    mutu: 'ok',
    kode: [],
    pesan: 'Sensor beroperasi normal dan terkalibrasi.',
    alarmTetapAktif: true,
  };
}

/**
 * F037 Pemeriksaan S06: Verifikasi silang dua sensor sejenis di ruangan yang sama.
 * Bila perbedaan nilai melampaui 40% pada nilai signifikan, tandai curiga.
 */
export function evaluasiKonflikSensor(
  sensorA: { deviceId: string; nilai: number },
  sensorB: { deviceId: string; nilai: number },
  ambangBedaPersen = 0.40,
): { adaKonflik: boolean; selisihPersen: number; pesan?: string } {
  const rata = (sensorA.nilai + sensorB.nilai) / 2;
  if (rata < 5) {
    // Pada nilai sangat kecil di dekat nol, perbedaan absolut kecil bisa menghasilkan % besar
    return { adaKonflik: false, selisihPersen: 0 };
  }
  const selisihPersen = Math.abs(sensorA.nilai - sensorB.nilai) / rata;
  if (selisihPersen > ambangBedaPersen) {
    return {
      adaKonflik: true,
      selisihPersen: Number((selisihPersen * 100).toFixed(1)),
      pesan: `S06: Pembacaan bertentangan antara ${sensorA.deviceId} (${sensorA.nilai}) dan ${sensorB.deviceId} (${sensorB.nilai}). Mutu ditandai curiga.`,
    };
  }
  return { adaKonflik: false, selisihPersen: Number((selisihPersen * 100).toFixed(1)) };
}

export interface RingkasanKesehatanSensorKlaster {
  totalSensor: number;
  sensorSehat: number;
  sensorTidakSehat: number;
  rincianStatus: Record<StatusKesehatanSensor, number>;
  unitTerdampak: string[];
}

/**
 * F037 Aturan 5: Agregasi kesehatan sensor untuk dashboard pengelola cluster & bank.
 */
export function ringkasanKesehatanKlaster(
  daftarUji: readonly (HasilUjiMandiri & { unitId: string })[],
): RingkasanKesehatanSensorKlaster {
  const rincian: Record<StatusKesehatanSensor, number> = {
    sehat: 0,
    kalibrasi: 0,
    macet: 0,
    drift: 0,
    rusak: 0,
    perlu_ganti: 0,
  };
  const unitSet = new Set<string>();

  for (const item of daftarUji) {
    rincian[item.status] = (rincian[item.status] ?? 0) + 1;
    if (item.status === 'macet' || item.status === 'drift' || item.status === 'rusak') {
      unitSet.add(item.unitId);
    }
  }

  const sensorTidakSehat = rincian.macet + rincian.drift + rincian.rusak;

  return {
    totalSensor: daftarUji.length,
    sensorSehat: rincian.sehat + rincian.kalibrasi,
    sensorTidakSehat,
    rincianStatus: rincian,
    unitTerdampak: Array.from(unitSet),
  };
}
